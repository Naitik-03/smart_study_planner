import { describe, expect, it } from "vitest";
import { computeStreakTransition } from "../../src/services/streakService.js";

describe("Streak and freeze logic", () => {
  it("starts at 1, does not double-count on same day, and increments on consecutive days", () => {
    const day1 = computeStreakTransition({ streak: null, today: "2026-12-10" });
    expect(day1.current_count).toBe(1);
    expect(day1.best_count).toBe(1);

    const sameDay = computeStreakTransition({ streak: day1, today: "2026-12-10" });
    expect(sameDay.current_count).toBe(1);

    const day2 = computeStreakTransition({ streak: sameDay, today: "2026-12-11" });
    expect(day2.current_count).toBe(2);
    expect(day2.best_count).toBe(2);
  });

  it("consumes a weekly freeze on a 1-day miss and resets if no freeze remains", () => {
    const streakWithFreeze = {
      current_count: 5,
      best_count: 5,
      last_active_on: "2026-12-08",
      freezes_left: 1,
      freeze_reset_at: "2026-12-06",
    };

    const preserved = computeStreakTransition({
      streak: streakWithFreeze,
      today: "2026-12-10",
    });
    expect(preserved.current_count).toBe(6);
    expect(preserved.freezes_left).toBe(0);

    const noFreezeLeft = computeStreakTransition({
      streak: preserved,
      today: "2026-12-12",
    });
    expect(noFreezeLeft.current_count).toBe(1);
    expect(noFreezeLeft.best_count).toBe(6);
  });

  it("replenishes weekly freeze after 7 days", () => {
    const older = {
      current_count: 7,
      best_count: 7,
      last_active_on: "2026-12-09",
      freezes_left: 0,
      freeze_reset_at: "2026-12-01",
    };

    const next = computeStreakTransition({ streak: older, today: "2026-12-10" });
    expect(next.freezes_left).toBe(1);
    expect(next.current_count).toBe(8);
  });
});
