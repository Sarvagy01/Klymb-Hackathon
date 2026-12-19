import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";
import { issueTokenRecord } from "./tokenService.js";

function normalizeTime(timeStr) {
  return timeStr.length === 5 ? `${timeStr}:00` : timeStr;
}

function addMinutesToTime(timeStr, minutesToAdd) {
  const [hh, mm] = timeStr.split(":").map(Number);
  const total = hh * 60 + mm + minutesToAdd;
  const endH = String(Math.floor(total / 60)).padStart(2, "0");
  const endM = String(total % 60).padStart(2, "0");
  return `${endH}:${endM}:00`;
}

export async function createAppointment(user, payload, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    // Resolve target patient
    let patientId = user.patientId;
    if (user.role === "receptionist" || user.role === "admin") {
      if (!payload.patientId) {
        throw new ApiError(400, "patientId is required when booking for a patient.", "MISSING_PATIENT_ID");
      }
      patientId = payload.patientId;
    } else if (!patientId) {
      throw new ApiError(403, "Only patients or authorized staff can book appointments.", "FORBIDDEN");
    }

    // Verify department exists & is active
    const [deptRows] = await conn.query(
      "SELECT id, name, code, avg_consultation_minutes, open_time, close_time FROM departments WHERE id = ? AND is_active = 1 LIMIT 1",
      [payload.departmentId]
    );
    if (deptRows.length === 0) {
      throw new ApiError(404, "Selected department not found.", "DEPARTMENT_NOT_FOUND");
    }
    const dept = deptRows[0];

    let slotMinutes = Number(dept.avg_consultation_minutes) || 15;
    if (slotMinutes < 10) slotMinutes = 15;

    // Verify doctor if chosen
    let doctorId = payload.doctorId || null;
    if (doctorId) {
      const [docRows] = await conn.query(
        "SELECT id, department_id, default_slot_minutes FROM doctors WHERE id = ? LIMIT 1",
        [doctorId]
      );
      if (docRows.length === 0 || docRows[0].department_id !== dept.id) {
        throw new ApiError(400, "Selected doctor does not belong to this department.", "INVALID_DOCTOR");
      }
      slotMinutes = Number(docRows[0].default_slot_minutes) || slotMinutes;
    }

    const slotStart = normalizeTime(payload.slotStart);
    const slotEnd = addMinutesToTime(slotStart, slotMinutes);

    // Prevent past dates
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    if (payload.appointmentDate < todayStr) {
      throw new ApiError(400, "Cannot book an appointment for a past date.", "PAST_DATE");
    }

    // Prevent duplicate slot for same doctor/date (locking read inside transaction)
    if (doctorId) {
      const [conflict] = await conn.query(
        `SELECT id FROM appointments
         WHERE doctor_id = ? AND appointment_date = ? AND slot_start = ?
           AND status IN ('scheduled', 'checked_in', 'completed')
         FOR UPDATE`,
        [doctorId, payload.appointmentDate, slotStart]
      );
      if (conflict.length > 0) {
        throw new ApiError(
          409,
          "This time slot was just booked. Please pick another slot.",
          "SLOT_UNAVAILABLE"
        );
      }
    }

    // Prevent same patient double-booking same department & date/slot
    const [dupPatient] = await conn.query(
      `SELECT id FROM appointments
       WHERE patient_id = ? AND department_id = ? AND appointment_date = ? AND slot_start = ?
         AND status IN ('scheduled', 'checked_in')
       LIMIT 1`,
      [patientId, dept.id, payload.appointmentDate, slotStart]
    );
    if (dupPatient.length > 0) {
      throw new ApiError(409, "You already have an appointment booked at this time.", "DUPLICATE_BOOKING");
    }

    const [result] = await conn.query(
      `INSERT INTO appointments
         (patient_id, department_id, doctor_id, appointment_date, slot_start, slot_end, status, booking_reason_short, created_by_user_id)
       VALUES (?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)`,
      [
        patientId,
        dept.id,
        doctorId,
        payload.appointmentDate,
        slotStart,
        slotEnd,
        payload.bookingReasonShort || null,
        user.id,
      ]
    );

    const appointmentId = result.insertId;

    // Automatically create linked visit & concurrency-safe digital queue token
    const [visitRes] = await conn.query(
      `INSERT INTO visits (patient_id, appointment_id, department_id, doctor_id, visit_type, arrived_at, status)
       VALUES (?, ?, ?, ?, 'appointment', NOW(), 'active')`,
      [patientId, appointmentId, dept.id, doctorId]
    );

    const token = await issueTokenRecord({
      conn,
      visitId: visitRes.insertId,
      patientId,
      departmentId: dept.id,
      departmentCode: dept.code,
      doctorId,
      tokenDate: payload.appointmentDate,
      initialStatus: "booked",
      priorityLevel: "normal",
      actorUserId: user.id,
      eventReason: "Auto-issued on appointment booking",
    });

    await logAuditEvent({
      actorUserId: user.id,
      action: "APPOINTMENT_CREATED",
      entityType: "appointment",
      entityId: appointmentId,
      metadata: {
        departmentId: dept.id,
        doctorId,
        appointmentDate: payload.appointmentDate,
        slotStart,
        tokenCode: token.tokenCode,
      },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    return getAppointmentById(user, appointmentId);
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function listMyAppointments(patientId) {
  const [rows] = await pool.query(
    `SELECT
       a.id, a.patient_id, a.department_id, a.doctor_id,
       a.appointment_date, a.slot_start, a.slot_end, a.status,
       a.booking_reason_short, a.created_at,
       d.name AS department_name, d.code AS department_code, d.location_wing,
       doc.specialization, doc.room_number,
       du.full_name AS doctor_name,
       qt.id AS token_id, qt.token_code, qt.status AS token_status,
       qt.estimated_wait_min, qt.estimated_wait_max
     FROM appointments a
     JOIN departments d ON d.id = a.department_id
     LEFT JOIN doctors doc ON doc.id = a.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     LEFT JOIN visits v ON v.appointment_id = a.id
     LEFT JOIN queue_tokens qt ON qt.visit_id = v.id
     WHERE a.patient_id = ?
     ORDER BY a.appointment_date DESC, a.slot_start DESC`,
    [patientId]
  );
  return rows;
}

export async function listAllAppointments({ date, departmentId, status } = {}) {
  const clauses = ["1=1"];
  const params = [];

  if (date) {
    clauses.push("a.appointment_date = ?");
    params.push(date);
  }
  if (departmentId) {
    clauses.push("a.department_id = ?");
    params.push(Number(departmentId));
  }
  if (status) {
    clauses.push("a.status = ?");
    params.push(status);
  }

  const [rows] = await pool.query(
    `SELECT
       a.id, a.patient_id, a.department_id, a.doctor_id,
       a.appointment_date, a.slot_start, a.slot_end, a.status,
       a.booking_reason_short, a.created_at,
       d.name AS department_name, d.code AS department_code,
       pu.full_name AS patient_name, pu.phone AS patient_phone,
       du.full_name AS doctor_name,
       qt.id AS token_id, qt.token_code, qt.status AS token_status
     FROM appointments a
     JOIN departments d ON d.id = a.department_id
     JOIN patients p ON p.id = a.patient_id
     JOIN users pu ON pu.id = p.user_id
     LEFT JOIN doctors doc ON doc.id = a.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     LEFT JOIN visits v ON v.appointment_id = a.id
     LEFT JOIN queue_tokens qt ON qt.visit_id = v.id
     WHERE ${clauses.join(" AND ")}
     ORDER BY a.appointment_date ASC, a.slot_start ASC
     LIMIT 200`,
    params
  );

  return rows;
}

export async function getAppointmentById(user, appointmentId) {
  const [rows] = await pool.query(
    `SELECT
       a.id, a.patient_id, a.department_id, a.doctor_id,
       a.appointment_date, a.slot_start, a.slot_end, a.status,
       a.booking_reason_short, a.created_at,
       d.name AS department_name, d.code AS department_code, d.location_wing,
       doc.specialization, doc.room_number,
       du.full_name AS doctor_name,
       pu.full_name AS patient_name,
       qt.id AS token_id, qt.token_code, qt.status AS token_status
     FROM appointments a
     JOIN departments d ON d.id = a.department_id
     JOIN patients p ON p.id = a.patient_id
     JOIN users pu ON pu.id = p.user_id
     LEFT JOIN doctors doc ON doc.id = a.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     LEFT JOIN visits v ON v.appointment_id = a.id
     LEFT JOIN queue_tokens qt ON qt.visit_id = v.id
     WHERE a.id = ? LIMIT 1`,
    [appointmentId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, "Appointment not found.", "APPOINTMENT_NOT_FOUND");
  }

  const appt = rows[0];
  // Enforce patient ownership (prevent cross-patient snooping)
  if (user.role === "patient" && appt.patient_id !== user.patientId) {
    throw new ApiError(403, "You cannot access another patient's appointment.", "FORBIDDEN");
  }

  return appt;
}

export async function cancelAppointment(user, appointmentId, reason, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, patient_id, status FROM appointments WHERE id = ? FOR UPDATE",
      [appointmentId]
    );
    if (rows.length === 0) {
      throw new ApiError(404, "Appointment not found.", "APPOINTMENT_NOT_FOUND");
    }

    const appt = rows[0];
    if (user.role === "patient" && appt.patient_id !== user.patientId) {
      throw new ApiError(403, "You cannot cancel another patient's appointment.", "FORBIDDEN");
    }

    if (["cancelled", "completed", "no_show"].includes(appt.status)) {
      throw new ApiError(400, `Cannot cancel an appointment that is already ${appt.status}.`, "INVALID_STATUS");
    }

    await conn.query("UPDATE appointments SET status = 'cancelled' WHERE id = ?", [
      appointmentId,
    ]);

    // Cancel linked visit/token if one exists
    const [visitRows] = await conn.query(
      "SELECT id FROM visits WHERE appointment_id = ? LIMIT 1",
      [appointmentId]
    );
    if (visitRows.length > 0) {
      const visitId = visitRows[0].id;
      await conn.query("UPDATE visits SET status = 'cancelled' WHERE id = ?", [visitId]);
      const [tokenRows] = await conn.query(
        "SELECT id, status FROM queue_tokens WHERE visit_id = ? LIMIT 1",
        [visitId]
      );
      if (tokenRows.length > 0 && !["completed", "cancelled"].includes(tokenRows[0].status)) {
        await conn.query("UPDATE queue_tokens SET status = 'cancelled' WHERE id = ?", [
          tokenRows[0].id,
        ]);
        await conn.query(
          `INSERT INTO queue_events (token_id, actor_user_id, from_status, to_status, event_type, reason)
           VALUES (?, ?, ?, 'cancelled', 'cancelled', ?)`,
          [tokenRows[0].id, user.id, tokenRows[0].status, reason || "Appointment cancelled"]
        );
      }
    }

    await logAuditEvent({
      actorUserId: user.id,
      action: "APPOINTMENT_CANCELLED",
      entityType: "appointment",
      entityId: appointmentId,
      metadata: { reason: reason || null },
      ipAddress,
      connection: conn,
    });

    await conn.commit();
    return { id: appointmentId, status: "cancelled" };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
