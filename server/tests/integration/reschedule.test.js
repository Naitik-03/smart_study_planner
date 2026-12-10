import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";

const store = {
  users: new Map(),
  exams: new Map(),
  subjects: new Map(),
  topics: new Map(),
  tasks: [],
  confidenceLogs: [],
  seq: { user: 1, exam: 1, subject: 1, topic: 1, task: 1 },
};

vi.mock("../../src/models/userModel.js", () => ({
  findByEmail: vi.fn(async (email) => store.users.get(email) || null),
  findById: vi.fn(async (id) => {
    for (const user of store.users.values()) {
      if (user.id === id) {
        const { password_hash: _hash, ...safeUser } = user;
        return safeUser;
      }
    }
    return null;
  }),
  createUser: vi.fn(async ({ name, email, passwordHash, timezone }) => {
    const record = {
      id: store.seq.user++,
      name,
      email,
      password_hash: passwordHash,
      timezone,
      xp: 0,
      created_at: new Date().toISOString(),
    };
    store.users.set(email, record);
    const { password_hash: _hash, ...safeUser } = record;
    return safeUser;
  }),
}));

vi.mock("../../src/models/examModel.js", () => ({
  createExamWithSubjects: vi.fn(
    async ({ userId, title, examDate, goal, dailyMinutes, subjects }) => {
      const examId = store.seq.exam++;
      const exam = {
        id: examId,
        user_id: userId,
        title,
        exam_date: examDate,
        goal,
        daily_minutes: dailyMinutes,
      };
      store.exams.set(examId, exam);
      const createdSubjects = subjects.map((s) => {
        const sub = { id: store.seq.subject++, exam_id: examId, name: s.name, is_weak: Boolean(s.isWeak) };
        store.subjects.set(sub.id, sub);
        return sub;
      });
      return { ...exam, subjects: createdSubjects };
    }
  ),
  findExamsByUserId: vi.fn(async () => []),
  findExamByIdForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    return exam && exam.user_id === userId ? exam : null;
  }),
  deleteExamForUser: vi.fn(async () => false),
}));

vi.mock("../../src/models/subjectModel.js", () => ({
  findSubjectsByExamId: vi.fn(async (examId) =>
    Array.from(store.subjects.values()).filter((s) => s.exam_id === examId)
  ),
}));

vi.mock("../../src/models/rewardModel.js", () => ({
  BADGE_DEFINITIONS: [],
  getRewardsSummary: vi.fn(async () => ({ xp: 0, streak: {}, badges: [] })),
  awardActivityReward: vi.fn(async (_userId, xpAmount) => ({
    xp: xpAmount,
    streak: { current_count: 1, best_count: 1, freezes_left: 1 },
    badges: [],
  })),
}));

const { nextRevisionStage } = await import("../../src/services/scheduling/revision.js");
const { planReschedule } = await import("../../src/services/scheduling/reschedule.js");

vi.mock("../../src/models/topicModel.js", () => ({
  findTopicsByExamForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return [];
    const subMap = new Map(
      Array.from(store.subjects.values())
        .filter((s) => s.exam_id === examId)
        .map((s) => [s.id, s])
    );
    return Array.from(store.topics.values())
      .filter((t) => subMap.has(t.subject_id))
      .map((t) => ({
        ...t,
        subject_name: subMap.get(t.subject_id).name,
        is_weak: subMap.get(t.subject_id).is_weak,
      }));
  }),
  createTopicsForExam: vi.fn(async (examId, userId, topics) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    const subMap = new Map(
      Array.from(store.subjects.values())
        .filter((s) => s.exam_id === examId)
        .map((s) => [s.id, s])
    );
    return topics.map((item) => {
      const sub = subMap.get(item.subjectId);
      const record = {
        id: store.seq.topic++,
        subject_id: item.subjectId,
        name: item.name,
        weight: item.weight,
        est_minutes: item.estMinutes,
        done_minutes: 0,
        confidence: item.confidence,
        revision_stage: 0,
        missed_count: 0,
        last_studied_on: null,
        status: "pending",
        subject_name: sub.name,
        is_weak: sub.is_weak,
      };
      store.topics.set(record.id, record);
      return record;
    });
  }),
  recordConfidenceForUser: vi.fn(async (topicId, userId, rating) => {
    const topic = store.topics.get(topicId);
    if (!topic) return null;
    const sub = store.subjects.get(topic.subject_id);
    const exam = sub ? store.exams.get(sub.exam_id) : null;
    if (!exam || exam.user_id !== userId) return null;

    topic.confidence = rating;
    topic.revision_stage = nextRevisionStage(topic.revision_stage, rating);
    store.confidenceLogs.push({ topic_id: topicId, rating });
    return { topic, examId: exam.id };
  }),
}));

function enrichTask(task) {
  const topic = store.topics.get(task.topic_id);
  const sub = store.subjects.get(topic.subject_id);
  return {
    ...task,
    topic_name: topic.name,
    confidence: topic.confidence,
    weight: topic.weight,
    done_minutes: topic.done_minutes,
    est_minutes: topic.est_minutes,
    subject_id: sub.id,
    subject_name: sub.name,
    is_weak: sub.is_weak,
  };
}

vi.mock("../../src/models/taskModel.js", () => ({
  replacePendingPlanForExam: vi.fn(async (examId, userId, tasks) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    store.tasks = store.tasks.filter(
      (t) => !(t.exam_id === examId && t.status === "pending")
    );
    for (const task of tasks) {
      store.tasks.push(enrichTask({ id: store.seq.task++, ...task }));
    }
    return store.tasks.filter((t) => t.exam_id === examId);
  }),
  findScheduleByExamAndRange: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return [];
    return store.tasks.filter((t) => t.exam_id === examId);
  }),
  findOccupiedTasksFromToday: vi.fn(async (examId, userId, today) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return [];
    return store.tasks.filter(
      (t) =>
        t.exam_id === examId &&
        t.task_date >= today &&
        (t.status === "done" || t.status === "missed")
    );
  }),
  updateTaskStatusForUser: vi.fn(async (taskId, userId, nextStatus, today) => {
    const task = store.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const exam = store.exams.get(task.exam_id);
    if (!exam || exam.user_id !== userId) return null;
    if (task.status === nextStatus) {
      return { taskId, examId: exam.id, topicId: task.topic_id, status: nextStatus, transitioned: false, topicCompleted: false };
    }
    task.status = nextStatus;
    const topic = store.topics.get(task.topic_id);
    let topicCompleted = false;
    if (nextStatus === "done") {
      topic.done_minutes += task.minutes;
      topic.last_studied_on = today;
      topicCompleted = topic.done_minutes >= topic.est_minutes;
      topic.status = topicCompleted ? "completed" : "in_progress";
    } else {
      topic.missed_count += 1;
    }
    return { taskId, examId: exam.id, topicId: topic.id, status: nextStatus, transitioned: true, topicCompleted };
  }),
  rescheduleExamInTransaction: vi.fn(async (examId, userId, today) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    const subjects = Array.from(store.subjects.values()).filter((s) => s.exam_id === examId);
    const topics = Array.from(store.topics.values()).filter((t) =>
      subjects.some((s) => s.id === t.subject_id)
    );
    const relevantTasks = store.tasks.filter(
      (t) => t.exam_id === examId && (t.status === "pending" || t.task_date >= today)
    );
    const plan = planReschedule({ exam, subjects, topics, existingTasks: relevantTasks, today });

    for (const id of plan.missedTaskIds) {
      const target = store.tasks.find((t) => t.id === id);
      if (target) target.status = "missed";
    }
    for (const [topicId, inc] of plan.missedIncrements.entries()) {
      const topic = store.topics.get(topicId);
      if (topic) topic.missed_count += inc;
    }
    store.tasks = store.tasks.filter(
      (t) => !(t.exam_id === examId && t.status === "pending" && t.task_date >= today)
    );
    for (const task of plan.tasks) {
      store.tasks.push(enrichTask({ id: store.seq.task++, ...task }));
    }
    return {
      missedCountUpdated: plan.missedTaskIds.length,
      tasks: store.tasks.filter((t) => t.exam_id === examId),
      priorities: plan.priorities,
      uncoveredTopics: plan.uncoveredTopics,
      warnings: plan.warnings,
      summary: plan.summary,
    };
  }),
}));

const { default: app } = await import("../../src/app.js");

describe("Completion, Confidence & Auto-Rescheduling API", () => {
  beforeEach(() => {
    store.users.clear();
    store.exams.clear();
    store.subjects.clear();
    store.topics.clear();
    store.tasks = [];
    store.confidenceLogs = [];
    store.seq = { user: 1, exam: 1, subject: 1, topic: 1, task: 1 };
  });

  it("marks tasks done, logs confidence, and auto-reschedules overdue tasks idempotently", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "naitik@example.com",
      password: "Password123",
      timezone: "UTC",
    });

    const examDate = new Date(Date.now() + 8 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const examRes = await agent.post("/api/exams").send({
      title: "Midterms",
      examDate,
      goal: "Score 90%+",
      dailyMinutes: 90,
      subjects: [{ name: "OS", isWeak: true }],
    });
    const examId = examRes.body.exam.id;
    const subjectId = examRes.body.exam.subjects[0].id;

    const topicRes = await agent.post(`/api/exams/${examId}/topics`).send({
      topics: [{ subjectId, name: "Paging", weight: 5, estMinutes: 60, confidence: 2 }],
    });
    const topicId = topicRes.body.topics[0].id;

    const planRes = await agent.post(`/api/exams/${examId}/plan`);
    const firstTaskId = planRes.body.tasks[0].id;

    const doneRes = await agent
      .patch(`/api/tasks/${firstTaskId}`)
      .send({ status: "done" });
    expect(doneRes.status).toBe(200);
    expect(doneRes.body.task.status).toBe("done");
    expect(store.topics.get(topicId).done_minutes).toBe(30);

    const confRes = await agent
      .patch(`/api/topics/${topicId}/confidence`)
      .send({ rating: 5 });
    expect(confRes.status).toBe(200);
    expect(confRes.body.topic.confidence).toBe(5);
    expect(confRes.body.topic.revision_stage).toBe(1);
    expect(store.confidenceLogs).toHaveLength(1);

    // Simulate two overdue pending tasks from past days.
    store.tasks.push(
      enrichTask({
        id: store.seq.task++,
        exam_id: examId,
        topic_id: topicId,
        task_date: "2020-01-01",
        task_type: "study",
        minutes: 30,
        status: "pending",
      }),
      enrichTask({
        id: store.seq.task++,
        exam_id: examId,
        topic_id: topicId,
        task_date: "2020-01-02",
        task_type: "study",
        minutes: 30,
        status: "pending",
      })
    );

    const autoSchedule = await agent.get(`/api/exams/${examId}/schedule`);
    expect(autoSchedule.status).toBe(200);
    expect(autoSchedule.body.autoAdjustedCount).toBe(2);
    expect(store.topics.get(topicId).missed_count).toBe(2);

    const secondRebalance = await agent.post(`/api/exams/${examId}/reschedule`);
    expect(secondRebalance.status).toBe(200);
    expect(secondRebalance.body.missedCountUpdated).toBe(0);
    expect(store.topics.get(topicId).missed_count).toBe(2);
  });
});
