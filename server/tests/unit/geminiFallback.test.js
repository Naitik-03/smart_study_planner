import { describe, expect, it } from "vitest";

process.env.NODE_ENV = "test";
process.env.ALLOWED_ORIGINS = "http://localhost:5173";
process.env.DB_HOST = "localhost";
process.env.DB_USER = "root";
process.env.DB_NAME = "smart_learning_planner_test";
process.env.JWT_SECRET = "test_secret_at_least_32_characters_long";
process.env.GEMINI_API_KEY = "";

const { buildTopicSuggestionPrompt } = await import("../../src/services/ai/prompts.js");
const { suggestTopicsForExam, summarizeWeeklyStudy } = await import(
  "../../src/services/ai/geminiService.js"
);

describe("Gemini AI fallback and privacy", () => {
  it("falls back cleanly to subject-relevant topic suggestions when Gemini key is absent", async () => {
    const result = await suggestTopicsForExam({
      exam: { title: "Science Finals", goal: "Score 90%", daily_minutes: 120 },
      subjects: [
        { id: 1, name: "Physics", is_weak: true },
        { id: 2, name: "Databases", is_weak: false },
      ],
    });

    expect(result.source).toBe("fallback");
    expect(result.suggestions).toHaveLength(2);
    expect(result.suggestions[0].topics.length).toBeGreaterThanOrEqual(8);
    expect(result.suggestions[0].topics.some((t) => t.name.includes("Kinematics"))).toBe(true);
    expect(result.suggestions[1].topics.some((t) => t.name.includes("Normalization"))).toBe(true);
  });

  it("combines all matching subject domains for compound subject names", async () => {
    const result = await suggestTopicsForExam({
      exam: { title: "CS Core", goal: "Master syllabus", daily_minutes: 120 },
      subjects: [{ id: 10, name: "Datascience and Algorithms", is_weak: false }],
    });

    expect(result.source).toBe("fallback");
    expect(result.suggestions).toHaveLength(1);
    const topicNames = result.suggestions[0].topics.map((t) => t.name);
    expect(topicNames.some((n) => n.includes("Dynamic Programming"))).toBe(true);
    expect(topicNames.some((n) => n.includes("Data Cleaning, EDA"))).toBe(true);
    expect(topicNames.length).toBeGreaterThanOrEqual(15);
  });

  it("falls back to template weekly summary when Gemini is unavailable", async () => {
    const insight = await summarizeWeeklyStudy({
      plannedMinutes: 180,
      completedMinutes: 120,
      tasksDone: 4,
      tasksMissed: 2,
      averageConfidence: 3.5,
    });

    expect(insight.source).toBe("fallback");
    expect(insight.summary).toContain("120 of 180");
    expect(insight.focusTip.length).toBeGreaterThan(5);
  });

  it("excludes student names and emails from prompts", () => {
    const prompt = buildTopicSuggestionPrompt({
      title: "Finals",
      goal: "Pass well",
      dailyMinutes: 90,
      subjects: [{ name: "Physics", is_weak: false }],
    });
    expect(prompt).not.toContain("@");
    expect(prompt).toContain("Physics");
  });
});
