import { describe, expect, it } from "vitest";
import {
  computeForgettingRisk,
  rankTopics,
  scoreTopicPriority,
} from "../../src/services/scheduling/priority.js";

describe("Topic priority scoring", () => {
  it("computes forgetting risk as 0.5 when never studied and exponential curve after study", () => {
    const neverStudied = { last_studied_on: null, revision_stage: 0 };
    expect(computeForgettingRisk(neverStudied, "2026-12-10")).toBe(0.5);

    const studiedYesterday = { last_studied_on: "2026-12-09", revision_stage: 0 };
    expect(computeForgettingRisk(studiedYesterday, "2026-12-10")).toBeCloseTo(
      1 - Math.exp(-1),
      5
    );
  });

  it("ranks low-confidence weak-subject high-weight missed topics highest", () => {
    const today = "2026-12-10";
    const topics = [
      {
        id: 1,
        name: "Easy mastered",
        confidence: 5,
        is_weak: false,
        weight: 1,
        missed_count: 0,
        last_studied_on: "2026-12-10",
        revision_stage: 2,
      },
      {
        id: 2,
        name: "Critical weak topic",
        confidence: 1,
        is_weak: true,
        weight: 5,
        missed_count: 3,
        last_studied_on: "2026-12-01",
        revision_stage: 0,
      },
    ];

    const ranked = rankTopics(topics, today);
    expect(ranked[0].id).toBe(2);
    expect(ranked[0].priorityScore).toBeGreaterThan(0.95);
    expect(ranked[1].priorityScore).toBe(0);
    expect(ranked[0].priorityReasons).toContain("weak subject");
  });

  it("handles exams with no weak subjects cleanly", () => {
    const today = "2026-12-10";
    const result = scoreTopicPriority(
      {
        id: 10,
        confidence: 2,
        is_weak: false,
        weight: 5,
        missed_count: 0,
        last_studied_on: null,
        revision_stage: 0,
      },
      today
    );

    // 0.30*(3/4) + 0.20*0 + 0.20*(4/4) + 0.20*0.5 + 0.10*0 = 0.525
    expect(result.score).toBeCloseTo(0.525, 4);
  });
});
