import { Router } from "express";
import * as reportController from "../controllers/reportController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/weekly", reportController.getWeeklyReport);

export default router;
