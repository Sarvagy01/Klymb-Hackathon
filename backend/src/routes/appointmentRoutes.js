import { Router } from "express";
import {
  bookAppointment,
  cancel,
  getAppointment,
  getAppointments,
  getMyAppointments,
} from "../controllers/appointmentController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import {
  appointmentIdParamSchema,
  cancelAppointmentSchema,
  createAppointmentSchema,
} from "../validators/appointmentValidators.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize("patient", "receptionist", "admin"),
  validate(createAppointmentSchema),
  bookAppointment
);
router.get("/my", authorize("patient"), getMyAppointments);
router.get("/", authorize("receptionist", "admin"), getAppointments);
router.get(
  "/:id",
  validate(appointmentIdParamSchema, "params"),
  getAppointment
);
router.patch(
  "/:id/cancel",
  validate(appointmentIdParamSchema, "params"),
  validate(cancelAppointmentSchema),
  cancel
);

export default router;
