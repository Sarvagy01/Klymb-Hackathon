import { Router } from "express";
import rateLimit from "express-rate-limit";
import {
  geocodeLocation,
  getNearbyHospitals,
} from "../controllers/emergencyController.js";
import { validate } from "../middleware/validate.js";
import {
  geocodeQuerySchema,
  nearbyHospitalsQuerySchema,
} from "../validators/emergencyValidators.js";

const router = Router();

// Public emergency safety endpoint with reasonable rate limit to protect external APIs
const emergencyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many location lookups. Please wait a moment or dial 112 in an emergency.",
    },
  },
});

router.get(
  "/nearby-hospitals",
  emergencyLimiter,
  validate(nearbyHospitalsQuerySchema, "query"),
  getNearbyHospitals
);

router.get(
  "/geocode",
  emergencyLimiter,
  validate(geocodeQuerySchema, "query"),
  geocodeLocation
);

export default router;
