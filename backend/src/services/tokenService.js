export const PRIORITY_RANKS = {
  urgent_staff_verified: 1,
  priority: 2,
  normal: 3,
};

export function formatTokenCode(deptCode, seqNumber) {
  return `${String(deptCode).toUpperCase()}-${String(seqNumber).padStart(3, "0")}`;
}

/**
 * Generates the next sequential token number for a department on a given date.
 * Must be called INSIDE an active MySQL transaction (`conn.beginTransaction()`).
 * Uses row-level locking (`FOR UPDATE`) on `token_counters` to guarantee
 * zero duplicate token numbers even under concurrent requests.
 */
export async function issueTokenRecord({
  conn,
  visitId,
  patientId,
  departmentId,
  departmentCode,
  doctorId = null,
  tokenDate,
  initialStatus = "booked",
  priorityLevel = "normal",
  actorUserId,
  eventReason = "Token generated",
}) {
  // Ensure the counter row exists for (department_id, counter_date)
  await conn.query(
    `INSERT INTO token_counters (department_id, counter_date, last_sequence)
     VALUES (?, ?, 0)
     ON DUPLICATE KEY UPDATE last_sequence = last_sequence`,
    [departmentId, tokenDate]
  );

  // Lock ONLY this department's counter row for this date
  const [counterRows] = await conn.query(
    `SELECT last_sequence
     FROM token_counters
     WHERE department_id = ? AND counter_date = ?
     FOR UPDATE`,
    [departmentId, tokenDate]
  );

  const nextSequence = Number(counterRows[0].last_sequence) + 1;
  const tokenCode = formatTokenCode(departmentCode, nextSequence);
  const priorityRank = PRIORITY_RANKS[priorityLevel] || 3;

  await conn.query(
    `UPDATE token_counters
     SET last_sequence = ?
     WHERE department_id = ? AND counter_date = ?`,
    [nextSequence, departmentId, tokenDate]
  );

  const [tokenRes] = await conn.query(
    `INSERT INTO queue_tokens
       (token_code, token_number, token_date, visit_id, patient_id, department_id, doctor_id, priority_level, priority_rank, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      tokenCode,
      nextSequence,
      tokenDate,
      visitId,
      patientId,
      departmentId,
      doctorId,
      priorityLevel,
      priorityRank,
      initialStatus,
    ]
  );

  const tokenId = tokenRes.insertId;

  await conn.query(
    `INSERT INTO queue_events (token_id, actor_user_id, from_status, to_status, event_type, reason)
     VALUES (?, ?, NULL, ?, 'created', ?)`,
    [tokenId, actorUserId, initialStatus, eventReason]
  );

  return {
    tokenId,
    tokenCode,
    tokenNumber: nextSequence,
    tokenDate,
    status: initialStatus,
    priorityLevel,
    priorityRank,
  };
}
