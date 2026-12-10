import * as examModel from "../models/examModel.js";
import * as subjectModel from "../models/subjectModel.js";
import * as topicModel from "../models/topicModel.js";
import * as userModel from "../models/userModel.js";
import { AppError } from "../utils/appError.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";
import { parsePositiveId } from "../utils/params.js";

export async function listExams(req, res) {
  const exams = await examModel.findExamsByUserId(req.user.id);
  res.json({ exams });
}

export async function createExam(req, res) {
  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");
  if (req.body.examDate < today) {
    throw new AppError(400, "PAST_EXAM_DATE", "Exam date cannot be in the past");
  }

  const exam = await examModel.createExamWithSubjects({
    userId: req.user.id,
    ...req.body,
  });
  res.status(201).json({ exam });
}

export async function getExam(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const exam = await examModel.findExamByIdForUser(examId, req.user.id);
  if (!exam) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  const [subjects, topics] = await Promise.all([
    subjectModel.findSubjectsByExamId(examId),
    topicModel.findTopicsByExamForUser(examId, req.user.id),
  ]);

  res.json({ exam: { ...exam, subjects, topics } });
}

export async function deleteExam(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const deleted = await examModel.deleteExamForUser(examId, req.user.id);
  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }
  res.json({ ok: true });
}

export async function addSubject(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const subject = await subjectModel.createSubjectForExam(
    examId,
    req.user.id,
    req.body
  );
  if (!subject) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }
  res.status(201).json({ subject });
}
