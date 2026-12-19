import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";
import { getDepartmentQueueBoard } from "./queueService.js";
import {
  getTodayIso,
  refreshAndPersistDepartmentEstimates,
} from "./waitTimeService.js";

export async function getDoctorAppointments(doctorId, dateStr = null) {
  const clauses = ["a.doctor_id = ?"];
  const params = [doctorId];

  if (dateStr) {
    clauses.push("a.appointment_date = ?");
    params.push(dateStr);
  }

  const [rows] = await pool.query(
    `SELECT
       a.id, a.appointment_date, a.slot_start, a.slot_end, a.status,
       a.booking_reason_short,
       d.name AS department_name, d.code AS department_code,
       pu.full_name AS patient_name, pu.phone AS patient_phone,
       p.accessibility_preference,
       qt.id AS token_id, qt.token_code, qt.status AS token_status, qt.priority_level
     FROM appointments a
     JOIN departments d ON d.id = a.department_id
     JOIN patients p ON p.id = a.patient_id
     JOIN users pu ON pu.id = p.user_id
     LEFT JOIN visits v ON v.appointment_id = a.id
     LEFT JOIN queue_tokens qt ON qt.visit_id = v.id
     WHERE ${clauses.join(" AND ")}
     ORDER BY a.appointment_date ASC, a.slot_start ASC
     LIMIT 100`,
    params
  );

  return rows;
}

export async function getDoctorQueue(user) {
  if (!user.doctorId || !user.departmentId) {
    throw new ApiError(400, "Doctor profile is incomplete.", "DOCTOR_PROFILE_MISSING");
  }
  const board = await getDepartmentQueueBoard(user.departmentId, getTodayIso());

  const [docRows] = await pool.query(
    `SELECT id, department_id, specialization, room_number, availability_status
     FROM doctors WHERE id = ? LIMIT 1`,
    [user.doctorId]
  );

  return {
    doctor: docRows[0] || null,
    ...board,
  };
}

export async function updateDoctorAvailability(user, availabilityStatus, ipAddress) {
  if (!user.doctorId || !user.departmentId) {
    throw new ApiError(400, "Doctor profile not found.", "DOCTOR_PROFILE_MISSING");
  }

  await pool.query(
    "UPDATE doctors SET availability_status = ? WHERE id = ?",
    [availabilityStatus, user.doctorId]
  );

  await logAuditEvent({
    actorUserId: user.id,
    action: "DOCTOR_AVAILABILITY_CHANGED",
    entityType: "doctor",
    entityId: user.doctorId,
    metadata: { availabilityStatus },
    ipAddress,
  });

  // Recalculate department wait-time estimates because active doctor count changed
  await refreshAndPersistDepartmentEstimates(user.departmentId, getTodayIso());

  return {
    doctorId: user.doctorId,
    departmentId: user.departmentId,
    availabilityStatus,
  };
}
