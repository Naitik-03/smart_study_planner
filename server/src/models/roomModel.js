import pool from "../config/db.js";

function toIsoOrNull(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value).replace(" ", "T") + (String(value).endsWith("Z") ? "" : "Z"));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function mapRoom(row) {
  return {
    ...row,
    timer_started_at: toIsoOrNull(row.timer_started_at),
  };
}

export async function createRoom({ ownerId, name, joinCode }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [res] = await conn.query(
      "INSERT INTO study_rooms (owner_id, name, join_code) VALUES (?, ?, ?)",
      [ownerId, name, joinCode]
    );
    const roomId = res.insertId;
    await conn.query(
      "INSERT INTO room_members (room_id, user_id) VALUES (?, ?)",
      [roomId, ownerId]
    );

    const [[room]] = await conn.query(
      "SELECT id, owner_id, name, join_code, timer_started_at, created_at FROM study_rooms WHERE id = ? LIMIT 1",
      [roomId]
    );
    const [members] = await conn.query(
      `SELECT u.id, u.name, rm.joined_at
       FROM room_members rm
       INNER JOIN users u ON u.id = rm.user_id
       WHERE rm.room_id = ?
       ORDER BY rm.joined_at ASC`,
      [roomId]
    );

    await conn.commit();
    return { ...mapRoom(room), members };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findRoomsForUser(userId) {
  const [rows] = await pool.query(
    `SELECT r.id, r.owner_id, r.name, r.join_code, r.timer_started_at, r.created_at,
            (SELECT COUNT(*) FROM room_members rm2 WHERE rm2.room_id = r.id) AS member_count
     FROM study_rooms r
     INNER JOIN room_members rm ON rm.room_id = r.id
     WHERE rm.user_id = ?
     ORDER BY r.created_at DESC`,
    [userId]
  );
  return rows.map(mapRoom);
}

export async function joinRoomByCode(joinCode, userId) {
  const [[room]] = await pool.query(
    "SELECT id, owner_id, name, join_code, timer_started_at, created_at FROM study_rooms WHERE join_code = ? LIMIT 1",
    [joinCode]
  );
  if (!room) return null;

  await pool.query(
    "INSERT IGNORE INTO room_members (room_id, user_id) VALUES (?, ?)",
    [room.id, userId]
  );

  const [members] = await pool.query(
    `SELECT u.id, u.name, rm.joined_at
     FROM room_members rm
     INNER JOIN users u ON u.id = rm.user_id
     WHERE rm.room_id = ?
     ORDER BY rm.joined_at ASC`,
    [room.id]
  );

  return { ...mapRoom(room), members };
}

export async function findRoomByIdForMember(roomId, userId) {
  const [[room]] = await pool.query(
    `SELECT r.id, r.owner_id, r.name, r.join_code, r.timer_started_at, r.created_at
     FROM study_rooms r
     INNER JOIN room_members rm ON rm.room_id = r.id
     WHERE r.id = ? AND rm.user_id = ?
     LIMIT 1`,
    [roomId, userId]
  );
  if (!room) return null;

  const [members] = await pool.query(
    `SELECT u.id, u.name, rm.joined_at
     FROM room_members rm
     INNER JOIN users u ON u.id = rm.user_id
     WHERE rm.room_id = ?
     ORDER BY rm.joined_at ASC`,
    [roomId]
  );

  return { ...mapRoom(room), members };
}

export async function isUserMemberOfRoom(roomId, userId) {
  const [rows] = await pool.query(
    "SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ? LIMIT 1",
    [roomId, userId]
  );
  return rows.length > 0;
}

export async function setRoomTimerStartedAt(roomId, isoTimestampOrNull) {
  const mysqlTime = isoTimestampOrNull
    ? new Date(isoTimestampOrNull).toISOString().slice(0, 19).replace("T", " ")
    : null;
  await pool.query(
    "UPDATE study_rooms SET timer_started_at = ? WHERE id = ?",
    [mysqlTime, roomId]
  );
}
