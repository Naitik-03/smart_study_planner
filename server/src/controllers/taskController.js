import * as examModel from "../models/examModel.js";
import * as rewardModel from "../models/rewardModel.js";
import * as subjectModel from "../models/subjectModel.js";
import * as taskModel from "../models/taskModel.js";
import * as topicModel from "../models/topicModel.js";
import * as userModel from "../models/userModel.js";
import { rankTopics } from "../services/scheduling/priority.js";
import { generateStudySchedule } from "../services/scheduling/scheduler.js";
import { XP_COMPLETED_TASK } from "../services/streakService.js";
import { AppError } from "../utils/appError.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";
import { parsePositiveId } from "../utils/params.js";

export async function generatePlan(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const exam = await examModel.findExamByIdForUser(examId, req.user.id);
  if (!exam) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");

  const [subjects, topics, occupiedTasks] = await Promise.all([
    subjectModel.findSubjectsByExamId(examId),
    topicModel.findTopicsByExamForUser(examId, req.user.id),
    taskModel.findOccupiedTasksFromToday(examId, req.user.id, today),
  ]);

  if (topics.length === 0) {
    throw new AppError(400, "NO_TOPICS", "Add at least one topic before generating a plan");
  }

  const plan = generateStudySchedule({
    exam,
    subjects,
    topics,
    occupiedTasks,
    today,
  });
  const savedTasks = await taskModel.replacePendingPlanForExam(
    examId,
    req.user.id,
    plan.tasks
  );

  res.status(201).json({
    tasks: savedTasks,
    priorities: plan.priorities,
    uncoveredTopics: plan.uncoveredTopics,
    warnings: plan.warnings,
    summary: plan.summary,
  });
}

export async function getSchedule(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const exam = await examModel.findExamByIdForUser(examId, req.user.id);
  if (!exam) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");
  const { from, to } = req.validatedQuery || {};

  let tasks = await taskModel.findScheduleByExamAndRange(
    examId,
    req.user.id,
    undefined,
    undefined
  );

  let autoAdjustedCount = 0;
  let warnings = [];
  let uncoveredTopics = [];

  const hasOverduePending = tasks.some(
    (t) => t.status === "pending" && t.task_date < today
  );

  if (hasOverduePending) {
    const adjusted = await taskModel.rescheduleExamInTransaction(
      examId,
      req.user.id,
      today
    );
    if (adjusted) {
      autoAdjustedCount = adjusted.missedCountUpdated;
      warnings = adjusted.warnings;
      uncoveredTopics = adjusted.uncoveredTopics;
      tasks = adjusted.tasks;
    }
  }

  if (from || to) {
    tasks = tasks.filter((t) => {
      if (from && t.task_date < from) return false;
      if (to && t.task_date > to) return false;
      return true;
    });
  }

  const topics = await topicModel.findTopicsByExamForUser(examId, req.user.id);
  const priorities = rankTopics(topics, today);

  res.json({
    exam,
    tasks,
    priorities,
    autoAdjustedCount,
    warnings,
    uncoveredTopics,
  });
}

export async function updateTaskStatus(req, res) {
  const taskId = parsePositiveId(req.params.id, "task ID");
  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");

  const result = await taskModel.updateTaskStatusForUser(
    taskId,
    req.user.id,
    req.body.status,
    today
  );
  if (!result) {
    throw new AppError(404, "NOT_FOUND", "Task not found");
  }

  let rewards = null;
  if (result.status === "done" && result.transitioned) {
    rewards = await rewardModel.awardActivityReward(
      req.user.id,
      XP_COMPLETED_TASK,
      today
    );
  }

  let rescheduled = null;
  if (result.status === "missed" && result.transitioned) {
    rescheduled = await taskModel.rescheduleExamInTransaction(
      result.examId,
      req.user.id,
      today
    );
  } else {
    const [tasks, topics] = await Promise.all([
      taskModel.findScheduleByExamAndRange(result.examId, req.user.id),
      topicModel.findTopicsByExamForUser(result.examId, req.user.id),
    ]);
    rescheduled = {
      missedCountUpdated: 0,
      tasks,
      priorities: rankTopics(topics, today),
      warnings: [],
      uncoveredTopics: [],
    };
  }

  res.json({
    task: result,
    rewards,
    ...rescheduled,
  });
}

export async function rescheduleExam(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");

  const result = await taskModel.rescheduleExamInTransaction(
    examId,
    req.user.id,
    today
  );
  if (!result) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  res.json(result);
}
