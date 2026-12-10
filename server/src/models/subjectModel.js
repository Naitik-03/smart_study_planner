import pool from "../config/db.js";

export async function findSubjectsByExamId(examId) {
  const [rows] = await pool.query(
    "SELECT id, exam_id, name, is_weak FROM subjects WHERE exam_id = ? ORDER BY id ASC",
    [examId]
  );
  return rows.map((row) => ({
    ...row,
    is_weak: Boolean(row.is_weak),
  }));
}

export async function findSubjectByIdForUser(subjectId, userId) {
  const [rows] = await pool.query(
    `SELECT s.id, s.exam_id, s.name, s.is_weak
     FROM subjects s
     INNER JOIN exams e ON e.id = s.exam_id
     WHERE s.id = ? AND e.user_id = ?
     LIMIT 1`,
    [subjectId, userId]
  );
  if (!rows[0]) return null;
  return { ...rows[0], is_weak: Boolean(rows[0].is_weak) };
}

export async function createSubjectForExam(examId, userId, { name, isWeak }) {
  const [examRows] = await pool.query(
    "SELECT id FROM exams WHERE id = ? AND user_id = ? LIMIT 1",
    [examId, userId]
  );
  if (!examRows[0]) return null;

  const [result] = await pool.query(
    "INSERT INTO subjects (exam_id, name, is_weak) VALUES (?, ?, ?)",
    [examId, name, isWeak ? 1 : 0]
  );

  return {
    id: result.insertId,
    exam_id: examId,
    name,
    is_weak: Boolean(isWeak),
  };
}
