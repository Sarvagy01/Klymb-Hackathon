import { Router } from "express";
import {
  myAppointments,
  myQueue,
  setAvailability,
} from "../controllers/doctorController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { validate } from "../middleware/validate.js";
import { availabilitySchema } from "../validators/staffValidators.js";

const router = Router();

router.use(authenticate, authorize("doctor"));

router.get("/me/appointments", myAppointments);
router.get("/me/queue", myQueue);
router.patch("/me/availability", validate(availabilitySchema), setAvailability);

export default router;
