import * as examModel from "../models/examModel.js";
import * as taskModel from "../models/taskModel.js";
import * as topicModel from "../models/topicModel.js";
import * as userModel from "../models/userModel.js";
import { calculateReadiness } from "../services/readinessService.js";
import { generateWeeklyReportForUser } from "../services/reportService.js";
import { AppError } from "../utils/appError.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";
import { parsePositiveId } from "../utils/params.js";

export async function getExamReadiness(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const exam = await examModel.findExamByIdForUser(examId, req.user.id);
  if (!exam) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  const [topics, tasks, user] = await Promise.all([
    topicModel.findTopicsByExamForUser(examId, req.user.id),
    taskModel.findScheduleByExamAndRange(examId, req.user.id),
    userModel.findById(req.user.id),
  ]);

  const today = getTodayInTimezone(user?.timezone || "UTC");
  const readiness = calculateReadiness({ topics, tasks, today });
  res.json({ readiness });
}

export async function getWeeklyReport(req, res) {
  const user = await userModel.findById(req.user.id);
  if (!user) {
    throw new AppError(401, "UNAUTHORIZED", "Account not found");
  }

  const examId = req.query.examId ? parsePositiveId(req.query.examId, "exam ID") : undefined;
  const report = await generateWeeklyReportForUser(user, examId);
  res.json({ report });
}
