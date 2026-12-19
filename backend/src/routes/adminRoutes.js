import { Router } from "express";
import {
  analytics,
  crowdHeatmap,
  noShowAnalysis,
  overview,
  rushPrediction,
  staffSuggestions,
} from "../controllers/adminController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";

const router = Router();

router.use(authenticate);

// Crowd heatmap is shared between Admin and Receptionist
router.get("/crowd-heatmap", authorize("admin", "receptionist"), crowdHeatmap);

// Admin-only analytics & rush intelligence
router.get("/overview", authorize("admin"), overview);
router.get("/rush-prediction", authorize("admin"), rushPrediction);
router.get("/staff-suggestions", authorize("admin"), staffSuggestions);
router.get("/no-show-analysis", authorize("admin"), noShowAnalysis);
router.get("/analytics", authorize("admin"), analytics);

export default router;
