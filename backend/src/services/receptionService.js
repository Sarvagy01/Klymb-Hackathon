import crypto from "crypto";
import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";
import { issueTokenRecord } from "./tokenService.js";
import {
  getTodayIso,
  refreshAndPersistDepartmentEstimates,
} from "./waitTimeService.js";

export async function searchPatients(query = "") {
  const clean = String(query || "").trim();
  const like = `%${clean}%`;

  const [rows] = await pool.query(
    `SELECT
       p.id AS patient_id, u.id AS user_id, u.full_name, u.email, u.phone,
       p.gender, p.accessibility_preference
     FROM patients p
     JOIN users u ON u.id = p.user_id
     WHERE u.is_active = 1
       AND (? = '' OR u.full_name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)
     ORDER BY u.created_at DESC
     LIMIT 25`,
    [clean, like, like, like]
  );

  return rows;
}

export async function registerWalkInPatientAndToken(staffUser, payload, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [deptRows] = await conn.query(
      "SELECT id, name, code FROM departments WHERE id = ? AND is_active = 1 LIMIT 1",
      [payload.departmentId]
    );
    if (deptRows.length === 0) {
      throw new ApiError(404, "Department not found.", "DEPARTMENT_NOT_FOUND");
    }
    const dept = deptRows[0];

    let patientId = null;
    let existingUser = null;

    if (payload.email) {
      const [byEmail] = await conn.query(
        `SELECT u.id AS user_id, p.id AS patient_id, u.full_name
         FROM users u JOIN patients p ON p.user_id = u.id
         WHERE u.email = ? LIMIT 1`,
        [payload.email.toLowerCase()]
      );
      if (byEmail.length > 0) existingUser = byEmail[0];
    }

    if (!existingUser && payload.phone) {
      const [byPhone] = await conn.query(
        `SELECT u.id AS user_id, p.id AS patient_id, u.full_name
         FROM users u JOIN patients p ON p.user_id = u.id
         WHERE u.phone = ? LIMIT 1`,
        [payload.phone]
      );
      if (byPhone.length > 0) existingUser = byPhone[0];
    }

    if (existingUser) {
      patientId = existingUser.patient_id;
    } else {
      // Create a minimal walk-in patient account with a random unguessable password
      const tempEmail =
        payload.email?.toLowerCase() ||
        `walkin.${Date.now()}.${crypto.randomBytes(3).toString("hex")}@mediqueue.local`;
      const tempHash = await bcrypt.hash(crypto.randomBytes(16).toString("hex"), 10);

      const [userRes] = await conn.query(
        `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, 'patient', 1)`,
        [payload.fullName, tempEmail, payload.phone || null, tempHash]
      );
      const [patientRes] = await conn.query(
        `INSERT INTO patients
           (user_id, gender, accessibility_preference, data_consent_accepted, data_consent_at)
         VALUES (?, ?, ?, 1, NOW())`,
        [
          userRes.insertId,
          payload.gender || null,
          payload.accessibilityPreference || null,
        ]
      );
      patientId = patientRes.insertId;
    }

    const today = getTodayIso();
    const [visitRes] = await conn.query(
      `INSERT INTO visits (patient_id, appointment_id, department_id, doctor_id, visit_type, arrived_at, checked_in_at, status)
       VALUES (?, NULL, ?, ?, 'walk_in', NOW(), NOW(), 'active')`,
      [patientId, dept.id, payload.doctorId || null]
    );

    const token = await issueTokenRecord({
      conn,
      visitId: visitRes.insertId,
      patientId,
      departmentId: dept.id,
      departmentCode: dept.code,
      doctorId: payload.doctorId || null,
      tokenDate: today,
      initialStatus: "waiting",
      priorityLevel: "normal",
      actorUserId: staffUser.id,
      eventReason: "Assisted walk-in registration at reception",
    });

    await logAuditEvent({
      actorUserId: staffUser.id,
      action: "RECEPTION_WALK_IN_REGISTERED",
      entityType: "queue_token",
      entityId: token.tokenId,
      metadata: {
        departmentId: dept.id,
        tokenCode: token.tokenCode,
        patientId,
        reusedExistingPatient: Boolean(existingUser),
      },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    const estimates = await refreshAndPersistDepartmentEstimates(dept.id, today);

    return {
      ...token,
      departmentId: dept.id,
      departmentName: dept.name,
      patientName: existingUser?.full_name || payload.fullName,
      reusedExistingPatient: Boolean(existingUser),
      estimate: estimates.get(token.tokenId) || null,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
