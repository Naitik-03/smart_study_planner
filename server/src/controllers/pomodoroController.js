import * as pomodoroModel from "../models/pomodoroModel.js";
import * as rewardModel from "../models/rewardModel.js";
import * as userModel from "../models/userModel.js";
import { XP_POMODORO_SESSION } from "../services/streakService.js";
import { AppError } from "../utils/appError.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";

function toMysqlDatetime(isoString) {
  return new Date(isoString).toISOString().slice(0, 19).replace("T", " ");
}

export async function recordPomodoro(req, res) {
  const { taskId, startedAt, endedAt, minutes } = req.body;
  let session;
  try {
    session = await pomodoroModel.createPomodoroSession({
      userId: req.user.id,
      taskId: taskId ?? null,
      startedAt: toMysqlDatetime(startedAt),
      endedAt: toMysqlDatetime(endedAt),
      minutes,
    });
  } catch (err) {
    if (err.isTaskNotFound) {
      throw new AppError(404, "NOT_FOUND", "Linked task not found");
    }
    throw err;
  }

  const user = await userModel.findById(req.user.id);
  const today = getTodayInTimezone(user?.timezone || "UTC");
  const rewards = await rewardModel.awardActivityReward(
    req.user.id,
    XP_POMODORO_SESSION,
    today
  );

  res.status(201).json({ session, rewards });
}

export async function listPomodoros(req, res) {
  const sessions = await pomodoroModel.findRecentPomodoroSessions(req.user.id);
  res.json({ sessions });
}
