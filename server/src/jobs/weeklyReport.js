import cron from "node-cron";
import * as userModel from "../models/userModel.js";

// Placeholder scheduled hook for weekly summary pre-warming/logging; reports compute live per request.
export function startWeeklyReportJob() {
  return cron.schedule("0 18 * * 0", async () => {
    try {
      await userModel.findById(0);
    } catch {
      // Keep cron non-fatal if DB is momentarily unavailable.
    }
  });
}
