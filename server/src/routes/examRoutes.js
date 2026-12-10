import { Router } from "express";
import * as examController from "../controllers/examController.js";
import * as reportController from "../controllers/reportController.js";
import * as taskController from "../controllers/taskController.js";
import * as topicController from "../controllers/topicController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { aiLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { createExamSchema, subjectInputSchema } from "../validators/examValidator.js";
import { scheduleRangeQuerySchema } from "../validators/scheduleValidator.js";
import { createTopicsSchema, suggestTopicsSchema } from "../validators/topicValidator.js";

const router = Router();

router.use(requireAuth, verifyCsrfOrigin);

router.get("/", examController.listExams);
router.post("/", validate(createExamSchema), examController.createExam);
router.get("/:id", examController.getExam);
router.delete("/:id", examController.deleteExam);
router.post("/:id/subjects", validate(subjectInputSchema), examController.addSubject);
router.post(
  "/:id/topics/suggest",
  aiLimiter,
  validate(suggestTopicsSchema),
  topicController.suggestTopics
);
router.post("/:id/topics", validate(createTopicsSchema), topicController.createTopics);
router.post("/:id/plan", taskController.generatePlan);
router.post("/:id/reschedule", taskController.rescheduleExam);
router.get(
  "/:id/schedule",
  validate(scheduleRangeQuerySchema, "query"),
  taskController.getSchedule
);
router.get("/:id/readiness", reportController.getExamReadiness);

export default router;
