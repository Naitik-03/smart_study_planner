import { addDays } from "../utils/dateUtils.js";

export const READINESS_WEIGHTS = {
  coverage: 0.35,
  confidence: 0.25,
  completionLast14Days: 0.2,
  revisionsOnTime: 0.2,
};

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

export function calculateReadiness({ topics = [], tasks = [], today }) {
  if (topics.length === 0) {
    return {
      score: 0,
      isEstimate: true,
      weights: READINESS_WEIGHTS,
      components: {
        coverage: 0,
        confidence: 0,
        completionLast14Days: 0,
        revisionsOnTime: 0,
      },
      note: "Estimate only — add topics and complete scheduled sessions to calibrate readiness.",
    };
  }

  const totalEstimated = topics.reduce((sum, t) => sum + Math.max(0, Number(t.est_minutes || 0)), 0);
  const totalCovered = topics.reduce(
    (sum, t) => sum + Math.min(Number(t.done_minutes || 0), Math.max(0, Number(t.est_minutes || 0))),
    0
  );
  const coverage = totalEstimated > 0 ? clamp01(totalCovered / totalEstimated) : 0;

  const avgConfidenceScaled =
    topics.reduce((sum, t) => sum + clamp01((Number(t.confidence || 1) - 1) / 4), 0) /
    topics.length;

  const windowStart = addDays(today, -13);
  const recentDecidedTasks = tasks.filter(
    (t) =>
      t.task_date >= windowStart &&
      t.task_date <= today &&
      (t.status === "done" || t.status === "missed")
  );
  const recentDoneCount = recentDecidedTasks.filter((t) => t.status === "done").length;
  const completionLast14Days =
    recentDecidedTasks.length > 0 ? clamp01(recentDoneCount / recentDecidedTasks.length) : 0;

  const dueRevisions = tasks.filter(
    (t) =>
      t.task_date <= today &&
      (t.task_type === "revision" || t.task_type === "mock") &&
      (t.status === "done" || t.status === "missed")
  );
  const doneRevisions = dueRevisions.filter((t) => t.status === "done").length;
  const revisionsOnTime =
    dueRevisions.length > 0
      ? clamp01(doneRevisions / dueRevisions.length)
      : coverage > 0
        ? 1
        : 0;

  const score = Math.round(
    100 *
      (READINESS_WEIGHTS.coverage * coverage +
        READINESS_WEIGHTS.confidence * avgConfidenceScaled +
        READINESS_WEIGHTS.completionLast14Days * completionLast14Days +
        READINESS_WEIGHTS.revisionsOnTime * revisionsOnTime)
  );

  return {
    score,
    isEstimate: true,
    weights: READINESS_WEIGHTS,
    components: {
      coverage: Math.round(coverage * 100),
      confidence: Math.round(avgConfidenceScaled * 100),
      completionLast14Days: Math.round(completionLast14Days * 100),
      revisionsOnTime: Math.round(revisionsOnTime * 100),
    },
    note: "Heuristic estimate based on coverage, confidence, recent consistency, and on-time revisions.",
  };
}
