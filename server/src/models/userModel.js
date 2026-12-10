import pool from "../config/db.js";

const PUBLIC_USER_COLS = "id, name, email, timezone, xp, created_at";

export async function findByEmail(email) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_USER_COLS}, password_hash FROM users WHERE email = ? LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

export async function findById(id) {
  const [rows] = await pool.query(
    `SELECT ${PUBLIC_USER_COLS} FROM users WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

export async function createUser({ name, email, passwordHash, timezone }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [result] = await conn.query(
      "INSERT INTO users (name, email, password_hash, timezone) VALUES (?, ?, ?, ?)",
      [name, email, passwordHash, timezone]
    );
    const userId = result.insertId;
    await conn.query("INSERT INTO streaks (user_id) VALUES (?)", [userId]);
    const [rows] = await conn.query(
      `SELECT ${PUBLIC_USER_COLS} FROM users WHERE id = ? LIMIT 1`,
      [userId]
    );
    await conn.commit();
    return rows[0];
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
