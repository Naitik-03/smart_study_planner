import pool from "../config/db.js";

export async function createExamWithSubjects({
  userId,
  title,
  examDate,
  goal,
  dailyMinutes,
  subjects,
}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [examResult] = await conn.query(
      "INSERT INTO exams (user_id, title, exam_date, goal, daily_minutes) VALUES (?, ?, ?, ?, ?)",
      [userId, title, examDate, goal, dailyMinutes]
    );
    const examId = examResult.insertId;

    const insertedSubjects = [];
    for (const subject of subjects) {
      const [subResult] = await conn.query(
        "INSERT INTO subjects (exam_id, name, is_weak) VALUES (?, ?, ?)",
        [examId, subject.name, subject.isWeak ? 1 : 0]
      );
      insertedSubjects.push({
        id: subResult.insertId,
        exam_id: examId,
        name: subject.name,
        is_weak: Boolean(subject.isWeak),
      });
    }

    const [examRows] = await conn.query(
      "SELECT id, user_id, title, DATE_FORMAT(exam_date, '%Y-%m-%d') AS exam_date, goal, daily_minutes, created_at FROM exams WHERE id = ? LIMIT 1",
      [examId]
    );
    await conn.commit();

    return {
      ...examRows[0],
      subjects: insertedSubjects,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findExamsByUserId(userId) {
  const [rows] = await pool.query(
    `SELECT e.id, e.user_id, e.title, DATE_FORMAT(e.exam_date, '%Y-%m-%d') AS exam_date,
            e.goal, e.daily_minutes, e.created_at,
            COUNT(DISTINCT s.id) AS subject_count,
            COUNT(DISTINCT t.id) AS topic_count
     FROM exams e
     LEFT JOIN subjects s ON s.exam_id = e.id
     LEFT JOIN topics t ON t.subject_id = s.id
     WHERE e.user_id = ?
     GROUP BY e.id
     ORDER BY e.exam_date ASC, e.created_at DESC`,
    [userId]
  );
  return rows;
}

export async function findExamByIdForUser(examId, userId) {
  const [rows] = await pool.query(
    `SELECT id, user_id, title, DATE_FORMAT(exam_date, '%Y-%m-%d') AS exam_date,
            goal, daily_minutes, created_at
     FROM exams
     WHERE id = ? AND user_id = ?
     LIMIT 1`,
    [examId, userId]
  );
  return rows[0] || null;
}

export async function deleteExamForUser(examId, userId) {
  const [result] = await pool.query(
    "DELETE FROM exams WHERE id = ? AND user_id = ?",
    [examId, userId]
  );
  return result.affectedRows > 0;
}
