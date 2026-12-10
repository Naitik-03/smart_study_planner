import { env } from "../../config/env.js";
import { getGeminiClient } from "../../config/gemini.js";
import { buildTopicSuggestionPrompt, buildWeeklySummaryPrompt } from "./prompts.js";
import {
  topicSuggestionsJsonSchema,
  topicSuggestionsResponseSchema,
  weeklySummaryJsonSchema,
  weeklySummaryResponseSchema,
} from "./schemas.js";
import { getCatalogTopicsForSubject } from "./subjectTopicsCatalog.js";

const AI_TIMEOUT_MS = 15000;

function extractOutputText(interaction) {
  if (interaction?.output_text) {
    return interaction.output_text;
  }
  const outputs = interaction?.outputs;
  if (Array.isArray(outputs)) {
    for (let i = outputs.length - 1; i >= 0; i -= 1) {
      if (outputs[i]?.text) return outputs[i].text;
    }
  }
  return "";
}

async function runStructuredInteraction(prompt, schema, zodSchema) {
  const ai = getGeminiClient();
  if (!ai) {
    return null;
  }

  let timer;
  try {
    const requestPromise = ai.interactions.create({
      model: env.geminiModel,
      input: prompt,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema,
      },
    });

    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("Gemini request timed out")), AI_TIMEOUT_MS);
    });

    const interaction = await Promise.race([requestPromise, timeoutPromise]);
    const text = extractOutputText(interaction);
    if (!text) return null;

    return zodSchema.parse(JSON.parse(text));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function buildFallbackTopicSuggestions(subjects) {
  return subjects.map((subject) => ({
    subjectId: subject.id,
    subjectName: subject.name,
    isWeak: Boolean(subject.is_weak),
    topics: getCatalogTopicsForSubject(subject),
  }));
}

export async function suggestTopicsForExam({ exam, subjects }) {
  const prompt = buildTopicSuggestionPrompt({
    title: exam.title,
    goal: exam.goal,
    dailyMinutes: exam.daily_minutes,
    subjects,
  });

  const aiResult = await runStructuredInteraction(
    prompt,
    topicSuggestionsJsonSchema,
    topicSuggestionsResponseSchema
  );

  if (!aiResult) {
    return {
      source: "fallback",
      suggestions: buildFallbackTopicSuggestions(subjects),
    };
  }

  const subjectByName = new Map(
    subjects.map((s) => [s.name.trim().toLowerCase(), s])
  );

  const matched = [];
  const matchedIds = new Set();
  for (const group of aiResult.suggestions) {
    const subject = subjectByName.get(group.subjectName.trim().toLowerCase());
    if (!subject || matchedIds.has(subject.id)) continue;
    matchedIds.add(subject.id);
    matched.push({
      subjectId: subject.id,
      subjectName: subject.name,
      isWeak: Boolean(subject.is_weak),
      topics: group.topics.map((t) => ({
        name: t.name,
        weight: t.weight,
        estMinutes: t.estMinutes,
        confidence: subject.is_weak ? 2 : 3,
        reason: t.reason,
      })),
    });
  }

  if (matched.length === 0) {
    return {
      source: "fallback",
      suggestions: buildFallbackTopicSuggestions(subjects),
    };
  }

  const missingSubjects = subjects.filter((s) => !matchedIds.has(s.id));
  if (missingSubjects.length > 0) {
    matched.push(...buildFallbackTopicSuggestions(missingSubjects));
  }

  return {
    source: "gemini",
    suggestions: matched,
  };
}

export function buildFallbackWeeklySummary(stats) {
  const rate = stats.plannedMinutes > 0
    ? Math.round((stats.completedMinutes / stats.plannedMinutes) * 100)
    : 0;

  if (stats.plannedMinutes === 0) {
    return {
      source: "fallback",
      summary: "No study sessions were scheduled during this 7-day window yet.",
      focusTip: "Generate an exam schedule and complete your first 25-minute block today.",
    };
  }

  const summary = `You completed ${stats.completedMinutes} of ${stats.plannedMinutes} planned minutes (${rate}%) across ${stats.tasksDone} finished session(s), with an average topic confidence of ${stats.averageConfidence}/5.`;
  const focusTip =
    stats.tasksMissed > 0
      ? "Rebalance missed sessions and tackle your lowest-confidence weak topic first."
      : "Keep your momentum steady by rating confidence after each finished topic.";

  return { source: "fallback", summary, focusTip };
}

export async function summarizeWeeklyStudy(stats) {
  if (
    Number(stats.plannedMinutes || 0) === 0 &&
    Number(stats.tasksDone || 0) === 0 &&
    Number(stats.tasksMissed || 0) === 0
  ) {
    return buildFallbackWeeklySummary(stats);
  }

  const prompt = buildWeeklySummaryPrompt({ stats });
  const aiResult = await runStructuredInteraction(
    prompt,
    weeklySummaryJsonSchema,
    weeklySummaryResponseSchema
  );

  if (!aiResult) {
    return buildFallbackWeeklySummary(stats);
  }

  return {
    source: "gemini",
    summary: aiResult.summary,
    focusTip: aiResult.focusTip,
  };
}
