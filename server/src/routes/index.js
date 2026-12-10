import { Router } from "express";
import authRoutes from "./authRoutes.js";
import examRoutes from "./examRoutes.js";
import pomodoroRoutes from "./pomodoroRoutes.js";
import reportRoutes from "./reportRoutes.js";
import rewardRoutes from "./rewardRoutes.js";
import roomRoutes from "./roomRoutes.js";
import taskRoutes from "./taskRoutes.js";
import topicRoutes from "./topicRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

router.use("/auth", authRoutes);
router.use("/exams", examRoutes);
router.use("/topics", topicRoutes);
router.use("/tasks", taskRoutes);
router.use("/reports", reportRoutes);
router.use("/pomodoro", pomodoroRoutes);
router.use("/rewards", rewardRoutes);
router.use("/rooms", roomRoutes);

export default router;
