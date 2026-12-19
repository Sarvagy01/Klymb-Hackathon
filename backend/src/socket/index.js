import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { pool } from "../config/db.js";
import { createSocketEmitters } from "./emitters.js";

export function initSocketServer(io) {
  // Authenticate every socket connection via JWT before allowing room access
  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || "").replace(/^Bearer\s+/i, "");

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, env.jwt.secret);
      const [users] = await pool.query(
        "SELECT id, role, is_active FROM users WHERE id = ? LIMIT 1",
        [decoded.sub]
      );

      if (users.length === 0 || !users[0].is_active) {
        return next(new Error("Account not found or inactive"));
      }

      const user = users[0];
      socket.user = { id: user.id, role: user.role };
      return next();
    } catch {
      return next(new Error("Invalid or expired authentication token"));
    }
  });

  io.on("connection", async (socket) => {
    const { id: userId, role } = socket.user;

    // Personal room for notifications & own token events
    socket.join(`user:${userId}`);

    if (role === "admin") {
      socket.join("role:admin");
    }

    try {
      if (role === "doctor") {
        const [rows] = await pool.query(
          "SELECT department_id FROM doctors WHERE user_id = ? LIMIT 1",
          [userId]
        );
        if (rows[0]?.department_id) {
          socket.join(`dept:${rows[0].department_id}`);
        }
      } else if (role === "receptionist") {
        const [rows] = await pool.query(
          "SELECT department_id FROM receptionists WHERE user_id = ? LIMIT 1",
          [userId]
        );
        if (rows[0]?.department_id) {
          socket.join(`dept:${rows[0].department_id}`);
        }
      } else if (role === "patient") {
        // Patients join only departments where they currently hold an active token
        const [rows] = await pool.query(
          `SELECT DISTINCT qt.department_id
           FROM queue_tokens qt
           JOIN patients p ON p.id = qt.patient_id
           WHERE p.user_id = ?
             AND qt.status IN ('booked', 'waiting', 'called', 'in_consultation')`,
          [userId]
        );
        for (const row of rows) {
          socket.join(`dept:${row.department_id}`);
        }
      }
    } catch (error) {
      console.error("[Socket room join warning]", error.message);
    }

    // Receptionists & admins can switch active department queue room safely
    socket.on("dept:subscribe", (departmentId) => {
      const idNum = Number(departmentId);
      if (!Number.isInteger(idNum) || idNum <= 0) return;
      if (["receptionist", "admin"].includes(role)) {
        socket.join(`dept:${idNum}`);
      }
    });

    socket.on("dept:unsubscribe", (departmentId) => {
      const idNum = Number(departmentId);
      if (!Number.isInteger(idNum) || idNum <= 0) return;
      socket.leave(`dept:${idNum}`);
    });
  });

  return createSocketEmitters(io);
}
