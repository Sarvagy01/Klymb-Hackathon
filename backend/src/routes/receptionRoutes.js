import { Router } from "express";
import {
  createWalkInPatient,
  findPatients,
} from "../controllers/receptionController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { receptionWalkInPatientSchema } from "../validators/staffValidators.js";

const router = Router();

router.use(authenticate, authorize("receptionist", "admin"));

router.get("/patients", findPatients);
router.post(
  "/walk-in-patient",
  validate(receptionWalkInPatientSchema),
  createWalkInPatient
);

export default router;
