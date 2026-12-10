import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";
process.env.YOUTUBE_API_KEY = "";

const store = {
  users: new Map(),
  streaks: new Map(),
  badges: new Map(),
  pomodoros: [],
  topics: new Map(),
  videoCache: new Map(),
  seq: { user: 1, pomodoro: 1, topic: 1 },
};

const { computeStreakTransition } = await import("../../src/services/streakService.js");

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
    const id = store.seq.user++;
    const record = {
      id,
      name,
      email,
      password_hash: passwordHash,
      timezone,
      xp: 0,
      created_at: new Date().toISOString(),
    };
    store.users.set(email, record);
    store.streaks.set(id, {
      current_count: 0,
      best_count: 0,
      last_active_on: null,
      freezes_left: 1,
      freeze_reset_at: null,
    });
    store.badges.set(id, new Set());
    const { password_hash: _hash, ...safeUser } = record;
    return safeUser;
  }),
}));

vi.mock("../../src/models/pomodoroModel.js", () => ({
  createPomodoroSession: vi.fn(async ({ userId, taskId, startedAt, endedAt, minutes }) => {
    const record = {
      id: store.seq.pomodoro++,
      user_id: userId,
      task_id: taskId,
      started_at: startedAt,
      ended_at: endedAt,
      minutes,
    };
    store.pomodoros.push(record);
    return record;
  }),
  findRecentPomodoroSessions: vi.fn(async (userId) =>
    store.pomodoros.filter((p) => p.user_id === userId)
  ),
}));

vi.mock("../../src/models/rewardModel.js", () => ({
  BADGE_DEFINITIONS: [
    { code: "STREAK_3", days: 3, label: "3-Day Momentum" },
    { code: "STREAK_7", days: 7, label: "7-Day Consistency" },
    { code: "STREAK_30", days: 30, label: "30-Day Mastery Habit" },
  ],
  getRewardsSummary: vi.fn(async (userId) => {
    const user = Array.from(store.users.values()).find((u) => u.id === userId);
    const streak = store.streaks.get(userId);
    const badges = Array.from(store.badges.get(userId) || []).map((code) => ({
      badge_code: code,
    }));
    return { xp: user?.xp ?? 0, streak, badges };
  }),
  awardActivityReward: vi.fn(async (userId, xpAmount, today) => {
    const user = Array.from(store.users.values()).find((u) => u.id === userId);
    user.xp += xpAmount;
    const nextStreak = computeStreakTransition({
      streak: store.streaks.get(userId),
      today,
    });
    store.streaks.set(userId, nextStreak);
    const badgeSet = store.badges.get(userId);
    if (nextStreak.current_count >= 3) badgeSet.add("STREAK_3");
    return {
      xp: user.xp,
      streak: nextStreak,
      badges: Array.from(badgeSet).map((code) => ({ badge_code: code })),
    };
  }),
}));

vi.mock("../../src/models/topicModel.js", () => ({
  findTopicByIdForUser: vi.fn(async (topicId, userId) => {
    const topic = store.topics.get(topicId);
    return topic && topic.owner_id === userId ? topic : null;
  }),
}));

vi.mock("../../src/models/videoModel.js", () => ({
  findCachedVideos: vi.fn(async (queryKey) => store.videoCache.get(queryKey) || null),
  upsertCachedVideos: vi.fn(async (queryKey, videos, fetchedAt) => {
    store.videoCache.set(queryKey, { queryKey, videos, fetchedAt });
  }),
}));

const { default: app } = await import("../../src/app.js");

describe("Pomodoro, Rewards & YouTube API", () => {
  beforeEach(() => {
    store.users.clear();
    store.streaks.clear();
    store.badges.clear();
    store.pomodoros = [];
    store.topics.clear();
    store.videoCache.clear();
    store.seq = { user: 1, pomodoro: 1, topic: 1 };
  });

  it("records a Pomodoro session, awards 10 XP and streak, and returns rewards", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "naitik@example.com",
      password: "Password123",
      timezone: "UTC",
    });

    const now = new Date();
    const start = new Date(now.getTime() - 25 * 60 * 1000).toISOString();
    const end = now.toISOString();

    const pomRes = await agent.post("/api/pomodoro").send({
      startedAt: start,
      endedAt: end,
      minutes: 25,
    });
    expect(pomRes.status).toBe(201);
    expect(pomRes.body.rewards.xp).toBe(10);
    expect(pomRes.body.rewards.streak.current_count).toBe(1);

    const rewardsRes = await agent.get("/api/rewards");
    expect(rewardsRes.status).toBe(200);
    expect(rewardsRes.body.rewards.xp).toBe(10);
    expect(rewardsRes.body.badgeCatalog).toHaveLength(3);
  });

  it("returns cached videos when fresh and falls back gracefully when YouTube key is absent", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      name: "Naitik",
      email: "yt@example.com",
      password: "Password123",
    });
    const userId = reg.body.user.id;

    store.topics.set(1, {
      id: 1,
      owner_id: userId,
      name: "Dynamic Programming",
      subject_name: "Algorithms",
    });

    const fallbackRes = await agent.get("/api/topics/1/videos");
    expect(fallbackRes.status).toBe(200);
    expect(fallbackRes.body.source).toBe("fallback");
    expect(fallbackRes.body.searchUrl).toContain("youtube.com/results");
    expect(fallbackRes.body.suggestedLectures).toHaveLength(3);

    store.videoCache.set("algorithms dynamic programming", {
      queryKey: "algorithms dynamic programming",
      videos: [{ videoId: "abc123", title: "DP Intro", watchUrl: "https://www.youtube.com/watch?v=abc123" }],
      fetchedAt: new Date().toISOString(),
    });

    const cachedRes = await agent.get("/api/topics/1/videos");
    expect(cachedRes.status).toBe(200);
    expect(cachedRes.body.source).toBe("cache");
    expect(cachedRes.body.videos).toHaveLength(1);
  });
});
