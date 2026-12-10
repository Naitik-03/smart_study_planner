import { diffDays } from "../utils/dateUtils.js";

export const XP_POMODORO_SESSION = 10;
export const XP_COMPLETED_TASK = 20;

export function computeStreakTransition({ streak, today }) {
  const current = streak || {
    current_count: 0,
    best_count: 0,
    last_active_on: null,
    freezes_left: 1,
    freeze_reset_at: null,
  };

  let freezesLeft = Number(current.freezes_left ?? 1);
  let freezeResetAt = current.freeze_reset_at || null;

  if (!freezeResetAt || diffDays(freezeResetAt, today) >= 7) {
    freezesLeft = 1;
    freezeResetAt = today;
  }

  if (current.last_active_on === today) {
    return {
      current_count: Number(current.current_count || 1),
      best_count: Math.max(Number(current.best_count || 0), Number(current.current_count || 1)),
      last_active_on: today,
      freezes_left: freezesLeft,
      freeze_reset_at: freezeResetAt,
    };
  }

  let nextCount = 1;
  if (current.last_active_on) {
    const gap = diffDays(current.last_active_on, today);
    if (gap === 1) {
      nextCount = Number(current.current_count || 0) + 1;
    } else if (gap === 2 && freezesLeft > 0) {
      freezesLeft -= 1;
      nextCount = Number(current.current_count || 0) + 1;
    } else if (gap <= 0) {
      nextCount = Number(current.current_count || 1);
    }
  }

  const nextBest = Math.max(Number(current.best_count || 0), nextCount);

  return {
    current_count: nextCount,
    best_count: nextBest,
    last_active_on: today,
    freezes_left: freezesLeft,
    freeze_reset_at: freezeResetAt,
  };
}
