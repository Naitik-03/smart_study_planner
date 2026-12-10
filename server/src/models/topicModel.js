import pool from "../config/db.js";
import { nextRevisionStage } from "../services/scheduling/revision.js";

const TOPIC_SELECT = `
  t.id, t.subject_id, t.name, t.weight, t.est_minutes, t.done_minutes,
  t.confidence, t.revision_stage, t.missed_count,
  DATE_FORMAT(t.last_studied_on, '%Y-%m-%d') AS last_studied_on,
  t.status, s.name AS subject_name, s.is_weak
`;

function mapTopicRow(row) {
  return {
    ...row,
    is_weak: Boolean(row.is_weak),
  };
}

export async function findTopicsByExamForUser(examId, userId) {
  const [rows] = await pool.query(
    `SELECT ${TOPIC_SELECT}
     FROM topics t
     INNER JOIN subjects s ON s.id = t.subject_id
     INNER JOIN exams e ON e.id = s.exam_id
     WHERE s.exam_id = ? AND e.user_id = ?
     ORDER BY t.id ASC`,
    [examId, userId]
  );
  return rows.map(mapTopicRow);
}

export async function findTopicByIdForUser(topicId, userId) {
  const [rows] = await pool.query(
    `SELECT ${TOPIC_SELECT}
     FROM topics t
     INNER JOIN subjects s ON s.id = t.subject_id
     INNER JOIN exams e ON e.id = s.exam_id
     WHERE t.id = ? AND e.user_id = ?
     LIMIT 1`,
    [topicId, userId]
  );
  return rows[0] ? mapTopicRow(rows[0]) : null;
}

export async function createTopicsForExam(examId, userId, topics) {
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

    const [subjectRows] = await conn.query(
      "SELECT id FROM subjects WHERE exam_id = ?",
      [examId]
    );
    const validSubjectIds = new Set(subjectRows.map((row) => row.id));

    for (const topic of topics) {
      if (!validSubjectIds.has(topic.subjectId)) {
        const err = new Error("INVALID_SUBJECT_FOR_EXAM");
        err.isInvalidSubject = true;
        throw err;
      }
    }

    const insertedIds = [];
    for (const topic of topics) {
      const [res] = await conn.query(
        "INSERT INTO topics (subject_id, name, weight, est_minutes, confidence) VALUES (?, ?, ?, ?, ?)",
        [topic.subjectId, topic.name, topic.weight, topic.estMinutes, topic.confidence]
      );
      insertedIds.push(res.insertId);
    }

    const placeholders = insertedIds.map(() => "?").join(",");
    const [createdRows] = await conn.query(
      `SELECT ${TOPIC_SELECT}
       FROM topics t
       INNER JOIN subjects s ON s.id = t.subject_id
       WHERE t.id IN (${placeholders})
       ORDER BY t.id ASC`,
      insertedIds
    );

    await conn.commit();
    return createdRows.map(mapTopicRow);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateTopicForUser(topicId, userId, updates) {
  const fields = [];
  const values = [];

  if (updates.name !== undefined) {
    fields.push("t.name = ?");
    values.push(updates.name);
  }
  if (updates.weight !== undefined) {
    fields.push("t.weight = ?");
    values.push(updates.weight);
  }
  if (updates.estMinutes !== undefined) {
    fields.push("t.est_minutes = ?");
    values.push(updates.estMinutes);
  }
  if (updates.confidence !== undefined) {
    fields.push("t.confidence = ?");
    values.push(updates.confidence);
  }

  if (fields.length === 0) {
    return findTopicByIdForUser(topicId, userId);
  }

  values.push(topicId, userId);
  const [result] = await pool.query(
    `UPDATE topics t
     INNER JOIN subjects s ON s.id = t.subject_id
     INNER JOIN exams e ON e.id = s.exam_id
     SET ${fields.join(", ")}
     WHERE t.id = ? AND e.user_id = ?`,
    values
  );

  if (result.affectedRows === 0) {
    return null;
  }
  return findTopicByIdForUser(topicId, userId);
}

export async function deleteTopicForUser(topicId, userId) {
  const [result] = await pool.query(
    `DELETE t FROM topics t
     INNER JOIN subjects s ON s.id = t.subject_id
     INNER JOIN exams e ON e.id = s.exam_id
     WHERE t.id = ? AND e.user_id = ?`,
    [topicId, userId]
  );
  return result.affectedRows > 0;
}

export async function recordConfidenceForUser(topicId, userId, rating) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT t.id, t.revision_stage, s.exam_id
       FROM topics t
       INNER JOIN subjects s ON s.id = t.subject_id
       INNER JOIN exams e ON e.id = s.exam_id
       WHERE t.id = ? AND e.user_id = ?
       LIMIT 1
       FOR UPDATE`,
      [topicId, userId]
    );

    if (!rows[0]) {
      await conn.rollback();
      return null;
    }

    const nextStage = nextRevisionStage(rows[0].revision_stage, rating);

    await conn.query(
      "INSERT INTO confidence_logs (topic_id, rating) VALUES (?, ?)",
      [topicId, rating]
    );
    await conn.query(
      "UPDATE topics SET confidence = ?, revision_stage = ? WHERE id = ?",
      [rating, nextStage, topicId]
    );

    const [updated] = await conn.query(
      `SELECT ${TOPIC_SELECT}
       FROM topics t
       INNER JOIN subjects s ON s.id = t.subject_id
       WHERE t.id = ?
       LIMIT 1`,
      [topicId]
    );

    await conn.commit();
    return {
      topic: mapTopicRow(updated[0]),
      examId: rows[0].exam_id,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
