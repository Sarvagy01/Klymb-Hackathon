import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";

export async function listUserNotifications(userId, { limit = 50 } = {}) {
  const safeLimit = Math.min(100, Math.max(1, Number(limit) || 50));

  const [notifications] = await pool.query(
    `SELECT id, user_id, token_id, title, message, type, is_read, created_at
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [userId, safeLimit]
  );

  const [countRows] = await pool.query(
    "SELECT COUNT(*) AS unread_count FROM notifications WHERE user_id = ? AND is_read = 0",
    [userId]
  );

  return {
    notifications,
    unreadCount: Number(countRows[0]?.unread_count || 0),
  };
}

export async function markNotificationRead(userId, notificationId) {
  const [result] = await pool.query(
    "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
    [notificationId, userId]
  );

  if (result.affectedRows === 0) {
    throw new ApiError(404, "Notification not found.", "NOTIFICATION_NOT_FOUND");
  }

  return { id: notificationId, isRead: true };
}

export async function markAllNotificationsRead(userId) {
  const [result] = await pool.query(
    "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0",
    [userId]
  );

  return { updatedCount: result.affectedRows };
}
