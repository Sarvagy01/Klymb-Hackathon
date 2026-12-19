import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getAvailableSlots,
  getDepartmentById,
  listDepartments,
  listDoctorsByDepartment,
} from "../services/departmentService.js";

export const getDepartments = asyncHandler(async (_req, res) => {
  const departments = await listDepartments();
  res.status(200).json({ success: true, data: { departments } });
});

export const getDepartment = asyncHandler(async (req, res) => {
  const department = await getDepartmentById(req.params.id);
  res.status(200).json({ success: true, data: { department } });
});

export const getDepartmentDoctors = asyncHandler(async (req, res) => {
  const doctors = await listDoctorsByDepartment(req.params.id);
  res.status(200).json({ success: true, data: { doctors } });
});

export const getDepartmentSlots = asyncHandler(async (req, res) => {
  const result = await getAvailableSlots(
    req.params.id,
    req.query.date,
    req.query.doctorId || null
  );
  res.status(200).json({ success: true, data: result });
});
