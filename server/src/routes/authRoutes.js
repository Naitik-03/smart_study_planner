import { Router } from "express";
import * as authController from "../controllers/authController.js";
import { requireAuth, verifyCsrfOrigin } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { loginSchema, registerSchema } from "../validators/authValidator.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), authController.register);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.post("/logout", verifyCsrfOrigin, authController.logout);
router.get("/me", requireAuth, authController.me);

export default router;
