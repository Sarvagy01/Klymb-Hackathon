import { asyncHandler } from "../utils/asyncHandler.js";
import {
  getAdminOverview,
  getAnalyticsBundle,
  getCrowdHeatmap,
  getNoShowAnalysis,
  getRushPrediction,
  getStaffSuggestions,
} from "../services/rushAnalyticsService.js";

export const overview = asyncHandler(async (_req, res) => {
  const data = await getAdminOverview();
  res.status(200).json({ success: true, data });
});

export const crowdHeatmap = asyncHandler(async (_req, res) => {
  const data = await getCrowdHeatmap();
  res.status(200).json({ success: true, data });
});

export const rushPrediction = asyncHandler(async (_req, res) => {
  const data = await getRushPrediction();
  res.status(200).json({ success: true, data });
});

export const staffSuggestions = asyncHandler(async (_req, res) => {
  const data = await getStaffSuggestions();
  res.status(200).json({ success: true, data });
});

export const noShowAnalysis = asyncHandler(async (_req, res) => {
  const data = await getNoShowAnalysis();
  res.status(200).json({ success: true, data });
});

export const analytics = asyncHandler(async (_req, res) => {
  const data = await getAnalyticsBundle();
  res.status(200).json({ success: true, data });
});
