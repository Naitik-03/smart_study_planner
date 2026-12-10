import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";
process.env.GEMINI_API_KEY = "";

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
      const exam = { id: examId, user_id: userId, title, exam_date: examDate, goal, daily_minutes: dailyMinutes };
      store.exams.set(examId, exam);
      const createdSubjects = subjects.map((s) => {
        const sub = { id: store.seq.subject++, exam_id: examId, name: s.name, is_weak: Boolean(s.isWeak) };
        store.subjects.set(sub.id, sub);
        return sub;
      });
      return { ...exam, subjects: createdSubjects };
    }
  ),
  findExamsByUserId: vi.fn(async (userId) =>
    Array.from(store.exams.values()).filter((e) => e.user_id === userId)
  ),
  findExamByIdForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    return exam && exam.user_id === userId ? exam : null;
  }),
}));

vi.mock("../../src/models/subjectModel.js", () => ({
  findSubjectsByExamId: vi.fn(async (examId) =>
    Array.from(store.subjects.values()).filter((s) => s.exam_id === examId)
  ),
  createSubjectForExam: vi.fn(async (examId, userId, { name, isWeak }) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    const sub = { id: store.seq.subject++, exam_id: examId, name, is_weak: Boolean(isWeak) };
    store.subjects.set(sub.id, sub);
    return sub;
  }),
}));

vi.mock("../../src/models/topicModel.js", () => ({
  findTopicsByExamForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return [];
    const subIds = new Set(
      Array.from(store.subjects.values())
        .filter((s) => s.exam_id === examId)
        .map((s) => s.id)
    );
    return Array.from(store.topics.values()).filter((t) => subIds.has(t.subject_id));
  }),
  createTopicsForExam: vi.fn(async (examId, userId, topics) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return null;
    return topics.map((item) => {
      const record = {
        id: store.seq.topic++,
        subject_id: item.subjectId,
        name: item.name,
        weight: item.weight,
        est_minutes: item.estMinutes,
        done_minutes: 30,
        confidence: item.confidence,
        revision_stage: 0,
        missed_count: 0,
        last_studied_on: null,
        status: "in_progress",
      };
      store.topics.set(record.id, record);
      return record;
    });
  }),
}));

vi.mock("../../src/models/taskModel.js", () => ({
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
}));

const { default: app } = await import("../../src/app.js");

describe("AI Suggest, Readiness & Weekly Report API", () => {
  beforeEach(() => {
    store.users.clear();
    store.exams.clear();
    store.subjects.clear();
    store.topics.clear();
    store.tasks = [];
    store.seq = { user: 1, exam: 1, subject: 1, topic: 1, task: 1 };
  });

  it("returns topic suggestions, readiness breakdown, and weekly report", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "naitik@example.com",
      password: "Password123",
      timezone: "UTC",
    });

    const examRes = await agent.post("/api/exams").send({
      title: "Algorithms Exam",
      examDate: "2027-03-01",
      goal: "Ace it",
      dailyMinutes: 120,
      subjects: [{ name: "Graphs", isWeak: true }],
    });
    const examId = examRes.body.exam.id;
    const subjectId = examRes.body.exam.subjects[0].id;

    const suggestRes = await agent.post(`/api/exams/${examId}/topics/suggest`);
    expect(suggestRes.status).toBe(200);
    expect(suggestRes.body.source).toBe("fallback");
    expect(suggestRes.body.suggestions[0].topics.length).toBeGreaterThanOrEqual(3);

    const addSubjectRes = await agent.post(`/api/exams/${examId}/subjects`).send({
      name: "Physics",
      isWeak: true,
    });
    expect(addSubjectRes.status).toBe(201);
    const physicsId = addSubjectRes.body.subject.id;

    const physicsSuggestRes = await agent
      .post(`/api/exams/${examId}/topics/suggest`)
      .send({ subjectId: physicsId });
    expect(physicsSuggestRes.status).toBe(200);
    expect(physicsSuggestRes.body.suggestions).toHaveLength(1);
    expect(physicsSuggestRes.body.suggestions[0].subjectName).toBe("Physics");
    expect(
      physicsSuggestRes.body.suggestions[0].topics.some((t) => t.name.includes("Kinematics"))
    ).toBe(true);

    await agent.post(`/api/exams/${examId}/topics`).send({
      topics: [{ subjectId, name: "Shortest Paths", weight: 5, estMinutes: 60, confidence: 4 }],
    });

    const today = new Date().toISOString().slice(0, 10);
    store.tasks.push({
      id: store.seq.task++,
      exam_id: examId,
      topic_id: 1,
      task_date: today,
      task_type: "study",
      minutes: 30,
      status: "done",
    });

    const readinessRes = await agent.get(`/api/exams/${examId}/readiness`);
    expect(readinessRes.status).toBe(200);
    expect(readinessRes.body.readiness.isEstimate).toBe(true);
    expect(readinessRes.body.readiness.score).toBeGreaterThan(0);

    const reportRes = await agent.get("/api/reports/weekly");
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.report.completedMinutes).toBe(30);
    expect(reportRes.body.report.days).toHaveLength(7);
    expect(reportRes.body.report.aiInsight.summary.length).toBeGreaterThan(10);
  });
});
