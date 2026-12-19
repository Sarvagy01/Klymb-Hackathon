import { asyncHandler } from "../utils/asyncHandler.js";
import {
  createWalkInToken,
  getDepartmentQueueBoard,
  getPatientActiveTokens,
  getPatientTokenHistory,
  getTokenEvents,
  transitionTokenStatus,
  updateTokenPriority,
} from "../services/queueService.js";

function emitQueueEventsIfReady(req, result) {
  const emitters = req.app.get("socketEmitters");
  if (!emitters) return;
  if (result.departmentId) {
    emitters.emitDepartmentQueueUpdated(result.departmentId);
  }
  if (result.patientUserId) {
    emitters.emitTokenUpdated(result.patientUserId, result);
  }
  if (result.notification && result.patientUserId) {
    emitters.emitNotification(result.patientUserId, result.notification);
  }
}

export const registerWalkIn = asyncHandler(async (req, res) => {
  const result = await createWalkInToken(req.user, req.body, req.ip);
  emitQueueEventsIfReady(req, {
    departmentId: result.departmentId,
    patientUserId: req.user.role === "patient" ? req.user.id : null,
    ...result,
  });
  res.status(201).json({
    success: true,
    message: `Token ${result.tokenCode} generated successfully.`,
    data: { token: result },
  });
});

export const getMyActiveTokens = asyncHandler(async (req, res) => {
  const tokens = await getPatientActiveTokens(req.user.patientId);
  res.status(200).json({ success: true, data: { tokens } });
});

export const getMyTokenHistory = asyncHandler(async (req, res) => {
  const tokens = await getPatientTokenHistory(req.user.patientId);
  res.status(200).json({ success: true, data: { tokens } });
});

export const getDepartmentQueue = asyncHandler(async (req, res) => {
  const board = await getDepartmentQueueBoard(
    req.params.departmentId,
    req.query.date || null
  );
  res.status(200).json({ success: true, data: board });
});

const buildTransitionHandler = (targetStatus, eventType, message) =>
  asyncHandler(async (req, res) => {
    const result = await transitionTokenStatus({
      user: req.user,
      tokenId: req.params.tokenId,
      targetStatus,
      eventType,
      reason: req.body?.reason || "",
      ipAddress: req.ip,
    });
    emitQueueEventsIfReady(req, result);
    res.status(200).json({ success: true, message, data: result });
  });

export const checkInToken = buildTransitionHandler(
  "waiting",
  "checked_in",
  "Patient checked in to live queue."
);
export const callToken = buildTransitionHandler(
  "called",
  "called",
  "Patient token called."
);
export const startConsultation = buildTransitionHandler(
  "in_consultation",
  "started",
  "Consultation started."
);
export const completeConsultation = buildTransitionHandler(
  "completed",
  "completed",
  "Consultation marked completed."
);
export const cancelToken = buildTransitionHandler(
  "cancelled",
  "cancelled",
  "Token cancelled."
);
export const markNoShow = buildTransitionHandler(
  "no_show",
  "no_show",
  "Token marked as no-show."
);
export const requeueToken = buildTransitionHandler(
  "waiting",
  "requeued",
  "Token re-queued into waiting list."
);

export const changePriority = asyncHandler(async (req, res) => {
  const result = await updateTokenPriority({
    user: req.user,
    tokenId: req.params.tokenId,
    priorityLevel: req.body.priorityLevel,
    reason: req.body.reason,
    ipAddress: req.ip,
  });
  emitQueueEventsIfReady(req, result);
  res.status(200).json({
    success: true,
    message: "Token priority updated and logged.",
    data: result,
  });
});

export const listTokenEvents = asyncHandler(async (req, res) => {
  const events = await getTokenEvents(req.user, req.params.tokenId);
  res.status(200).json({ success: true, data: { events } });
});
