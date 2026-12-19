import { asyncHandler } from "../utils/asyncHandler.js";
import {
  listUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService.js";

export const getNotifications = asyncHandler(async (req, res) => {
  const data = await listUserNotifications(req.user.id, {
    limit: req.query.limit,
  });
  res.status(200).json({ success: true, data });
});

export const markOneRead = asyncHandler(async (req, res) => {
  const result = await markNotificationRead(req.user.id, Number(req.params.id));
  res.status(200).json({ success: true, data: result });
});

export const markAllRead = asyncHandler(async (req, res) => {
  const result = await markAllNotificationsRead(req.user.id);
  res.status(200).json({
    success: true,
    message: "All notifications marked as read.",
    data: result,
  });
});
