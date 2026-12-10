import { Router } from "express";
import * as rewardController from "../controllers/rewardController.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", rewardController.getRewards);

export default router;
