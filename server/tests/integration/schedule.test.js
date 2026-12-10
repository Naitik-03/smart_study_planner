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
}));

vi.mock("../../src/models/taskModel.js", () => ({
  replacePendingPlanForExam: vi.fn(async (examId, userId, tasks) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    store.tasks = store.tasks.filter(
      (t) => !(t.exam_id === examId && t.status === "pending")
    );
    for (const task of tasks) {
      const topic = store.topics.get(task.topic_id);
      const sub = store.subjects.get(topic.subject_id);
      store.tasks.push({
        id: store.seq.task++,
        ...task,
        topic_name: topic.name,
        confidence: topic.confidence,
        weight: topic.weight,
        subject_id: sub.id,
        subject_name: sub.name,
        is_weak: sub.is_weak,
      });
    }
    return store.tasks.filter((t) => t.exam_id === examId);
  }),
  findScheduleByExamAndRange: vi.fn(async (examId, userId, fromDate, toDate) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return [];
    return store.tasks.filter((t) => {
      if (t.exam_id !== examId) return false;
      if (fromDate && t.task_date < fromDate) return false;
      if (toDate && t.task_date > toDate) return false;
      return true;
    });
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
}));

const { default: app } = await import("../../src/app.js");

describe("Plan Generation & Schedule API", () => {
  beforeEach(() => {
    store.users.clear();
    store.exams.clear();
    store.subjects.clear();
    store.topics.clear();
    store.tasks = [];
    store.seq = { user: 1, exam: 1, subject: 1, topic: 1, task: 1 };
  });

  it("generates a persisted schedule and supports date range filtering", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "naitik@example.com",
      password: "Password123",
      timezone: "UTC",
    });

    const futureExam = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const examRes = await agent.post("/api/exams").send({
      title: "Semester Finals",
      examDate: futureExam,
      goal: "90%+",
      dailyMinutes: 120,
      subjects: [
        { name: "DBMS", isWeak: true },
        { name: "Networks", isWeak: false },
      ],
    });
    const examId = examRes.body.exam.id;
    const [dbms, networks] = examRes.body.exam.subjects;

    await agent.post(`/api/exams/${examId}/topics`).send({
      topics: [
        { subjectId: dbms.id, name: "Transactions", weight: 5, estMinutes: 120, confidence: 2 },
        { subjectId: networks.id, name: "TCP Congestion", weight: 4, estMinutes: 90, confidence: 3 },
      ],
    });

    const planRes = await agent.post(`/api/exams/${examId}/plan`);
    expect(planRes.status).toBe(201);
    expect(planRes.body.tasks.length).toBeGreaterThan(0);
    expect(planRes.body.priorities[0].name).toBe("Transactions");

    const firstDate = planRes.body.tasks[0].task_date;
    const rangeRes = await agent.get(
      `/api/exams/${examId}/schedule?from=${firstDate}&to=${firstDate}`
    );
    expect(rangeRes.status).toBe(200);
    expect(rangeRes.body.tasks.every((t) => t.task_date === firstDate)).toBe(true);
  });

  it("rejects plan generation when exam has no topics or belongs to another student", async () => {
    const alice = request.agent(app);
    await alice.post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123",
    });

    const bob = request.agent(app);
    await bob.post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123",
    });

    const examRes = await alice.post("/api/exams").send({
      title: "Empty Exam",
      examDate: "2027-06-01",
      goal: "Pass",
      dailyMinutes: 90,
      subjects: [{ name: "Math", isWeak: false }],
    });
    const examId = examRes.body.exam.id;

    const emptyPlan = await alice.post(`/api/exams/${examId}/plan`);
    expect(emptyPlan.status).toBe(400);
    expect(emptyPlan.body.error.code).toBe("NO_TOPICS");

    const bobPlan = await bob.post(`/api/exams/${examId}/plan`);
    expect(bobPlan.status).toBe(404);
  });
});
