import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";
import { logAuditEvent } from "./auditService.js";
import { issueTokenRecord, PRIORITY_RANKS } from "./tokenService.js";
import {
  computeDepartmentWaitEstimates,
  getTodayIso,
  refreshAndPersistDepartmentEstimates,
} from "./waitTimeService.js";

const VALID_TRANSITIONS = {
  booked: ["waiting", "cancelled"],
  waiting: ["called", "cancelled", "no_show"],
  called: ["in_consultation", "waiting", "no_show", "cancelled"],
  in_consultation: ["completed"],
  no_show: ["waiting"], // Controlled receptionist re-queue
  completed: [],
  cancelled: [],
};

function computeCrowdLevel(waitingCount, lowMax, medMax) {
  if (waitingCount <= lowMax) return "LOW";
  if (waitingCount <= medMax) return "MEDIUM";
  return "HIGH";
}

export async function createWalkInToken(user, payload, ipAddress) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let patientId = user.patientId;
    if (user.role === "receptionist" || user.role === "admin") {
      if (!payload.patientId) {
        throw new ApiError(400, "patientId is required for desk walk-in registration.", "MISSING_PATIENT_ID");
      }
      patientId = payload.patientId;
    } else if (!patientId) {
      throw new ApiError(403, "Not allowed to request walk-in tokens.", "FORBIDDEN");
    }

    const [deptRows] = await conn.query(
      "SELECT id, name, code, walk_in_enabled FROM departments WHERE id = ? AND is_active = 1 LIMIT 1",
      [payload.departmentId]
    );
    if (deptRows.length === 0) {
      throw new ApiError(404, "Department not found.", "DEPARTMENT_NOT_FOUND");
    }
    const dept = deptRows[0];

    if (user.role === "patient" && !dept.walk_in_enabled) {
      throw new ApiError(
        403,
        "Self walk-in tokens are not enabled for this department. Please book an appointment or visit reception.",
        "WALK_IN_DISABLED"
      );
    }

    const today = getTodayIso();

    // Prevent patient from holding duplicate active walk-in tokens in same department today
    const [existingActive] = await conn.query(
      `SELECT id, token_code FROM queue_tokens
       WHERE patient_id = ? AND department_id = ? AND token_date = ?
         AND status IN ('booked', 'waiting', 'called', 'in_consultation')
       LIMIT 1`,
      [patientId, dept.id, today]
    );
    if (existingActive.length > 0) {
      throw new ApiError(
        409,
        `Patient already has an active token (${existingActive[0].token_code}) in ${dept.name} today.`,
        "ACTIVE_TOKEN_EXISTS"
      );
    }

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
      actorUserId: user.id,
      eventReason:
        user.role === "patient" ? "Self walk-in registration" : "Reception walk-in registration",
    });

    await logAuditEvent({
      actorUserId: user.id,
      action: "WALK_IN_TOKEN_CREATED",
      entityType: "queue_token",
      entityId: token.tokenId,
      metadata: { departmentId: dept.id, tokenCode: token.tokenCode, patientId },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    const estimates = await refreshAndPersistDepartmentEstimates(dept.id, today);
    const est = estimates.get(token.tokenId) || null;

    return {
      ...token,
      departmentId: dept.id,
      departmentName: dept.name,
      estimate: est,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function getPatientActiveTokens(patientId) {
  const [rows] = await pool.query(
    `SELECT
       qt.id, qt.token_code, qt.token_number, qt.token_date, qt.status,
       qt.priority_level, qt.priority_rank, qt.estimated_wait_min, qt.estimated_wait_max,
       qt.called_at, qt.started_at, qt.created_at, qt.department_id, qt.doctor_id,
       d.name AS department_name, d.code AS department_code, d.location_wing,
       d.avg_consultation_minutes,
       du.full_name AS doctor_name, doc.room_number,
       v.visit_type, a.slot_start, a.slot_end
     FROM queue_tokens qt
     JOIN departments d ON d.id = qt.department_id
     JOIN visits v ON v.id = qt.visit_id
     LEFT JOIN appointments a ON a.id = v.appointment_id
     LEFT JOIN doctors doc ON doc.id = qt.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     WHERE qt.patient_id = ?
       AND qt.status IN ('booked', 'waiting', 'called', 'in_consultation')
     ORDER BY qt.token_date ASC, qt.created_at DESC`,
    [patientId]
  );

  // Enrich waiting/called tokens with live explainable estimates per department
  const estimateCache = new Map();
  const results = [];

  for (const row of rows) {
    const cleanDate = String(row.token_date).slice(0, 10);
    const cacheKey = `${row.department_id}:${cleanDate}`;
    if (!estimateCache.has(cacheKey)) {
      estimateCache.set(
        cacheKey,
        await computeDepartmentWaitEstimates(row.department_id, cleanDate)
      );
    }
    const est = estimateCache.get(cacheKey).get(row.id) || null;
    results.push({
      ...row,
      queue_position: est?.queuePosition ?? null,
      patients_ahead: est?.patientsAhead ?? null,
      estimated_wait_min: est?.estimatedWaitMin ?? row.estimated_wait_min,
      estimated_wait_max: est?.estimatedWaitMax ?? row.estimated_wait_max,
      wait_explanation:
        est?.explanation ||
        (row.status === "booked"
          ? "Check in at reception upon arrival to join the live queue and get your estimated waiting time."
          : row.status === "in_consultation"
          ? "Your consultation is currently in progress."
          : null),
      wait_updated_at: est?.updatedAt || new Date().toISOString(),
    });
  }

  return results;
}

export async function getPatientTokenHistory(patientId) {
  const [rows] = await pool.query(
    `SELECT
       qt.id, qt.token_code, qt.token_number, qt.token_date, qt.status,
       qt.priority_level, qt.created_at, qt.completed_at,
       d.name AS department_name, d.code AS department_code,
       du.full_name AS doctor_name,
       v.visit_type
     FROM queue_tokens qt
     JOIN departments d ON d.id = qt.department_id
     JOIN visits v ON v.id = qt.visit_id
     LEFT JOIN doctors doc ON doc.id = qt.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     WHERE qt.patient_id = ?
     ORDER BY qt.token_date DESC, qt.created_at DESC
     LIMIT 100`,
    [patientId]
  );
  return rows;
}

export async function getDepartmentQueueBoard(departmentId, dateStr = null) {
  const targetDate = dateStr || getTodayIso();

  const [deptRows] = await pool.query(
    `SELECT id, name, code, location_wing, avg_consultation_minutes, low_crowd_max, medium_crowd_max, noshow_grace_minutes
     FROM departments WHERE id = ? LIMIT 1`,
    [departmentId]
  );
  if (deptRows.length === 0) {
    throw new ApiError(404, "Department not found.", "DEPARTMENT_NOT_FOUND");
  }
  const dept = deptRows[0];

  const [tokens] = await pool.query(
    `SELECT
       qt.id, qt.token_code, qt.token_number, qt.token_date, qt.status,
       qt.priority_level, qt.priority_rank, qt.estimated_wait_min, qt.estimated_wait_max,
       qt.called_at, qt.started_at, qt.completed_at, qt.created_at,
       qt.patient_id, qt.doctor_id, qt.visit_id,
       pu.full_name AS patient_name, pu.phone AS patient_phone,
       p.accessibility_preference,
       du.full_name AS doctor_name, doc.room_number,
       v.visit_type, a.slot_start
     FROM queue_tokens qt
     JOIN patients p ON p.id = qt.patient_id
     JOIN users pu ON pu.id = p.user_id
     JOIN visits v ON v.id = qt.visit_id
     LEFT JOIN appointments a ON a.id = v.appointment_id
     LEFT JOIN doctors doc ON doc.id = qt.doctor_id
     LEFT JOIN users du ON du.id = doc.user_id
     WHERE qt.department_id = ? AND qt.token_date = ?
     ORDER BY
       CASE qt.status
         WHEN 'in_consultation' THEN 0
         WHEN 'called' THEN 1
         WHEN 'waiting' THEN 2
         WHEN 'booked' THEN 3
         ELSE 4
       END ASC,
       qt.priority_rank ASC,
       qt.token_number ASC`,
    [departmentId, targetDate]
  );

  const estimates = await computeDepartmentWaitEstimates(departmentId, targetDate);

  const enrichedTokens = tokens.map((t) => {
    const est = estimates.get(t.id);
    return {
      ...t,
      queue_position: est?.queuePosition ?? null,
      patients_ahead: est?.patientsAhead ?? null,
      estimated_wait_min: est?.estimatedWaitMin ?? t.estimated_wait_min,
      estimated_wait_max: est?.estimatedWaitMax ?? t.estimated_wait_max,
      wait_explanation: est?.explanation ?? null,
    };
  });

  const waitingCount = enrichedTokens.filter((t) =>
    ["waiting", "called"].includes(t.status)
  ).length;
  const nowServing = enrichedTokens.filter((t) =>
    ["in_consultation", "called"].includes(t.status)
  );

  return {
    department: dept,
    date: targetDate,
    waitingCount,
    crowdLevel: computeCrowdLevel(
      waitingCount,
      Number(dept.low_crowd_max),
      Number(dept.medium_crowd_max)
    ),
    nowServing,
    tokens: enrichedTokens,
    updatedAt: new Date().toISOString(),
  };
}

export async function transitionTokenStatus({
  user,
  tokenId,
  targetStatus,
  eventType,
  reason = "",
  ipAddress = null,
}) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT qt.*, v.appointment_id, v.patient_id AS visit_patient_id,
              p.user_id AS patient_user_id, d.name AS department_name
       FROM queue_tokens qt
       JOIN visits v ON v.id = qt.visit_id
       JOIN patients p ON p.id = qt.patient_id
       JOIN departments d ON d.id = qt.department_id
       WHERE qt.id = ? FOR UPDATE`,
      [tokenId]
    );
    if (rows.length === 0) {
      throw new ApiError(404, "Token not found.", "TOKEN_NOT_FOUND");
    }

    const token = rows[0];

    // Ownership enforcement for patients (they may only cancel their own token)
    if (user.role === "patient") {
      if (targetStatus !== "cancelled" || token.patient_id !== user.patientId) {
        throw new ApiError(403, "You do not have permission to change this token.", "FORBIDDEN");
      }
    }

    const allowed = VALID_TRANSITIONS[token.status] || [];
    if (!allowed.includes(targetStatus)) {
      throw new ApiError(
        400,
        `Invalid status change from "${token.status}" to "${targetStatus}".`,
        "INVALID_TRANSITION"
      );
    }

    // Build status timestamp updates
    const updates = ["status = ?"];
    const params = [targetStatus];

    if (targetStatus === "called") {
      updates.push("called_at = NOW()");
      if (user.role === "doctor" && user.doctorId) {
        updates.push("doctor_id = ?");
        params.push(user.doctorId);
      }
    } else if (targetStatus === "in_consultation") {
      updates.push("started_at = NOW()");
      if (user.role === "doctor" && user.doctorId) {
        updates.push("doctor_id = ?");
        params.push(user.doctorId);
      }
    } else if (targetStatus === "completed") {
      updates.push("completed_at = NOW()");
    }

    params.push(tokenId);
    await conn.query(`UPDATE queue_tokens SET ${updates.join(", ")} WHERE id = ?`, params);

    // Sync visits & appointments rows cleanly
    if (targetStatus === "waiting") {
      await conn.query(
        "UPDATE visits SET status = 'active', checked_in_at = COALESCE(checked_in_at, NOW()) WHERE id = ?",
        [token.visit_id]
      );
      if (token.appointment_id) {
        await conn.query("UPDATE appointments SET status = 'checked_in' WHERE id = ?", [
          token.appointment_id,
        ]);
      }
    } else if (targetStatus === "in_consultation") {
      await conn.query(
        "UPDATE visits SET consultation_started_at = NOW(), doctor_id = COALESCE(?, doctor_id) WHERE id = ?",
        [user.doctorId || null, token.visit_id]
      );
    } else if (targetStatus === "completed") {
      await conn.query(
        "UPDATE visits SET status = 'completed', consultation_ended_at = NOW() WHERE id = ?",
        [token.visit_id]
      );
      if (token.appointment_id) {
        await conn.query("UPDATE appointments SET status = 'completed' WHERE id = ?", [
          token.appointment_id,
        ]);
      }
    } else if (targetStatus === "cancelled") {
      await conn.query("UPDATE visits SET status = 'cancelled' WHERE id = ?", [token.visit_id]);
      if (token.appointment_id) {
        await conn.query("UPDATE appointments SET status = 'cancelled' WHERE id = ?", [
          token.appointment_id,
        ]);
      }
    } else if (targetStatus === "no_show") {
      await conn.query("UPDATE visits SET status = 'no_show' WHERE id = ?", [token.visit_id]);
      if (token.appointment_id) {
        await conn.query("UPDATE appointments SET status = 'no_show' WHERE id = ?", [
          token.appointment_id,
        ]);
      }
    }

    await conn.query(
      `INSERT INTO queue_events (token_id, actor_user_id, from_status, to_status, event_type, reason)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [tokenId, user.id, token.status, targetStatus, eventType || targetStatus, reason || null]
    );

    // Persist patient notification for key updates
    const notifTitleMap = {
      waiting: `Checked In: ${token.token_code}`,
      called: `Your Turn! Token ${token.token_code} Called`,
      in_consultation: `Consultation Started (${token.token_code})`,
      completed: `Visit Completed (${token.token_code})`,
      cancelled: `Token Cancelled (${token.token_code})`,
      no_show: `Marked No-show (${token.token_code})`,
    };
    const notifMsgMap = {
      waiting: `You are now in the live queue for ${token.department_name}.`,
      called: `Please proceed to the ${token.department_name} consultation area.`,
      in_consultation: `Your consultation in ${token.department_name} has started.`,
      completed: `Thank you for visiting ${token.department_name}.`,
      cancelled: reason ? `Token cancelled: ${reason}` : `Your token in ${token.department_name} was cancelled.`,
      no_show: `You were marked absent for ${token.token_code}. Speak with reception to re-queue if needed.`,
    };

    const [notifRes] = await conn.query(
      `INSERT INTO notifications (user_id, token_id, title, message, type)
       VALUES (?, ?, ?, ?, ?)`,
      [
        token.patient_user_id,
        tokenId,
        notifTitleMap[targetStatus] || `Queue Update: ${token.token_code}`,
        notifMsgMap[targetStatus] || `Status updated to ${targetStatus}.`,
        targetStatus === "called" ? "called" : targetStatus === "no_show" ? "warning" : "queue_update",
      ]
    );

    await logAuditEvent({
      actorUserId: user.id,
      action: `TOKEN_${targetStatus.toUpperCase()}`,
      entityType: "queue_token",
      entityId: tokenId,
      metadata: {
        tokenCode: token.token_code,
        fromStatus: token.status,
        toStatus: targetStatus,
        reason: reason || null,
      },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    const cleanDate = String(token.token_date).slice(0, 10);
    const estimates = await refreshAndPersistDepartmentEstimates(
      token.department_id,
      cleanDate
    );

    return {
      tokenId,
      tokenCode: token.token_code,
      departmentId: token.department_id,
      patientUserId: token.patient_user_id,
      fromStatus: token.status,
      status: targetStatus,
      estimate: estimates.get(tokenId) || null,
      notification: {
        id: notifRes.insertId,
        user_id: token.patient_user_id,
        token_id: tokenId,
        title: notifTitleMap[targetStatus],
        message: notifMsgMap[targetStatus],
        type: targetStatus === "called" ? "called" : "queue_update",
        is_read: 0,
        created_at: new Date().toISOString(),
      },
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function updateTokenPriority({ user, tokenId, priorityLevel, reason, ipAddress }) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      `SELECT qt.*, p.user_id AS patient_user_id
       FROM queue_tokens qt
       JOIN patients p ON p.id = qt.patient_id
       WHERE qt.id = ? FOR UPDATE`,
      [tokenId]
    );
    if (rows.length === 0) {
      throw new ApiError(404, "Token not found.", "TOKEN_NOT_FOUND");
    }

    const token = rows[0];
    if (["completed", "cancelled"].includes(token.status)) {
      throw new ApiError(400, "Cannot modify priority of a closed token.", "TOKEN_CLOSED");
    }

    const newRank = PRIORITY_RANKS[priorityLevel];
    await conn.query(
      "UPDATE queue_tokens SET priority_level = ?, priority_rank = ? WHERE id = ?",
      [priorityLevel, newRank, tokenId]
    );

    await conn.query(
      `INSERT INTO queue_events (token_id, actor_user_id, from_status, to_status, event_type, reason)
       VALUES (?, ?, ?, ?, 'priority_changed', ?)`,
      [
        tokenId,
        user.id,
        token.priority_level,
        priorityLevel,
        `Staff-verified priority change: ${reason}`,
      ]
    );

    await logAuditEvent({
      actorUserId: user.id,
      action: "TOKEN_PRIORITY_OVERRIDE",
      entityType: "queue_token",
      entityId: tokenId,
      metadata: {
        tokenCode: token.token_code,
        fromPriority: token.priority_level,
        toPriority: priorityLevel,
        reason,
      },
      ipAddress,
      connection: conn,
    });

    await conn.commit();

    const cleanDate = String(token.token_date).slice(0, 10);
    await refreshAndPersistDepartmentEstimates(token.department_id, cleanDate);

    return {
      tokenId,
      tokenCode: token.token_code,
      departmentId: token.department_id,
      priorityLevel,
      priorityRank: newRank,
      reason,
    };
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function getTokenEvents(user, tokenId) {
  const [tokenRows] = await pool.query(
    "SELECT id, patient_id FROM queue_tokens WHERE id = ? LIMIT 1",
    [tokenId]
  );
  if (tokenRows.length === 0) {
    throw new ApiError(404, "Token not found.", "TOKEN_NOT_FOUND");
  }
  if (user.role === "patient" && tokenRows[0].patient_id !== user.patientId) {
    throw new ApiError(403, "Cannot view another patient's token events.", "FORBIDDEN");
  }

  const [events] = await pool.query(
    `SELECT e.id, e.from_status, e.to_status, e.event_type, e.reason, e.created_at,
            u.full_name AS actor_name, u.role AS actor_role
     FROM queue_events e
     JOIN users u ON u.id = e.actor_user_id
     WHERE e.token_id = ?
     ORDER BY e.created_at DESC`,
    [tokenId]
  );
  return events;
}
