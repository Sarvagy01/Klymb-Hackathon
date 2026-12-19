import { asyncHandler } from "../utils/asyncHandler.js";
import { findNearbyHospitals, geocodeArea } from "../services/emergencyService.js";

export const getNearbyHospitals = asyncHandler(async (req, res) => {
  const result = await findNearbyHospitals(req.query);
  res.status(200).json({ success: true, data: result });
});

export const geocodeLocation = asyncHandler(async (req, res) => {
  const result = await geocodeArea(req.query.q);
  res.status(200).json({ success: true, data: result });
});
