import { Router } from "express";
import * as taskController from "../controllers/taskController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { updateTaskStatusSchema } from "../validators/taskValidator.js";

const router = Router();

router.use(requireAuth, verifyCsrfOrigin);

router.patch("/:id", validate(updateTaskStatusSchema), taskController.updateTaskStatus);

export default router;
