import { asyncHandler } from "../utils/asyncHandler.js";
import {
  registerWalkInPatientAndToken,
  searchPatients,
} from "../services/receptionService.js";

export const findPatients = asyncHandler(async (req, res) => {
  const patients = await searchPatients(req.query.search || "");
  res.status(200).json({ success: true, data: { patients } });
});

export const createWalkInPatient = asyncHandler(async (req, res) => {
  const result = await registerWalkInPatientAndToken(req.user, req.body, req.ip);

  const emitters = req.app.get("socketEmitters");
  if (emitters) {
    emitters.emitDepartmentQueueUpdated(result.departmentId);
  }

  res.status(201).json({
    success: true,
    message: `Walk-in token ${result.tokenCode} issued for ${result.patientName}.`,
    data: { token: result },
  });
});
