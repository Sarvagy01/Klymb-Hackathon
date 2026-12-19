import { Router } from "express";
import {
  getDepartment,
  getDepartmentDoctors,
  getDepartments,
  getDepartmentSlots,
} from "../controllers/departmentController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  departmentIdParamSchema,
  slotsQuerySchema,
} from "../validators/appointmentValidators.js";

const router = Router();

router.use(authenticate);

router.get("/", getDepartments);
router.get("/:id", validate(departmentIdParamSchema, "params"), getDepartment);
router.get(
  "/:id/doctors",
  validate(departmentIdParamSchema, "params"),
  getDepartmentDoctors
);
router.get(
  "/:id/slots",
  validate(departmentIdParamSchema, "params"),
  validate(slotsQuerySchema, "query"),
  getDepartmentSlots
);

export default router;
