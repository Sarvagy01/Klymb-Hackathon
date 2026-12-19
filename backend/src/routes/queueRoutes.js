import { Router } from "express";
import {
  callToken,
  cancelToken,
  changePriority,
  checkInToken,
  completeConsultation,
  getDepartmentQueue,
  getMyActiveTokens,
  getMyTokenHistory,
  listTokenEvents,
  markNoShow,
  registerWalkIn,
  requeueToken,
  startConsultation,
} from "../controllers/queueController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  deptIdParamSchema,
  reasonOptionalSchema,
  tokenIdParamSchema,
  updatePrioritySchema,
  walkInSchema,
} from "../validators/queueValidators.js";

const router = Router();

router.use(authenticate);

// Walk-in registration & automatic token creation
router.post(
  "/walk-in",
  authorize("patient", "receptionist", "admin"),
  validate(walkInSchema),
  registerWalkIn
);

// Patient active tokens & history
router.get("/my-active", authorize("patient"), getMyActiveTokens);
router.get("/history", authorize("patient"), getMyTokenHistory);

// Staff live department queue board
router.get(
  "/department/:departmentId",
  authorize("receptionist", "doctor", "admin"),
  validate(deptIdParamSchema, "params"),
  getDepartmentQueue
);

// Queue status transitions
router.patch(
  "/tokens/:tokenId/check-in",
  authorize("receptionist", "admin"),
  validate(tokenIdParamSchema, "params"),
  checkInToken
);
router.patch(
  "/tokens/:tokenId/call",
  authorize("receptionist", "doctor", "admin"),
  validate(tokenIdParamSchema, "params"),
  callToken
);
router.patch(
  "/tokens/:tokenId/start",
  authorize("doctor", "admin"),
  validate(tokenIdParamSchema, "params"),
  startConsultation
);
router.patch(
  "/tokens/:tokenId/complete",
  authorize("doctor", "receptionist", "admin"),
  validate(tokenIdParamSchema, "params"),
  completeConsultation
);
router.patch(
  "/tokens/:tokenId/cancel",
  authorize("patient", "receptionist", "admin"),
  validate(tokenIdParamSchema, "params"),
  validate(reasonOptionalSchema),
  cancelToken
);
router.patch(
  "/tokens/:tokenId/no-show",
  authorize("receptionist", "doctor", "admin"),
  validate(tokenIdParamSchema, "params"),
  validate(reasonOptionalSchema),
  markNoShow
);
router.patch(
  "/tokens/:tokenId/requeue",
  authorize("receptionist", "admin"),
  validate(tokenIdParamSchema, "params"),
  validate(reasonOptionalSchema),
  requeueToken
);

// Staff-verified priority override (patients strictly forbidden!)
router.patch(
  "/tokens/:tokenId/priority",
  authorize("receptionist", "doctor", "admin"),
  validate(tokenIdParamSchema, "params"),
  validate(updatePrioritySchema),
  changePriority
);

// Token event timeline
router.get(
  "/tokens/:tokenId/events",
  validate(tokenIdParamSchema, "params"),
  listTokenEvents
);

export default router;
