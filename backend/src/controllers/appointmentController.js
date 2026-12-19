import { asyncHandler } from "../utils/asyncHandler.js";
import {
  cancelAppointment,
  createAppointment,
  getAppointmentById,
  listAllAppointments,
  listMyAppointments,
} from "../services/appointmentService.js";

export const bookAppointment = asyncHandler(async (req, res) => {
  const appointment = await createAppointment(req.user, req.body, req.ip);
  res.status(201).json({
    success: true,
    message: "Appointment booked successfully.",
    data: { appointment },
  });
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await listMyAppointments(req.user.patientId);
  res.status(200).json({ success: true, data: { appointments } });
});

export const getAppointments = asyncHandler(async (req, res) => {
  const appointments = await listAllAppointments({
    date: req.query.date,
    departmentId: req.query.departmentId,
    status: req.query.status,
  });
  res.status(200).json({ success: true, data: { appointments } });
});

export const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await getAppointmentById(req.user, req.params.id);
  res.status(200).json({ success: true, data: { appointment } });
});

export const cancel = asyncHandler(async (req, res) => {
  const result = await cancelAppointment(
    req.user,
    req.params.id,
    req.body.reason,
    req.ip
  );
  res.status(200).json({
    success: true,
    message: "Appointment cancelled successfully.",
    data: result,
  });
});
