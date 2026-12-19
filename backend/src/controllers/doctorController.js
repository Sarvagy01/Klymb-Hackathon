import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getDoctorAppointments,
  getDoctorQueue,
  updateDoctorAvailability,
} from "../services/doctorService.js";

export const myAppointments = asyncHandler(async (req, res) => {
  const appointments = await getDoctorAppointments(
    req.user.doctorId,
    req.query.date || null
  );
  res.status(200).json({ success: true, data: { appointments } });
});

export const myQueue = asyncHandler(async (req, res) => {
  const board = await getDoctorQueue(req.user);
  res.status(200).json({ success: true, data: board });
});

export const setAvailability = asyncHandler(async (req, res) => {
  const result = await updateDoctorAvailability(
    req.user,
    req.body.availabilityStatus,
    req.ip
  );

  const emitters = req.app.get("socketEmitters");
  if (emitters) {
    emitters.emitDoctorAvailability(result);
    emitters.emitDepartmentQueueUpdated(result.departmentId);
  }

  res.status(200).json({
    success: true,
    message: `Availability updated to ${result.availabilityStatus.replace("_", " ")}.`,
    data: result,
  });
});
