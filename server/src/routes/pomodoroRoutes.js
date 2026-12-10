import { Router } from "express";
import * as pomodoroController from "../controllers/pomodoroController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createPomodoroSchema } from "../validators/pomodoroValidator.js";

const router = Router();

router.use(requireAuth, verifyCsrfOrigin);

router.get("/", pomodoroController.listPomodoros);
router.post("/", validate(createPomodoroSchema), pomodoroController.recordPomodoro);

export default router;
