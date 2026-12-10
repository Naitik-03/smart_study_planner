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
  seq: { user: 1, exam: 1, subject: 1, topic: 1 },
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
        created_at: new Date().toISOString(),
      };
      store.exams.set(examId, exam);

      const createdSubjects = subjects.map((sub) => {
        const record = {
          id: store.seq.subject++,
          exam_id: examId,
          name: sub.name,
          is_weak: Boolean(sub.isWeak),
        };
        store.subjects.set(record.id, record);
        return record;
      });

      return { ...exam, subjects: createdSubjects };
    }
  ),
  findExamsByUserId: vi.fn(async (userId) => {
    return Array.from(store.exams.values())
      .filter((exam) => exam.user_id === userId)
      .map((exam) => {
        const subs = Array.from(store.subjects.values()).filter((s) => s.exam_id === exam.id);
        const subIds = new Set(subs.map((s) => s.id));
        const topics = Array.from(store.topics.values()).filter((t) => subIds.has(t.subject_id));
        return {
          ...exam,
          subject_count: subs.length,
          topic_count: topics.length,
        };
      });
  }),
  findExamByIdForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    return exam && exam.user_id === userId ? exam : null;
  }),
  deleteExamForUser: vi.fn(async (examId, userId) => {
    const exam = store.exams.get(examId);
    if (!exam || exam.user_id !== userId) return false;
    store.exams.delete(examId);
    return true;
  }),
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

    for (const item of topics) {
      if (!subMap.has(item.subjectId)) {
        const err = new Error("INVALID_SUBJECT_FOR_EXAM");
        err.isInvalidSubject = true;
        throw err;
      }
    }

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
  updateTopicForUser: vi.fn(async (topicId, userId, updates) => {
    const topic = store.topics.get(topicId);
    if (!topic) return null;
    const sub = store.subjects.get(topic.subject_id);
    const exam = sub ? store.exams.get(sub.exam_id) : null;
    if (!exam || exam.user_id !== userId) return null;

    const updated = {
      ...topic,
      ...(updates.name !== undefined ? { name: updates.name } : {}),
      ...(updates.weight !== undefined ? { weight: updates.weight } : {}),
      ...(updates.estMinutes !== undefined ? { est_minutes: updates.estMinutes } : {}),
      ...(updates.confidence !== undefined ? { confidence: updates.confidence } : {}),
    };
    store.topics.set(topicId, updated);
    return updated;
  }),
  deleteTopicForUser: vi.fn(async (topicId, userId) => {
    const topic = store.topics.get(topicId);
    if (!topic) return false;
    const sub = store.subjects.get(topic.subject_id);
    const exam = sub ? store.exams.get(sub.exam_id) : null;
    if (!exam || exam.user_id !== userId) return false;
    store.topics.delete(topicId);
    return true;
  }),
}));

const { default: app } = await import("../../src/app.js");

async function registerStudent(name, email) {
  const agent = request.agent(app);
  await agent.post("/api/auth/register").send({
    name,
    email,
    password: "Password123",
    timezone: "UTC",
  });
  return agent;
}

describe("Exams and Topics API", () => {
  beforeEach(() => {
    store.users.clear();
    store.exams.clear();
    store.subjects.clear();
    store.topics.clear();
    store.seq = { user: 1, exam: 1, subject: 1, topic: 1 };
  });

  it("creates an exam with subjects, adds topics, updates, and deletes a topic", async () => {
    const alice = await registerStudent("Alice", "alice@example.com");

    const createRes = await alice.post("/api/exams").send({
      title: "GATE CS 2027",
      examDate: "2027-02-07",
      goal: "Top 100 rank",
      dailyMinutes: 180,
      subjects: [
        { name: "Algorithms", isWeak: true },
        { name: "Operating Systems", isWeak: false },
      ],
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.exam.subjects).toHaveLength(2);
    const examId = createRes.body.exam.id;
    const algoSubjectId = createRes.body.exam.subjects[0].id;

    const topicRes = await alice.post(`/api/exams/${examId}/topics`).send({
      topics: [
        {
          subjectId: algoSubjectId,
          name: "Dynamic Programming",
          weight: 5,
          estMinutes: 120,
          confidence: 2,
        },
      ],
    });

    expect(topicRes.status).toBe(201);
    expect(topicRes.body.topics[0].name).toBe("Dynamic Programming");
    const topicId = topicRes.body.topics[0].id;

    const patchRes = await alice.patch(`/api/topics/${topicId}`).send({
      confidence: 4,
      estMinutes: 90,
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.topic.confidence).toBe(4);
    expect(patchRes.body.topic.est_minutes).toBe(90);

    const getRes = await alice.get(`/api/exams/${examId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.exam.topics).toHaveLength(1);

    const delTopicRes = await alice.delete(`/api/topics/${topicId}`);
    expect(delTopicRes.status).toBe(200);
  });

  it("enforces record ownership across students and rejects invalid subject references", async () => {
    const alice = await registerStudent("Alice", "alice@example.com");
    const bob = await registerStudent("Bob", "bob@example.com");

    const aliceExam = await alice.post("/api/exams").send({
      title: "Finals",
      examDate: "2027-05-01",
      goal: "90% overall",
      dailyMinutes: 120,
      subjects: [{ name: "Databases", isWeak: true }],
    });
    const aliceExamId = aliceExam.body.exam.id;
    const aliceSubjectId = aliceExam.body.exam.subjects[0].id;

    const aliceTopic = await alice.post(`/api/exams/${aliceExamId}/topics`).send({
      topics: [{ subjectId: aliceSubjectId, name: "B-Trees" }],
    });
    const aliceTopicId = aliceTopic.body.topics[0].id;

    const bobList = await bob.get("/api/exams");
    expect(bobList.status).toBe(200);
    expect(bobList.body.exams).toHaveLength(0);

    const bobGet = await bob.get(`/api/exams/${aliceExamId}`);
    expect(bobGet.status).toBe(404);

    const bobAddTopic = await bob.post(`/api/exams/${aliceExamId}/topics`).send({
      topics: [{ subjectId: aliceSubjectId, name: "Hijack" }],
    });
    expect(bobAddTopic.status).toBe(404);

    const bobPatchTopic = await bob.patch(`/api/topics/${aliceTopicId}`).send({ weight: 5 });
    expect(bobPatchTopic.status).toBe(404);

    const bobDeleteExam = await bob.delete(`/api/exams/${aliceExamId}`);
    expect(bobDeleteExam.status).toBe(404);

    const badSubject = await alice.post(`/api/exams/${aliceExamId}/topics`).send({
      topics: [{ subjectId: 9999, name: "Invalid Subject Topic" }],
    });
    expect(badSubject.status).toBe(400);
    expect(badSubject.body.error.code).toBe("INVALID_SUBJECT");

    const pastExam = await alice.post("/api/exams").send({
      title: "Past Exam",
      examDate: "2020-01-01",
      goal: "Should fail",
      dailyMinutes: 60,
      subjects: [{ name: "History", isWeak: false }],
    });
    expect(pastExam.status).toBe(400);
    expect(pastExam.body.error.code).toBe("PAST_EXAM_DATE");
  });
});
