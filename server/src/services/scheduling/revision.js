import { addDays, diffDays } from "../../utils/dateUtils.js";

export const REVISION_INTERVALS = [1, 3, 7, 14, 30];

export function nextRevisionStage(currentStage, confidenceRating) {
  const stage = Math.max(0, Math.min(REVISION_INTERVALS.length - 1, Number(currentStage) || 0));
  if (confidenceRating >= 4) {
    return Math.min(REVISION_INTERVALS.length - 1, stage + 1);
  }
  if (confidenceRating === 3) {
    return stage;
  }
  return 0;
}

export function getIntervalForStage(stage) {
  const clamped = Math.max(0, Math.min(REVISION_INTERVALS.length - 1, Number(stage) || 0));
  return REVISION_INTERVALS[clamped];
}

export function getNextRevisionDate({ lastStudiedOn, revisionStage, examDate, today }) {
  const baseDate = lastStudiedOn || today;
  const interval = getIntervalForStage(revisionStage);
  const rawDueDate = addDays(baseDate, interval);
  const effectiveDueDate = rawDueDate < today ? today : rawDueDate;

  if (examDate && effectiveDueDate > examDate) {
    return null;
  }
  return effectiveDueDate;
}

export function isRevisionDue(topic, today) {
  if (!topic.last_studied_on) return false;
  const interval = getIntervalForStage(topic.revision_stage);
  const dueDate = addDays(topic.last_studied_on, interval);
  return diffDays(dueDate, today) >= 0;
}
