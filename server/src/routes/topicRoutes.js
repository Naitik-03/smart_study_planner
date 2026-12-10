import { Router } from "express";
import * as topicController from "../controllers/topicController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { confidenceRatingSchema } from "../validators/taskValidator.js";
import { updateTopicSchema } from "../validators/topicValidator.js";

const router = Router();

router.use(requireAuth, verifyCsrfOrigin);

router.patch("/:id", validate(updateTopicSchema), topicController.updateTopic);
router.patch(
  "/:id/confidence",
  validate(confidenceRatingSchema),
  topicController.updateConfidence
);
router.get("/:id/videos", topicController.getTopicVideos);
router.delete("/:id", topicController.deleteTopic);

export default router;
