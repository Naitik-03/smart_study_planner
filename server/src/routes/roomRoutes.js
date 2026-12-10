import { Router } from "express";
import * as roomController from "../controllers/roomController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { createRoomSchema, joinRoomSchema } from "../validators/roomValidator.js";

const router = Router();

router.use(requireAuth, verifyCsrfOrigin);

router.get("/", roomController.listRooms);
router.post("/", validate(createRoomSchema), roomController.createRoom);
router.post("/join", validate(joinRoomSchema), roomController.joinRoom);
router.get("/:id", roomController.getRoom);

export default router;
