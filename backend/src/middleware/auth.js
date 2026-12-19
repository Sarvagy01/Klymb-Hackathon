import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required", "UNAUTHORIZED");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication token missing", "UNAUTHORIZED");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.secret);
  } catch {
    throw new ApiError(401, "Invalid or expired session. Please log in again.", "INVALID_TOKEN");
  }

  const [users] = await pool.query(
    `SELECT id, full_name, email, phone, role, is_active
     FROM users
     WHERE id = ? LIMIT 1`,
    [decoded.sub]
  );

  if (users.length === 0 || !users[0].is_active) {
    throw new ApiError(401, "Account not found or deactivated", "ACCOUNT_INACTIVE");
  }

  const user = users[0];
  let profile = null;
  let patientId = null;
  let doctorId = null;
  let receptionistId = null;
  let departmentId = null;

  if (user.role === "patient") {
    const [rows] = await pool.query(
      `SELECT id, date_of_birth, gender, emergency_contact_name, emergency_contact_phone,
              accessibility_preference, data_consent_accepted
       FROM patients WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    if (rows.length > 0) {
      profile = rows[0];
      patientId = rows[0].id;
    }
  } else if (user.role === "doctor") {
    const [rows] = await pool.query(
      `SELECT id, department_id, specialization, room_number, availability_status, default_slot_minutes
       FROM doctors WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    if (rows.length > 0) {
      profile = rows[0];
      doctorId = rows[0].id;
      departmentId = rows[0].department_id;
    }
  } else if (user.role === "receptionist") {
    const [rows] = await pool.query(
      `SELECT id, department_id, desk_number
       FROM receptionists WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    if (rows.length > 0) {
      profile = rows[0];
      receptionistId = rows[0].id;
      departmentId = rows[0].department_id;
    }
  }

  req.user = {
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    patientId,
    doctorId,
    receptionistId,
    departmentId,
    profile,
  };

  next();
});
