import { generateStudySchedule } from "./scheduler.js";

// Pure reschedule planner used by both unit tests and transactional DB persistence.
export function planReschedule({ exam, subjects = [], topics = [], existingTasks = [], today }) {
  const pastPendingTasks = existingTasks.filter(
    (task) => task.status === "pending" && task.task_date < today
  );

  const missedIncrements = new Map();
  for (const task of pastPendingTasks) {
    missedIncrements.set(task.topic_id, (missedIncrements.get(task.topic_id) || 0) + 1);
  }

  const updatedTopics = topics.map((topic) => {
    const inc = missedIncrements.get(topic.id) || 0;
    return inc > 0
      ? { ...topic, missed_count: Number(topic.missed_count || 0) + inc }
      : topic;
  });

  const occupiedTasks = existingTasks.filter(
    (task) => task.task_date >= today && (task.status === "done" || task.status === "missed")
  );

  const schedule = generateStudySchedule({
    exam,
    subjects,
    topics: updatedTopics,
    occupiedTasks,
    today,
  });

  return {
    missedTaskIds: pastPendingTasks.map((t) => t.id),
    missedIncrements,
    updatedTopics,
    ...schedule,
  };
}
