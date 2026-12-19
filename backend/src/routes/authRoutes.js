import { Router } from "express";
import {
  changePassword,
  getMe,
  login,
  register,
  updateProfile,
} from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";
import { validate } from "../middleware/validate.js";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../validators/authValidators.js";

const router = Router();

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.get("/me", authenticate, getMe);
router.put("/profile", authenticate, validate(updateProfileSchema), updateProfile);
router.put(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  changePassword
);

export default router;
