import cron from "node-cron";
import * as taskModel from "../models/taskModel.js";
import { getTodayInTimezone } from "../utils/dateUtils.js";

export async function runRescheduleForAllUsers(now = new Date()) {
  const candidates = await taskModel.findExamsWithPendingTasks();
  let adjustedExams = 0;

  for (const row of candidates) {
    const today = getTodayInTimezone(row.timezone || "UTC", now);
    const result = await taskModel.rescheduleExamInTransaction(
      row.exam_id,
      row.user_id,
      today
    );
    if (result && result.missedCountUpdated > 0) {
      adjustedExams += 1;
    }
  }
  return adjustedExams;
}

export function startNightlyRescheduleJob() {
  // Run hourly at minute 5 so every student timezone rolls over shortly after midnight.
  return cron.schedule("5 * * * *", () => {
    runRescheduleForAllUsers().catch((err) => {
      console.error("Nightly reschedule job failed:", err.message);
    });
  });
}
