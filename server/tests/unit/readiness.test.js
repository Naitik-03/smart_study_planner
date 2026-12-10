import { describe, expect, it } from "vitest";
import { calculateReadiness } from "../../src/services/readinessService.js";

describe("Exam readiness heuristic", () => {
  it("returns 0 with estimate note when no topics exist", () => {
    const result = calculateReadiness({ topics: [], tasks: [], today: "2026-12-10" });
    expect(result.score).toBe(0);
    expect(result.isEstimate).toBe(true);
  });

  it("computes weighted score across coverage, confidence, 14-day completion, and revisions", () => {
    const result = calculateReadiness({
      topics: [
        { est_minutes: 60, done_minutes: 60, confidence: 5 },
        { est_minutes: 60, done_minutes: 30, confidence: 3 },
      ],
      tasks: [
        { task_date: "2026-12-08", task_type: "study", status: "done" },
        { task_date: "2026-12-09", task_type: "revision", status: "done" },
        { task_date: "2026-12-09", task_type: "study", status: "missed" },
      ],
      today: "2026-12-10",
    });

    // coverage = 90/120 = 0.75 (75%), confidence = (1 + 0.5)/2 = 0.75 (75%),
    // completion14d = 2/3 = 0.6667 (67%), revisionsOnTime = 1/1 = 1 (100%)
    // 100 * (0.35*0.75 + 0.25*0.75 + 0.20*(2/3) + 0.20*1) = 78.33 -> 78
    expect(result.components.coverage).toBe(75);
    expect(result.components.confidence).toBe(75);
    expect(result.components.revisionsOnTime).toBe(100);
    expect(result.score).toBe(78);
  });
});
