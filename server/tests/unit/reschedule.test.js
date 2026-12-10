import { describe, expect, it } from "vitest";
import { planReschedule } from "../../src/services/scheduling/reschedule.js";

describe("Automatic rescheduling", () => {
  const exam = { id: 1, exam_date: "2026-12-20", daily_minutes: 90 };
  const subjects = [
    { id: 1, name: "Algorithms", is_weak: true },
    { id: 2, name: "Databases", is_weak: false },
  ];

  it("marks several missed days and rebuilds future tasks from today while preserving completed work", () => {
    const topics = [
      { id: 1, subject_id: 1, name: "DP", weight: 5, est_minutes: 90, done_minutes: 30, confidence: 2, missed_count: 0, is_weak: true },
      { id: 2, subject_id: 2, name: "Indexing", weight: 3, est_minutes: 60, done_minutes: 0, confidence: 3, missed_count: 0, is_weak: false },
    ];

    const existingTasks = [
      { id: 100, topic_id: 1, task_date: "2026-12-07", status: "done" },
      { id: 101, topic_id: 1, task_date: "2026-12-08", status: "pending" },
      { id: 102, topic_id: 2, task_date: "2026-12-08", status: "pending" },
      { id: 103, topic_id: 1, task_date: "2026-12-09", status: "pending" },
      { id: 104, topic_id: 2, task_date: "2026-12-10", status: "pending" },
    ];

    const result = planReschedule({
      exam,
      subjects,
      topics,
      existingTasks,
      today: "2026-12-10",
    });

    expect(result.missedTaskIds).toEqual([101, 102, 103]);
    expect(result.missedIncrements.get(1)).toBe(2);
    expect(result.missedIncrements.get(2)).toBe(1);
    expect(result.updatedTopics.find((t) => t.id === 1).missed_count).toBe(2);
    expect(result.tasks.every((t) => t.task_date >= "2026-12-10")).toBe(true);
  });

  it("is idempotent when run twice on the same day", () => {
    const topics = [
      { id: 1, subject_id: 1, name: "DP", weight: 5, est_minutes: 90, done_minutes: 0, confidence: 2, missed_count: 0, is_weak: true },
    ];
    const initialTasks = [
      { id: 101, topic_id: 1, task_date: "2026-12-08", status: "pending" },
      { id: 102, topic_id: 1, task_date: "2026-12-09", status: "pending" },
    ];

    const firstRun = planReschedule({
      exam,
      subjects: [subjects[0]],
      topics,
      existingTasks: initialTasks,
      today: "2026-12-10",
    });

    expect(firstRun.missedTaskIds).toEqual([101, 102]);
    expect(firstRun.updatedTopics[0].missed_count).toBe(2);

    const persistedAfterFirstRun = [
      { id: 101, topic_id: 1, task_date: "2026-12-08", status: "missed" },
      { id: 102, topic_id: 1, task_date: "2026-12-09", status: "missed" },
      ...firstRun.tasks.map((t, idx) => ({ ...t, id: 200 + idx })),
    ];

    const secondRun = planReschedule({
      exam,
      subjects: [subjects[0]],
      topics: firstRun.updatedTopics,
      existingTasks: persistedAfterFirstRun,
      today: "2026-12-10",
    });

    expect(secondRun.missedTaskIds).toEqual([]);
    expect(secondRun.updatedTopics[0].missed_count).toBe(2);
    expect(secondRun.tasks).toEqual(firstRun.tasks);
  });

  it("subtracts done and missed slots already used today so rebalancing never overbooks daily_minutes", () => {
    const topics = [
      { id: 1, subject_id: 1, name: "DP", weight: 5, est_minutes: 180, done_minutes: 60, confidence: 2, missed_count: 1, is_weak: true },
    ];
    // daily_minutes = 90 -> 3 slots max/day. 2 tasks already done today -> at most 1 new pending slot today.
    const existingTasks = [
      { id: 1, topic_id: 1, task_date: "2026-12-10", status: "done" },
      { id: 2, topic_id: 1, task_date: "2026-12-10", status: "done" },
      { id: 3, topic_id: 1, task_date: "2026-12-10", status: "pending" },
      { id: 4, topic_id: 1, task_date: "2026-12-11", status: "missed" },
    ];

    const result = planReschedule({
      exam,
      subjects: [subjects[0]],
      topics,
      existingTasks,
      today: "2026-12-10",
    });

    const todayPending = result.tasks.filter((t) => t.task_date === "2026-12-10");
    expect(todayPending.length).toBeLessThanOrEqual(1);
    const tomorrowPending = result.tasks.filter((t) => t.task_date === "2026-12-11");
    expect(tomorrowPending.length).toBeLessThanOrEqual(2);
  });
});
