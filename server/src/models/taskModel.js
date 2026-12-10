import pool from "../config/db.js";
import { planReschedule } from "../services/scheduling/reschedule.js";
import { AppError } from "../utils/appError.js";

const SCHEDULE_SELECT = `
  st.id, st.exam_id, st.topic_id,
  DATE_FORMAT(st.task_date, '%Y-%m-%d') AS task_date,
  st.task_type, st.minutes, st.status, st.created_at,
  t.name AS topic_name, t.confidence, t.weight, t.done_minutes, t.est_minutes,
  s.id AS subject_id, s.name AS subject_name, s.is_weak
`;

function mapTaskRow(row) {
  return {
    ...row,
    is_weak: Boolean(row.is_weak),
  };
}

export async function replacePendingPlanForExam(examId, userId, tasks) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [examRows] = await conn.query(
      "SELECT id FROM exams WHERE id = ? AND user_id = ? LIMIT 1",
      [examId, userId]
    );
    if (!examRows[0]) {
      await conn.rollback();
      return null;
    }

    await conn.query(
      "DELETE FROM schedule_tasks WHERE exam_id = ? AND status = 'pending'",
      [examId]
    );

    if (tasks.length > 0) {
      const placeholders = tasks.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");
      const values = tasks.flatMap((task) => [
        examId,
        task.topic_id,
        task.task_date,
        task.task_type,
        task.minutes,
        task.status,
      ]);

      await conn.query(
        `INSERT INTO schedule_tasks (exam_id, topic_id, task_date, task_type, minutes, status)
         VALUES ${placeholders}`,
        values
      );
    }

    const [rows] = await conn.query(
      `SELECT ${SCHEDULE_SELECT}
       FROM schedule_tasks st
       INNER JOIN exams e ON e.id = st.exam_id
       INNER JOIN topics t ON t.id = st.topic_id
       INNER JOIN subjects s ON s.id = t.subject_id
       WHERE st.exam_id = ? AND e.user_id = ?
       ORDER BY st.task_date ASC, st.id ASC`,
      [examId, userId]
    );

    await conn.commit();
    return rows.map(mapTaskRow);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findScheduleByExamAndRange(examId, userId, fromDate, toDate) {
  const conditions = ["st.exam_id = ?", "e.user_id = ?"];
  const params = [examId, userId];

  if (fromDate) {
    conditions.push("st.task_date >= ?");
    params.push(fromDate);
  }
  if (toDate) {
    conditions.push("st.task_date <= ?");
    params.push(toDate);
  }

  const [rows] = await pool.query(
    `SELECT ${SCHEDULE_SELECT}
     FROM schedule_tasks st
     INNER JOIN exams e ON e.id = st.exam_id
     INNER JOIN topics t ON t.id = st.topic_id
     INNER JOIN subjects s ON s.id = t.subject_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY st.task_date ASC, st.id ASC`,
    params
  );

  return rows.map(mapTaskRow);
}

export async function updateTaskStatusForUser(taskId, userId, nextStatus, today) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT st.id, st.exam_id, st.topic_id,
              DATE_FORMAT(st.task_date, '%Y-%m-%d') AS task_date,
              st.task_type, st.minutes, st.status,
              t.done_minutes, t.est_minutes, t.missed_count
       FROM schedule_tasks st
       INNER JOIN exams e ON e.id = st.exam_id
       INNER JOIN topics t ON t.id = st.topic_id
       WHERE st.id = ? AND e.user_id = ?
       FOR UPDATE`,
      [taskId, userId]
    );

    const task = rows[0];
    if (!task) {
      await conn.rollback();
      return null;
    }

    if (task.status === nextStatus) {
      await conn.commit();
      return {
        taskId: task.id,
        examId: task.exam_id,
        topicId: task.topic_id,
        status: task.status,
        transitioned: false,
        topicCompleted: task.done_minutes >= task.est_minutes,
      };
    }

    if (task.status !== "pending") {
      throw new AppError(
        409,
        "TASK_FINALIZED",
        "Completed or missed tasks cannot be modified"
      );
    }

    // Count a task transition once so duplicate clicks or retries stay idempotent.
    const [updateTaskRes] = await conn.query(
      "UPDATE schedule_tasks SET status = ? WHERE id = ? AND status = 'pending'",
      [nextStatus, taskId]
    );
    if (updateTaskRes.affectedRows === 0) {
      await conn.commit();
      return {
        taskId: task.id,
        examId: task.exam_id,
        topicId: task.topic_id,
        status: nextStatus,
        transitioned: false,
        topicCompleted: false,
      };
    }

    let topicCompleted = false;
    if (nextStatus === "done") {
      const nextDoneMinutes = Number(task.done_minutes) + Number(task.minutes);
      topicCompleted = nextDoneMinutes >= Number(task.est_minutes);
      const nextTopicStatus = topicCompleted ? "completed" : "in_progress";
      await conn.query(
        "UPDATE topics SET done_minutes = ?, last_studied_on = ?, status = ? WHERE id = ?",
        [nextDoneMinutes, today, nextTopicStatus, task.topic_id]
      );
    } else if (nextStatus === "missed") {
      await conn.query(
        "UPDATE topics SET missed_count = missed_count + 1 WHERE id = ?",
        [task.topic_id]
      );
    }

    await conn.commit();
    return {
      taskId: task.id,
      examId: task.exam_id,
      topicId: task.topic_id,
      status: nextStatus,
      transitioned: true,
      topicCompleted,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function rescheduleExamInTransaction(examId, userId, today) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [examRows] = await conn.query(
      `SELECT id, user_id, title, DATE_FORMAT(exam_date, '%Y-%m-%d') AS exam_date,
              goal, daily_minutes
       FROM exams
       WHERE id = ? AND user_id = ?
       LIMIT 1`,
      [examId, userId]
    );
    const exam = examRows[0];
    if (!exam) {
      await conn.rollback();
      return null;
    }

    const [subjectRows] = await conn.query(
      "SELECT id, exam_id, name, is_weak FROM subjects WHERE exam_id = ? ORDER BY id ASC",
      [examId]
    );
    const subjects = subjectRows.map((s) => ({ ...s, is_weak: Boolean(s.is_weak) }));

    const [topicRows] = await conn.query(
      `SELECT t.id, t.subject_id, t.name, t.weight, t.est_minutes, t.done_minutes,
              t.confidence, t.revision_stage, t.missed_count,
              DATE_FORMAT(t.last_studied_on, '%Y-%m-%d') AS last_studied_on,
              t.status, s.name AS subject_name, s.is_weak
       FROM topics t
       INNER JOIN subjects s ON s.id = t.subject_id
       WHERE s.exam_id = ?
       ORDER BY t.id ASC
       FOR UPDATE`,
      [examId]
    );
    const topics = topicRows.map((t) => ({ ...t, is_weak: Boolean(t.is_weak) }));

    const [allTaskRows] = await conn.query(
      `SELECT id, exam_id, topic_id,
              DATE_FORMAT(task_date, '%Y-%m-%d') AS task_date,
              task_type, minutes, status
       FROM schedule_tasks
       WHERE exam_id = ? AND (status = 'pending' OR task_date >= ?)
       FOR UPDATE`,
      [examId, today]
    );

    const plan = planReschedule({
      exam,
      subjects,
      topics,
      existingTasks: allTaskRows,
      today,
    });

    if (plan.missedTaskIds.length > 0) {
      const idPlaceholders = plan.missedTaskIds.map(() => "?").join(", ");
      await conn.query(
        `UPDATE schedule_tasks
         SET status = 'missed'
         WHERE id IN (${idPlaceholders}) AND status = 'pending'`,
        plan.missedTaskIds
      );

      for (const [topicId, inc] of plan.missedIncrements.entries()) {
        await conn.query(
          "UPDATE topics SET missed_count = missed_count + ? WHERE id = ?",
          [inc, topicId]
        );
      }
    }

    await conn.query(
      "DELETE FROM schedule_tasks WHERE exam_id = ? AND status = 'pending' AND task_date >= ?",
      [examId, today]
    );

    if (plan.tasks.length > 0) {
      const placeholders = plan.tasks.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");
      const values = plan.tasks.flatMap((task) => [
        examId,
        task.topic_id,
        task.task_date,
        task.task_type,
        task.minutes,
        task.status,
      ]);

      await conn.query(
        `INSERT INTO schedule_tasks (exam_id, topic_id, task_date, task_type, minutes, status)
         VALUES ${placeholders}`,
        values
      );
    }

    const [updatedRows] = await conn.query(
      `SELECT ${SCHEDULE_SELECT}
       FROM schedule_tasks st
       INNER JOIN exams e ON e.id = st.exam_id
       INNER JOIN topics t ON t.id = st.topic_id
       INNER JOIN subjects s ON s.id = t.subject_id
       WHERE st.exam_id = ? AND e.user_id = ?
       ORDER BY st.task_date ASC, st.id ASC`,
      [examId, userId]
    );

    await conn.commit();

    return {
      missedCountUpdated: plan.missedTaskIds.length,
      tasks: updatedRows.map(mapTaskRow),
      priorities: plan.priorities,
      uncoveredTopics: plan.uncoveredTopics,
      warnings: plan.warnings,
      summary: plan.summary,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findOccupiedTasksFromToday(examId, userId, today) {
  const [rows] = await pool.query(
    `SELECT st.id, st.exam_id, st.topic_id,
            DATE_FORMAT(st.task_date, '%Y-%m-%d') AS task_date,
            st.task_type, st.minutes, st.status,
            t.subject_id
     FROM schedule_tasks st
     INNER JOIN exams e ON e.id = st.exam_id
     INNER JOIN topics t ON t.id = st.topic_id
     WHERE st.exam_id = ? AND e.user_id = ? AND st.task_date >= ? AND st.status IN ('done', 'missed')`,
    [examId, userId, today]
  );
  return rows;
}

export async function findExamsWithPendingTasks() {
  const [rows] = await pool.query(
    `SELECT DISTINCT e.id AS exam_id, e.user_id, u.timezone
     FROM schedule_tasks st
     INNER JOIN exams e ON e.id = st.exam_id
     INNER JOIN users u ON u.id = e.user_id
     WHERE st.status = 'pending'`
  );
  return rows;
}
