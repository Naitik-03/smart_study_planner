import pool from "../config/db.js";

export async function createPomodoroSession({
  userId,
  taskId = null,
  startedAt,
  endedAt,
  minutes,
}) {
  if (taskId !== null && taskId !== undefined) {
    const [taskRows] = await pool.query(
      `SELECT st.id
       FROM schedule_tasks st
       INNER JOIN exams e ON e.id = st.exam_id
       WHERE st.id = ? AND e.user_id = ?
       LIMIT 1`,
      [taskId, userId]
    );
    if (!taskRows[0]) {
      const err = new Error("TASK_NOT_FOUND");
      err.isTaskNotFound = true;
      throw err;
    }
  }

  const [result] = await pool.query(
    `INSERT INTO pomodoro_sessions (user_id, task_id, started_at, ended_at, minutes)
     VALUES (?, ?, ?, ?, ?)`,
    [userId, taskId || null, startedAt, endedAt, minutes]
  );

  const [rows] = await pool.query(
    "SELECT id, user_id, task_id, started_at, ended_at, minutes FROM pomodoro_sessions WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  return rows[0];
}

export async function findRecentPomodoroSessions(userId, limit = 10) {
  const [rows] = await pool.query(
    `SELECT p.id, p.user_id, p.task_id, p.started_at, p.ended_at, p.minutes,
            t.name AS topic_name
     FROM pomodoro_sessions p
     LEFT JOIN schedule_tasks st ON st.id = p.task_id
     LEFT JOIN topics t ON t.id = st.topic_id
     WHERE p.user_id = ?
     ORDER BY p.started_at DESC
     LIMIT ?`,
    [userId, limit]
  );
  return rows;
}
