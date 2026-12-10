import * as examModel from "../models/examModel.js";
import * as subjectModel from "../models/subjectModel.js";
import * as taskModel from "../models/taskModel.js";
import * as topicModel from "../models/topicModel.js";
import * as userModel from "../models/userModel.js";
import { suggestTopicsForExam } from "../services/ai/geminiService.js";
import { getVideosForTopic } from "../services/youtubeService.js";
import { AppError } from "../utils/appError.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";
import { parsePositiveId } from "../utils/params.js";

export async function createTopics(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  try {
    const topics = await topicModel.createTopicsForExam(
      examId,
      req.user.id,
      req.body.topics
    );
    if (!topics) {
      throw new AppError(404, "NOT_FOUND", "Exam not found");
    }
    res.status(201).json({ topics });
  } catch (err) {
    if (err.isInvalidSubject) {
      throw new AppError(400, "INVALID_SUBJECT", "Subject does not belong to this exam");
    }
    throw err;
  }
}

export async function updateTopic(req, res) {
  const topicId = parsePositiveId(req.params.id, "topic ID");
  const topic = await topicModel.updateTopicForUser(topicId, req.user.id, req.body);
  if (!topic) {
    throw new AppError(404, "NOT_FOUND", "Topic not found");
  }
  res.json({ topic });
}

export async function deleteTopic(req, res) {
  const topicId = parsePositiveId(req.params.id, "topic ID");
  const deleted = await topicModel.deleteTopicForUser(topicId, req.user.id);
  if (!deleted) {
    throw new AppError(404, "NOT_FOUND", "Topic not found");
  }
  res.json({ ok: true });
}

export async function updateConfidence(req, res) {
  const topicId = parsePositiveId(req.params.id, "topic ID");
  const updated = await topicModel.recordConfidenceForUser(
    topicId,
    req.user.id,
    req.body.rating
  );
  if (!updated) {
    throw new AppError(404, "NOT_FOUND", "Topic not found");
  }

  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");
  const schedule = await taskModel.rescheduleExamInTransaction(
    updated.examId,
    req.user.id,
    today
  );

  res.json({
    topic: updated.topic,
    schedule,
  });
}

export async function suggestTopics(req, res) {
  const examId = parsePositiveId(req.params.id, "exam ID");
  const exam = await examModel.findExamByIdForUser(examId, req.user.id);
  if (!exam) {
    throw new AppError(404, "NOT_FOUND", "Exam not found");
  }

  let subjects = await subjectModel.findSubjectsByExamId(examId);
  if (subjects.length === 0) {
    throw new AppError(400, "NO_SUBJECTS", "Add at least one subject first");
  }

  const targetSubjectId = req.body?.subjectId;
  if (targetSubjectId) {
    subjects = subjects.filter((s) => s.id === targetSubjectId);
    if (subjects.length === 0) {
      throw new AppError(404, "NOT_FOUND", "Subject not found for this exam");
    }
  }

  const result = await suggestTopicsForExam({ exam, subjects });
  res.json(result);
}

export async function getTopicVideos(req, res) {
  const topicId = parsePositiveId(req.params.id, "topic ID");
  const topic = await topicModel.findTopicByIdForUser(topicId, req.user.id);
  if (!topic) {
    throw new AppError(404, "NOT_FOUND", "Topic not found");
  }

  const result = await getVideosForTopic({
    topicName: topic.name,
    subjectName: topic.subject_name,
  });
  res.json(result);
}
