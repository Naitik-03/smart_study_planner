import pool from "../config/db.js";
import { computeStreakTransition } from "../services/streakService.js";

export const BADGE_DEFINITIONS = [
  { code: "STREAK_3", days: 3, label: "3-Day Momentum" },
  { code: "STREAK_7", days: 7, label: "7-Day Consistency" },
  { code: "STREAK_30", days: 30, label: "30-Day Mastery Habit" },
];

export async function getRewardsSummary(userId) {
  const [[userRow]] = await pool.query(
    "SELECT xp FROM users WHERE id = ? LIMIT 1",
    [userId]
  );

  const [[streakRow]] = await pool.query(
    `SELECT current_count, best_count,
            DATE_FORMAT(last_active_on, '%Y-%m-%d') AS last_active_on,
            freezes_left,
            DATE_FORMAT(freeze_reset_at, '%Y-%m-%d') AS freeze_reset_at
     FROM streaks
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );

  const [badgeRows] = await pool.query(
    "SELECT badge_code, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at ASC",
    [userId]
  );

  return {
    xp: userRow?.xp ?? 0,
    streak: streakRow || {
      current_count: 0,
      best_count: 0,
      last_active_on: null,
      freezes_left: 1,
      freeze_reset_at: null,
    },
    badges: badgeRows,
  };
}

export async function awardActivityReward(userId, xpAmount, today) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query("UPDATE users SET xp = xp + ? WHERE id = ?", [xpAmount, userId]);

    await conn.query("INSERT IGNORE INTO streaks (user_id) VALUES (?)", [userId]);
    const [streakRows] = await conn.query(
      `SELECT current_count, best_count,
              DATE_FORMAT(last_active_on, '%Y-%m-%d') AS last_active_on,
              freezes_left,
              DATE_FORMAT(freeze_reset_at, '%Y-%m-%d') AS freeze_reset_at
       FROM streaks
       WHERE user_id = ?
       FOR UPDATE`,
      [userId]
    );

    const nextStreak = computeStreakTransition({
      streak: streakRows[0],
      today,
    });

    await conn.query(
      `UPDATE streaks
       SET current_count = ?, best_count = ?, last_active_on = ?, freezes_left = ?, freeze_reset_at = ?
       WHERE user_id = ?`,
      [
        nextStreak.current_count,
        nextStreak.best_count,
        nextStreak.last_active_on,
        nextStreak.freezes_left,
        nextStreak.freeze_reset_at,
        userId,
      ]
    );

    const earnedCodes = BADGE_DEFINITIONS.filter(
      (b) => nextStreak.current_count >= b.days
    ).map((b) => b.code);

    for (const code of earnedCodes) {
      await conn.query(
        "INSERT IGNORE INTO user_badges (user_id, badge_code) VALUES (?, ?)",
        [userId, code]
      );
    }

    const [[userRow]] = await conn.query(
      "SELECT xp FROM users WHERE id = ? LIMIT 1",
      [userId]
    );
    const [badgeRows] = await conn.query(
      "SELECT badge_code, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at ASC",
      [userId]
    );

    await conn.commit();
    return {
      xp: userRow?.xp ?? 0,
      streak: nextStreak,
      badges: badgeRows,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
