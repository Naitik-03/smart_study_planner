import * as examModel from "../models/examModel.js";
import * as taskModel from "../models/taskModel.js";
import * as topicModel from "../models/topicModel.js";
import { addDays, getTodayInTimezone, listDateRange } from "../utils/dateUtils.js";
import { summarizeWeeklyStudy } from "./ai/geminiService.js";

export function buildWeeklyMetrics({ tasks = [], topics = [], weekStart, weekEnd }) {
  const days = listDateRange(weekStart, weekEnd).map((date) => ({
    date,
    plannedMinutes: 0,
    completedMinutes: 0,
    missedMinutes: 0,
    tasksDone: 0,
    tasksTotal: 0,
  }));

  const dayMap = new Map(days.map((d) => [d.date, d]));

  let plannedMinutes = 0;
  let completedMinutes = 0;
  let tasksDone = 0;
  let tasksMissed = 0;

  for (const task of tasks) {
    if (task.task_date < weekStart || task.task_date > weekEnd) continue;
    const bucket = dayMap.get(task.task_date);
    if (!bucket) continue;

    const mins = Number(task.minutes || 0);
    bucket.plannedMinutes += mins;
    bucket.tasksTotal += 1;
    plannedMinutes += mins;

    if (task.status === "done") {
      bucket.completedMinutes += mins;
      bucket.tasksDone += 1;
      completedMinutes += mins;
      tasksDone += 1;
    } else if (task.status === "missed") {
      bucket.missedMinutes += mins;
      tasksMissed += 1;
    }
  }

  const averageConfidence =
    topics.length > 0
      ? Number(
          (
            topics.reduce((sum, t) => sum + Number(t.confidence || 0), 0) /
            topics.length
          ).toFixed(1)
        )
      : 0;

  const completionRate =
    plannedMinutes > 0 ? Math.round((completedMinutes / plannedMinutes) * 100) : 0;

  return {
    weekStart,
    weekEnd,
    plannedMinutes,
    completedMinutes,
    completionRate,
    tasksDone,
    tasksMissed,
    averageConfidence,
    days,
  };
}

export async function generateWeeklyReportForUser(user, examIdParam) {
  const today = getTodayInTimezone(user.timezone || "UTC");
  const weekStart = addDays(today, -6);
  const weekEnd = today;

  const exams = await examModel.findExamsByUserId(user.id);
  const selectedExams = examIdParam
    ? exams.filter((e) => e.id === Number(examIdParam))
    : exams;

  const allTasks = [];
  const allTopics = [];

  for (const exam of selectedExams) {
    const [examTasks, examTopics] = await Promise.all([
      taskModel.findScheduleByExamAndRange(exam.id, user.id, weekStart, weekEnd),
      topicModel.findTopicsByExamForUser(exam.id, user.id),
    ]);
    allTasks.push(...examTasks);
    allTopics.push(...examTopics);
  }

  const metrics = buildWeeklyMetrics({
    tasks: allTasks,
    topics: allTopics,
    weekStart,
    weekEnd,
  });

  const aiInsight = await summarizeWeeklyStudy(metrics);

  return {
    ...metrics,
    aiInsight,
  };
}
