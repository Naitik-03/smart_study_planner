import { addDays, listDateRange } from "../../utils/dateUtils.js";
import { rankTopics } from "./priority.js";
import { getIntervalForStage } from "./revision.js";

export const SLOT_MINUTES = 30;
export const STUDY_MINUTES_PER_SLOT = 25;
export const BREAK_MINUTES_PER_SLOT = 5;
const MAX_TOPIC_SLOTS_PER_DAY = 2;
const REVISION_DAY_RATIO = 0.15;
const DUE_REVISION_SLOT_RATIO = 0.3;
const SINGLE_SUBJECT_DAY_RATIO = 0.6;

function buildPlanningDates(today, examDate) {
  if (today > examDate) return [];
  if (today === examDate) return [today];
  return listDateRange(today, addDays(examDate, -1));
}

export function generateStudySchedule({
  exam,
  subjects = [],
  topics = [],
  occupiedTasks = [],
  today,
}) {
  const slotsPerDay = Math.floor(Number(exam.daily_minutes || 0) / SLOT_MINUTES);
  const allDates = buildPlanningDates(today, exam.exam_date);

  if (slotsPerDay <= 0 || allDates.length === 0 || topics.length === 0) {
    const remaining = topics
      .map((t) => ({
        topicId: t.id,
        name: t.name,
        subjectName: t.subject_name || "",
        remainingMinutes: Math.max(0, (t.est_minutes || 0) - (t.done_minutes || 0)),
      }))
      .filter((t) => t.remainingMinutes > 0);

    return {
      tasks: [],
      priorities: rankTopics(topics, today),
      uncoveredTopics: remaining,
      warnings:
        remaining.length > 0
          ? ["No available study slots before the exam date."]
          : [],
      summary: {
        totalDays: allDates.length,
        studyDays: 0,
        revisionDays: 0,
        slotsPerDay,
        totalSlotsScheduled: 0,
        studyMinutesPerSlot: STUDY_MINUTES_PER_SLOT,
        breakMinutesPerSlot: BREAK_MINUTES_PER_SLOT,
      },
    };
  }

  // Keep short 1-2 day sprints (like exam tomorrow) open for priority study instead of reserving 2 revision-only days.
  const revisionOnlyCount =
    allDates.length <= 2
      ? 0
      : Math.min(allDates.length - 1, Math.max(2, Math.ceil(allDates.length * REVISION_DAY_RATIO)));
  const studyDates = allDates.slice(0, allDates.length - revisionOnlyCount);
  const revisionDates = allDates.slice(allDates.length - revisionOnlyCount);

  const ranked = rankTopics(topics, today);
  const topicSubjectMap = new Map(ranked.map((t) => [t.id, t.subject_id]));
  const distinctSubjects = new Set(
    subjects.length > 0 ? subjects.map((s) => s.id) : ranked.map((t) => t.subject_id)
  );
  const enforceSubjectCap = distinctSubjects.size >= 2;
  const maxSubjectSlots = Math.max(1, Math.floor(slotsPerDay * SINGLE_SUBJECT_DAY_RATIO));

  // Track slots already consumed on >= today by done or missed tasks so rebalancing never overbooks a day.
  const occupiedSlotsByDate = new Map();
  const occupiedTopicsByDate = new Map();
  const occupiedSubjectsByDate = new Map();

  for (const existing of occupiedTasks) {
    if (existing.task_date < today) continue;
    const d = existing.task_date;
    occupiedSlotsByDate.set(d, (occupiedSlotsByDate.get(d) || 0) + 1);

    if (!occupiedTopicsByDate.has(d)) occupiedTopicsByDate.set(d, new Map());
    const tMap = occupiedTopicsByDate.get(d);
    tMap.set(existing.topic_id, (tMap.get(existing.topic_id) || 0) + 1);

    const subId = existing.subject_id ?? topicSubjectMap.get(existing.topic_id);
    if (subId !== undefined) {
      if (!occupiedSubjectsByDate.has(d)) occupiedSubjectsByDate.set(d, new Map());
      const sMap = occupiedSubjectsByDate.get(d);
      sMap.set(subId, (sMap.get(subId) || 0) + 1);
    }
  }

  const stateByTopicId = new Map();
  for (const topic of ranked) {
    const remainingMinutes = Math.max(
      0,
      Number(topic.est_minutes || 0) - Number(topic.done_minutes || 0)
    );
    const remainingSlots = Math.ceil(remainingMinutes / SLOT_MINUTES);

    let nextRevisionDate = null;
    if (topic.last_studied_on) {
      const interval = getIntervalForStage(topic.revision_stage);
      const rawDue = addDays(topic.last_studied_on, interval);
      const due = rawDue < today ? today : rawDue;
      if (due <= exam.exam_date) {
        nextRevisionDate = due;
      }
    }

    stateByTopicId.set(topic.id, {
      topic,
      remainingSlots,
      remainingMinutes,
      nextRevisionDate,
      revisionStage: Number(topic.revision_stage || 0),
    });
  }

  const tasks = [];

  for (let studyDateIndex = 0; studyDateIndex < studyDates.length; studyDateIndex += 1) {
    const date = studyDates[studyDateIndex];
    const topicDayCount = new Map(occupiedTopicsByDate.get(date) || []);
    const subjectDayCount = new Map(occupiedSubjectsByDate.get(date) || []);
    let usedSlots = occupiedSlotsByDate.get(date) || 0;
    if (usedSlots >= slotsPerDay) continue;

    const canUseSubject = (subjectId) => {
      if (!enforceSubjectCap) return true;
      const activeSubjectsWithWork = new Set(
        Array.from(stateByTopicId.values())
          .filter((s) => s.remainingSlots > 0)
          .map((s) => s.topic.subject_id)
      );
      if (activeSubjectsWithWork.size < 2 && usedSlots > 0) {
        return true;
      }
      return (subjectDayCount.get(subjectId) || 0) < maxSubjectSlots;
    };

    const recordSlot = (topic, taskType) => {
      tasks.push({
        exam_id: exam.id,
        topic_id: topic.id,
        task_date: date,
        task_type: taskType,
        minutes: SLOT_MINUTES,
        status: "pending",
      });
      usedSlots += 1;
      topicDayCount.set(topic.id, (topicDayCount.get(topic.id) || 0) + 1);
      subjectDayCount.set(
        topic.subject_id,
        (subjectDayCount.get(topic.subject_id) || 0) + 1
      );
    };

    const scheduleStudyCandidate = (candidate) => {
      const state = stateByTopicId.get(candidate.id);
      recordSlot(candidate, "study");
      state.remainingSlots -= 1;
      state.remainingMinutes = Math.max(0, state.remainingMinutes - SLOT_MINUTES);

      if (state.remainingSlots === 0 && !state.nextRevisionDate) {
        const firstRev = addDays(date, getIntervalForStage(state.revisionStage));
        if (firstRev <= exam.exam_date) {
          state.nextRevisionDate = firstRev;
        }
      }
    };

    const maxRevisionSlots = Math.max(1, Math.floor(slotsPerDay * DUE_REVISION_SLOT_RATIO));
    let revisionSlotsUsed = 0;

    for (const item of ranked) {
      if (usedSlots >= slotsPerDay || revisionSlotsUsed >= maxRevisionSlots) break;
      const state = stateByTopicId.get(item.id);
      if (!state.nextRevisionDate || state.nextRevisionDate > date) continue;
      if ((topicDayCount.get(item.id) || 0) >= MAX_TOPIC_SLOTS_PER_DAY) continue;
      if (!canUseSubject(item.subject_id)) continue;

      recordSlot(item, "revision");
      revisionSlotsUsed += 1;
      const nextStage = Math.min(4, state.revisionStage + 1);
      state.revisionStage = nextStage;
      const nextDue = addDays(date, getIntervalForStage(nextStage));
      state.nextRevisionDate = nextDue <= exam.exam_date ? nextDue : null;
    }

    // Ensure every active subject gets fair early exposure instead of waiting days behind higher-priority subjects.
    const activeSubjects = Array.from(
      new Set(
        ranked
          .filter((item) => stateByTopicId.get(item.id).remainingSlots > 0)
          .map((item) => item.subject_id)
      )
    );

    if (enforceSubjectCap && activeSubjects.length >= 2) {
      const startOffset = studyDateIndex % activeSubjects.length;
      const rotatedSubjects = [
        ...activeSubjects.slice(startOffset),
        ...activeSubjects.slice(0, startOffset),
      ];

      for (const subId of rotatedSubjects) {
        if (usedSlots >= slotsPerDay) break;
        if ((subjectDayCount.get(subId) || 0) > 0) continue;

        const candidate = ranked.find((item) => {
          if (item.subject_id !== subId) return false;
          const state = stateByTopicId.get(item.id);
          if (state.remainingSlots <= 0) return false;
          if ((topicDayCount.get(item.id) || 0) >= MAX_TOPIC_SLOTS_PER_DAY) return false;
          return canUseSubject(item.subject_id);
        });

        if (candidate) {
          scheduleStudyCandidate(candidate);
        }
      }
    }

    while (usedSlots < slotsPerDay) {
      const candidate = ranked.find((item) => {
        const state = stateByTopicId.get(item.id);
        if (state.remainingSlots <= 0) return false;
        if ((topicDayCount.get(item.id) || 0) >= MAX_TOPIC_SLOTS_PER_DAY) return false;
        return canUseSubject(item.subject_id);
      });

      if (!candidate) break;

      scheduleStudyCandidate(candidate);
    }
  }

  let revCursor = 0;
  for (const date of revisionDates) {
    let usedSlots = occupiedSlotsByDate.get(date) || 0;
    if (usedSlots >= slotsPerDay) continue;

    let attempts = 0;
    const topicDayCount = new Map(occupiedTopicsByDate.get(date) || []);

    // Reserve at least one mock slot on each final-stretch revision day when multiple slots remain.
    if (slotsPerDay - usedSlots >= 2 && ranked.length > 0) {
      const mockTopic = ranked[revCursor % ranked.length];
      tasks.push({
        exam_id: exam.id,
        topic_id: mockTopic.id,
        task_date: date,
        task_type: "mock",
        minutes: SLOT_MINUTES,
        status: "pending",
      });
      usedSlots += 1;
    }

    while (usedSlots < slotsPerDay && ranked.length > 0) {
      const dueCandidate = ranked.find((item) => {
        const state = stateByTopicId.get(item.id);
        return (
          state.nextRevisionDate &&
          state.nextRevisionDate <= date &&
          (topicDayCount.get(item.id) || 0) < MAX_TOPIC_SLOTS_PER_DAY
        );
      });

      const fallbackCandidate = ranked[revCursor % ranked.length];
      const chosen = dueCandidate || fallbackCandidate;
      revCursor += 1;
      attempts += 1;

      if ((topicDayCount.get(chosen.id) || 0) >= MAX_TOPIC_SLOTS_PER_DAY && ranked.length > 1) {
        if (attempts > ranked.length * 3) break;
        continue;
      }

      tasks.push({
        exam_id: exam.id,
        topic_id: chosen.id,
        task_date: date,
        task_type: "revision",
        minutes: SLOT_MINUTES,
        status: "pending",
      });
      topicDayCount.set(chosen.id, (topicDayCount.get(chosen.id) || 0) + 1);
      usedSlots += 1;

      const state = stateByTopicId.get(chosen.id);
      if (dueCandidate && state) {
        const nextStage = Math.min(4, state.revisionStage + 1);
        state.revisionStage = nextStage;
        const nextDue = addDays(date, getIntervalForStage(nextStage));
        state.nextRevisionDate = nextDue <= exam.exam_date ? nextDue : null;
      }
    }
  }

  const uncoveredTopics = [];
  for (const item of ranked) {
    const state = stateByTopicId.get(item.id);
    if (state.remainingMinutes > 0) {
      uncoveredTopics.push({
        topicId: item.id,
        name: item.name,
        subjectName: item.subject_name || "",
        remainingMinutes: state.remainingMinutes,
      });
    }
  }

  const warnings = [];
  if (uncoveredTopics.length > 0) {
    const totalShortfall = uncoveredTopics.reduce((acc, t) => acc + t.remainingMinutes, 0);
    warnings.push(
      `${uncoveredTopics.length} topic(s) (${totalShortfall} min) do not fit before ${exam.exam_date}. Increase daily study minutes or trim scope.`
    );
  }

  return {
    tasks,
    priorities: ranked,
    uncoveredTopics,
    warnings,
    summary: {
      totalDays: allDates.length,
      studyDays: studyDates.length,
      revisionDays: revisionDates.length,
      slotsPerDay,
      totalSlotsScheduled: tasks.length,
      studyMinutesPerSlot: STUDY_MINUTES_PER_SLOT,
      breakMinutesPerSlot: BREAK_MINUTES_PER_SLOT,
    },
  };
}
