import { pool } from "../config/db.js";

/**
 * Computes an explainable, non-guaranteed waiting-time RANGE for every active
 * token in a department for today (or a specified date).
 *
 * Uses transparent queue math:
 * - Patients ahead (higher priority or earlier token number)
 * - Active/available doctors in department
 * - Configured average consultation duration blended with today's actual pace
 * - Remaining time estimate for currently active consultations
 */
export async function computeDepartmentWaitEstimates(departmentId, dateStr = null) {
  const targetDate = dateStr || getTodayIso();

  const [deptRows] = await pool.query(
    `SELECT id, name, avg_consultation_minutes, low_crowd_max, medium_crowd_max
     FROM departments WHERE id = ? LIMIT 1`,
    [departmentId]
  );
  if (deptRows.length === 0) return new Map();
  const dept = deptRows[0];

  // Count doctors actively seeing or ready to see patients
  const [docCountRows] = await pool.query(
    `SELECT
       COUNT(*) AS total_active,
       SUM(CASE WHEN doc.availability_status IN ('available', 'busy') THEN 1 ELSE 0 END) AS online_doctors,
       SUM(CASE WHEN doc.availability_status = 'available' THEN 1 ELSE 0 END) AS free_doctors
     FROM doctors doc
     JOIN users u ON u.id = doc.user_id
     WHERE doc.department_id = ? AND u.is_active = 1`,
    [departmentId]
  );

  const onlineDoctors = Number(docCountRows[0]?.online_doctors || 0);
  const effectiveDoctors = Math.max(1, onlineDoctors);

  // Blend configured avg consultation time with recent actual durations today (when >= 3 completed)
  const [paceRows] = await pool.query(
    `SELECT
       COUNT(*) AS sample_count,
       AVG(TIMESTAMPDIFF(MINUTE, started_at, completed_at)) AS actual_avg_min
     FROM queue_tokens
     WHERE department_id = ?
       AND token_date = ?
       AND status = 'completed'
       AND started_at IS NOT NULL
       AND completed_at IS NOT NULL
       AND TIMESTAMPDIFF(MINUTE, started_at, completed_at) BETWEEN 1 AND 120`,
    [departmentId, targetDate]
  );

  const sampleCount = Number(paceRows[0]?.sample_count || 0);
  const configuredAvg = Number(dept.avg_consultation_minutes) || 10;
  let avgMinutes = configuredAvg;
  let paceSource = "department baseline";

  if (sampleCount >= 3 && paceRows[0]?.actual_avg_min) {
    const actualAvg = Number(paceRows[0].actual_avg_min);
    avgMinutes = Math.max(3, Math.round(configuredAvg * 0.4 + actualAvg * 0.6));
    paceSource = `blended with ${sampleCount} completed visits today`;
  }

  // Remaining time of currently in-consultation tokens
  const [inConsultRows] = await pool.query(
    `SELECT id, started_at
     FROM queue_tokens
     WHERE department_id = ? AND token_date = ? AND status = 'in_consultation'`,
    [departmentId, targetDate]
  );

  let currentRemainingTotal = 0;
  const nowMs = Date.now();
  for (const active of inConsultRows) {
    if (!active.started_at) {
      currentRemainingTotal += avgMinutes * 0.5;
      continue;
    }
    const elapsedMin = Math.max(0, (nowMs - new Date(active.started_at).getTime()) / 60000);
    const remaining = Math.max(2, avgMinutes - elapsedMin);
    currentRemainingTotal += remaining;
  }

  // Fetch ordered waiting + called tokens
  const [queueRows] = await pool.query(
    `SELECT id, token_code, priority_rank, token_number, status
     FROM queue_tokens
     WHERE department_id = ?
       AND token_date = ?
       AND status IN ('waiting', 'called')
     ORDER BY
       CASE WHEN status = 'called' THEN 0 ELSE 1 END ASC,
       priority_rank ASC,
       token_number ASC`,
    [departmentId, targetDate]
  );

  const estimatesMap = new Map();
  const updatedAt = new Date().toISOString();

  queueRows.forEach((row, index) => {
    const patientsAhead = index;
    const baseMinutes =
      row.status === "called"
        ? 0
        : (currentRemainingTotal + patientsAhead * avgMinutes) / effectiveDoctors;

    const minEst = row.status === "called" ? 0 : Math.max(2, Math.floor(baseMinutes * 0.85));
    const maxEst =
      row.status === "called"
        ? 5
        : Math.max(minEst + 5, Math.ceil(baseMinutes * 1.2 + 3));

    const doctorNote =
      onlineDoctors === 0
        ? "No doctor currently marked active; estimate assumes 1 doctor."
        : `${onlineDoctors} active doctor(s)`;

    const explanation =
      row.status === "called"
        ? "Your token has been called. Please proceed to the consultation room."
        : `Estimated from ${patientsAhead} patient(s) ahead, ${doctorNote}, ~${avgMinutes} min avg (${paceSource}). Estimates may change.`;

    estimatesMap.set(row.id, {
      queuePosition: index + 1,
      patientsAhead,
      estimatedWaitMin: minEst,
      estimatedWaitMax: maxEst,
      avgConsultationMinutes: avgMinutes,
      onlineDoctors,
      explanation,
      updatedAt,
    });
  });

  return estimatesMap;
}

export async function refreshAndPersistDepartmentEstimates(departmentId, dateStr = null) {
  const estimates = await computeDepartmentWaitEstimates(departmentId, dateStr);
  if (estimates.size === 0) return estimates;

  const conn = await pool.getConnection();
  try {
    for (const [tokenId, est] of estimates.entries()) {
      await conn.query(
        `UPDATE queue_tokens
         SET estimated_wait_min = ?, estimated_wait_max = ?
         WHERE id = ?`,
        [est.estimatedWaitMin, est.estimatedWaitMax, tokenId]
      );
    }
  } finally {
    conn.release();
  }

  return estimates;
}

export function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}
