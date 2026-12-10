import { diffDays } from "../../utils/dateUtils.js";
import { getIntervalForStage } from "./revision.js";

export const PRIORITY_WEIGHTS = {
  lowConfidence: 0.3,
  weakSubject: 0.2,
  examWeight: 0.2,
  forgettingRisk: 0.2,
  missedCount: 0.1,
};

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

export function computeForgettingRisk(topic, today) {
  if (!topic.last_studied_on) {
    return 0.5;
  }
  const daysSinceStudy = Math.max(0, diffDays(topic.last_studied_on, today));
  const interval = getIntervalForStage(topic.revision_stage);
  return clamp01(1 - Math.exp(-daysSinceStudy / interval));
}

export function scoreTopicPriority(topic, today) {
  const confidence = Number(topic.confidence ?? 3);
  const weight = Number(topic.weight ?? 3);
  const missedCount = Number(topic.missed_count ?? 0);

  const factors = {
    lowConfidence: clamp01((5 - confidence) / 4),
    weakSubject: topic.is_weak ? 1 : 0,
    examWeight: clamp01((weight - 1) / 4),
    forgettingRisk: computeForgettingRisk(topic, today),
    missedCount: clamp01(Math.min(missedCount, 3) / 3),
  };

  const score =
    PRIORITY_WEIGHTS.lowConfidence * factors.lowConfidence +
    PRIORITY_WEIGHTS.weakSubject * factors.weakSubject +
    PRIORITY_WEIGHTS.examWeight * factors.examWeight +
    PRIORITY_WEIGHTS.forgettingRisk * factors.forgettingRisk +
    PRIORITY_WEIGHTS.missedCount * factors.missedCount;

  const reasons = [];
  if (confidence <= 2) reasons.push("low confidence");
  if (topic.is_weak) reasons.push("weak subject");
  if (weight >= 4) reasons.push("high exam weight");
  if (factors.forgettingRisk >= 0.6) reasons.push("high forgetting risk");
  if (missedCount > 0) reasons.push(`${missedCount} missed`);
  if (reasons.length === 0) reasons.push("balanced priority");

  return {
    score: Number(score.toFixed(4)),
    factors: {
      lowConfidence: Number(factors.lowConfidence.toFixed(3)),
      weakSubject: factors.weakSubject,
      examWeight: Number(factors.examWeight.toFixed(3)),
      forgettingRisk: Number(factors.forgettingRisk.toFixed(3)),
      missedCount: Number(factors.missedCount.toFixed(3)),
    },
    reasons,
  };
}

export function rankTopics(topics, today) {
  return topics
    .map((topic) => {
      const priority = scoreTopicPriority(topic, today);
      return {
        ...topic,
        priorityScore: priority.score,
        priorityFactors: priority.factors,
        priorityReasons: priority.reasons,
      };
    })
    .sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      if ((b.weight ?? 0) !== (a.weight ?? 0)) {
        return (b.weight ?? 0) - (a.weight ?? 0);
      }
      return (a.id ?? 0) - (b.id ?? 0);
    });
}
