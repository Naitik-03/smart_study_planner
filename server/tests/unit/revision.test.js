import { describe, expect, it } from "vitest";
import {
  REVISION_INTERVALS,
  getNextRevisionDate,
  isRevisionDue,
  nextRevisionStage,
} from "../../src/services/scheduling/revision.js";

describe("Spaced revision rules", () => {
  it("uses [1, 3, 7, 14, 30] intervals and updates stages by confidence rating", () => {
    expect(REVISION_INTERVALS).toEqual([1, 3, 7, 14, 30]);
    expect(nextRevisionStage(0, 4)).toBe(1);
    expect(nextRevisionStage(4, 5)).toBe(4);
    expect(nextRevisionStage(2, 3)).toBe(2);
    expect(nextRevisionStage(3, 2)).toBe(0);
    expect(nextRevisionStage(2, 1)).toBe(0);
  });

  it("never schedules a revision after the exam date", () => {
    const dueBefore = getNextRevisionDate({
      lastStudiedOn: "2026-12-10",
      revisionStage: 0,
      examDate: "2026-12-12",
      today: "2026-12-10",
    });
    expect(dueBefore).toBe("2026-12-11");

    const pastExam = getNextRevisionDate({
      lastStudiedOn: "2026-12-10",
      revisionStage: 2,
      examDate: "2026-12-12",
      today: "2026-12-10",
    });
    expect(pastExam).toBeNull();
  });

  it("detects overdue revisions accurately", () => {
    expect(
      isRevisionDue({ last_studied_on: "2026-12-08", revision_stage: 0 }, "2026-12-10")
    ).toBe(true);
    expect(
      isRevisionDue({ last_studied_on: "2026-12-10", revision_stage: 0 }, "2026-12-10")
    ).toBe(false);
  });
});
