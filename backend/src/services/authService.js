import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

function formatSafeUser(userRow, profile = null) {
  return {
    id: userRow.id,
    fullName: userRow.full_name,
    email: userRow.email,
    phone: userRow.phone,
    role: userRow.role,
    profile,
  };
}

export async function registerPatient(payload, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existing] = await conn.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [payload.email]
    );
    if (existing.length > 0) {
      throw new ApiError(409, "An account with this email already exists.", "EMAIL_EXISTS");
    }

    if (payload.phone) {
      const [phoneExists] = await conn.query(
        "SELECT id FROM users WHERE phone = ? LIMIT 1",
        [payload.phone]
      );
      if (phoneExists.length > 0) {
        throw new ApiError(409, "An account with this phone number already exists.", "PHONE_EXISTS");
      }
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    // Public signup always assigns 'patient' role (staff/admin created by Admin only)
    const [userRes] = await conn.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'patient', 1)`,
      [payload.fullName, payload.email, payload.phone || null, passwordHash]
    );

    const userId = userRes.insertId;
    const [patientRes] = await conn.query(
      `INSERT INTO patients
         (user_id, date_of_birth, gender, accessibility_preference, data_consent_accepted, data_consent_at)
       VALUES (?, ?, ?, ?, 1, NOW())`,
      [
        userId,
        payload.dateOfBirth || null,
        payload.gender || null,
        payload.accessibilityPreference || null,
      ]
    );

    await logAuditEvent({
      actorUserId: userId,
      action: "USER_REGISTERED",
      entityType: "user",
      entityId: userId,
      metadata: { role: "patient" },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    const userRow = {
      id: userId,
      full_name: payload.fullName,
      email: payload.email,
      phone: payload.phone || null,
      role: "patient",
    };

    const profile = {
      id: patientRes.insertId,
      date_of_birth: payload.dateOfBirth || null,
      gender: payload.gender || null,
      accessibility_preference: payload.accessibilityPreference || null,
      data_consent_accepted: 1,
    };

    return {
      token: signToken(userRow),
      user: formatSafeUser(userRow, profile),
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function loginUser(payload, ipAddress) {
  const [rows] = await pool.query(
    `SELECT id, full_name, email, phone, password_hash, role, is_active
     FROM users
     WHERE email = ? LIMIT 1`,
    [payload.email]
  );

  if (rows.length === 0) {
    throw new ApiError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  const user = rows[0];
  if (!user.is_active) {
    throw new ApiError(403, "Your account is deactivated. Please contact hospital administration.", "ACCOUNT_INACTIVE");
  }

  const matches = await bcrypt.compare(payload.password, user.password_hash);
  if (!matches) {
    throw new ApiError(401, "Invalid email or password.", "INVALID_CREDENTIALS");
  }

  let profile = null;
  if (user.role === "patient") {
    const [pRows] = await pool.query(
      `SELECT id, date_of_birth, gender, emergency_contact_name, emergency_contact_phone,
              accessibility_preference, data_consent_accepted
       FROM patients WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    profile = pRows[0] || null;
  } else if (user.role === "doctor") {
    const [dRows] = await pool.query(
      `SELECT id, department_id, specialization, room_number, availability_status, default_slot_minutes
       FROM doctors WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    profile = dRows[0] || null;
  } else if (user.role === "receptionist") {
    const [rRows] = await pool.query(
      `SELECT id, department_id, desk_number
       FROM receptionists WHERE user_id = ? LIMIT 1`,
      [user.id]
    );
    profile = rRows[0] || null;
  }

  await logAuditEvent({
    actorUserId: user.id,
    action: "USER_LOGIN",
    entityType: "user",
    entityId: user.id,
    metadata: { role: user.role },
    ipAddress,
  });

  return {
    token: signToken(user),
    user: formatSafeUser(user, profile),
  };
}

export async function updateOwnProfile(user, payload) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    if (payload.fullName !== undefined || payload.phone !== undefined) {
      const updates = [];
      const values = [];
      if (payload.fullName !== undefined) {
        updates.push("full_name = ?");
        values.push(payload.fullName);
      }
      if (payload.phone !== undefined) {
        updates.push("phone = ?");
        values.push(payload.phone || null);
      }
      if (updates.length > 0) {
        values.push(user.id);
        await conn.query(`UPDATE users SET ${updates.join(", ")} WHERE id = ?`, values);
      }
    }

    if (user.role === "patient" && user.patientId) {
      const pUpdates = [];
      const pValues = [];
      const fieldMap = {
        dateOfBirth: "date_of_birth",
        gender: "gender",
        emergencyContactName: "emergency_contact_name",
        emergencyContactPhone: "emergency_contact_phone",
        accessibilityPreference: "accessibility_preference",
      };
      for (const [key, col] of Object.entries(fieldMap)) {
        if (payload[key] !== undefined) {
          pUpdates.push(`${col} = ?`);
          pValues.push(payload[key] || null);
        }
      }
      if (pUpdates.length > 0) {
        pValues.push(user.patientId);
        await conn.query(`UPDATE patients SET ${pUpdates.join(", ")} WHERE id = ?`, pValues);
      }
    }

    await conn.commit();

    const [updatedUsers] = await pool.query(
      "SELECT id, full_name, email, phone, role FROM users WHERE id = ? LIMIT 1",
      [user.id]
    );
    let profile = user.profile;
    if (user.role === "patient") {
      const [pRows] = await pool.query(
        `SELECT id, date_of_birth, gender, emergency_contact_name, emergency_contact_phone,
                accessibility_preference, data_consent_accepted
         FROM patients WHERE user_id = ? LIMIT 1`,
        [user.id]
      );
      profile = pRows[0] || null;
    }

    return formatSafeUser(updatedUsers[0], profile);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function changeOwnPassword(userId, currentPassword, newPassword, ipAddress) {
  const [rows] = await pool.query(
    "SELECT password_hash FROM users WHERE id = ? LIMIT 1",
    [userId]
  );
  if (rows.length === 0) {
    throw new ApiError(404, "User not found", "USER_NOT_FOUND");
  }

  const valid = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!valid) {
    throw new ApiError(400, "Current password is incorrect.", "WRONG_PASSWORD");
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [
    nextHash,
    userId,
  ]);

  await logAuditEvent({
    actorUserId: userId,
    action: "PASSWORD_CHANGED",
    entityType: "user",
    entityId: userId,
    ipAddress,
  });

  return { updated: true };
}
