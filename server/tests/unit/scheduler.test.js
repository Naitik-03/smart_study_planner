import { describe, expect, it } from "vitest";
import { generateStudySchedule } from "../../src/services/scheduling/scheduler.js";

describe("Daily study scheduler", () => {
  it("handles exam tomorrow without starving urgent study topics", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-11", daily_minutes: 120 },
      subjects: [{ id: 1, name: "Algorithms", is_weak: true }],
      topics: [
        { id: 10, subject_id: 1, name: "Graphs", weight: 5, est_minutes: 60, done_minutes: 0, confidence: 2, is_weak: true },
        { id: 11, subject_id: 1, name: "Trees", weight: 4, est_minutes: 60, done_minutes: 0, confidence: 3, is_weak: true },
      ],
      today: "2026-12-10",
    });

    expect(result.tasks).toHaveLength(4);
    expect(result.tasks.every((t) => t.task_date === "2026-12-10")).toBe(true);
    expect(result.uncoveredTopics).toHaveLength(0);
  });

  it("schedules single-subject exams without enforcing the 60% multi-subject cap", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-13", daily_minutes: 120 },
      subjects: [{ id: 1, name: "Physics", is_weak: false }],
      topics: [
        { id: 1, subject_id: 1, name: "Mechanics", weight: 4, est_minutes: 60, done_minutes: 0, confidence: 3, is_weak: false },
        { id: 2, subject_id: 1, name: "Optics", weight: 3, est_minutes: 60, done_minutes: 0, confidence: 3, is_weak: false },
      ],
      today: "2026-12-10",
    });

    const dayOneTasks = result.tasks.filter((t) => t.task_date === "2026-12-10");
    expect(dayOneTasks).toHaveLength(4);
    expect(result.uncoveredTopics).toHaveLength(0);
  });

  it("caps any single subject at 60% of a day when two or more subjects exist", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-15", daily_minutes: 150 },
      subjects: [
        { id: 1, name: "Math", is_weak: true },
        { id: 2, name: "History", is_weak: false },
      ],
      topics: [
        { id: 1, subject_id: 1, name: "Calculus", weight: 5, est_minutes: 120, done_minutes: 0, confidence: 1, is_weak: true },
        { id: 2, subject_id: 1, name: "Linear Algebra", weight: 5, est_minutes: 120, done_minutes: 0, confidence: 1, is_weak: true },
        { id: 3, subject_id: 2, name: "Modern Era", weight: 2, est_minutes: 120, done_minutes: 0, confidence: 4, is_weak: false },
      ],
      today: "2026-12-10",
    });

    const dayOneTasks = result.tasks.filter((t) => t.task_date === "2026-12-10");
    const mathCount = dayOneTasks.filter((t) => t.topic_id === 1 || t.topic_id === 2).length;
    // 5 slots/day -> floor(5 * 0.60) = 3 max slots per subject.
    expect(mathCount).toBeLessThanOrEqual(3);
  });

  it("returns uncovered topics and a warning when there are too many topics", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-13", daily_minutes: 60 },
      subjects: [{ id: 1, name: "Biology", is_weak: false }],
      topics: [
        { id: 1, subject_id: 1, name: "Genetics", weight: 5, est_minutes: 180, done_minutes: 0, confidence: 2, is_weak: false },
        { id: 2, subject_id: 1, name: "Cell Biology", weight: 3, est_minutes: 180, done_minutes: 0, confidence: 3, is_weak: false },
      ],
      today: "2026-12-10",
    });

    expect(result.uncoveredTopics.length).toBeGreaterThan(0);
    expect(result.warnings.length).toBe(1);
    expect(result.tasks.every((t) => t.task_date < "2026-12-13")).toBe(true);
  });

  it("reserves the last 15% of days (min 2) for revision and mocks and prioritizes due revisions", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-20", daily_minutes: 120 },
      subjects: [
        { id: 1, name: "OS", is_weak: false },
        { id: 2, name: "DBMS", is_weak: false },
      ],
      topics: [
        { id: 1, subject_id: 1, name: "Deadlocks", weight: 4, est_minutes: 60, done_minutes: 60, confidence: 3, revision_stage: 0, last_studied_on: "2026-12-08", is_weak: false },
        { id: 2, subject_id: 2, name: "Normalization", weight: 4, est_minutes: 90, done_minutes: 0, confidence: 2, is_weak: false },
      ],
      today: "2026-12-10",
    });

    expect(result.summary.revisionDays).toBeGreaterThanOrEqual(2);
    const dayOneTasks = result.tasks.filter((t) => t.task_date === "2026-12-10");
    expect(dayOneTasks.some((t) => t.task_type === "revision" && t.topic_id === 1)).toBe(true);

    const lastTwoDays = result.tasks.filter((t) => t.task_date >= "2026-12-18");
    expect(lastTwoDays.length).toBeGreaterThan(0);
    expect(lastTwoDays.every((t) => t.task_type === "revision" || t.task_type === "mock")).toBe(true);
  });

  it("includes topics from newly added subjects on day 1 even when weak subjects have higher priority", () => {
    const result = generateStudySchedule({
      exam: { id: 1, exam_date: "2026-12-25", daily_minutes: 120 },
      subjects: [
        { id: 1, name: "Math", is_weak: true },
        { id: 2, name: "DSA", is_weak: true },
        { id: 3, name: "Physics", is_weak: false },
        { id: 4, name: "DBMS", is_weak: false },
      ],
      topics: [
        { id: 1, subject_id: 1, name: "Calculus", weight: 5, est_minutes: 120, done_minutes: 0, confidence: 2, is_weak: true },
        { id: 2, subject_id: 2, name: "Graphs", weight: 5, est_minutes: 120, done_minutes: 0, confidence: 2, is_weak: true },
        { id: 3, subject_id: 3, name: "Optics", weight: 3, est_minutes: 90, done_minutes: 0, confidence: 3, is_weak: false },
        { id: 4, subject_id: 4, name: "Normalization", weight: 3, est_minutes: 90, done_minutes: 0, confidence: 3, is_weak: false },
      ],
      today: "2026-12-10",
    });

    const dayOneTopicIds = new Set(
      result.tasks.filter((t) => t.task_date === "2026-12-10").map((t) => t.topic_id)
    );
    expect(dayOneTopicIds).toEqual(new Set([1, 2, 3, 4]));
  });
});
