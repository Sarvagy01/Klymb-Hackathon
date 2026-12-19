import { pool } from "../config/db.js";
import { ApiError } from "../utils/ApiError.js";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function timeToMinutes(timeStr) {
  const [hh, mm] = String(timeStr).split(":").map(Number);
  return hh * 60 + mm;
}

function minutesToTime(totalMinutes) {
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}:${mm}:00`;
}

function computeCrowdLevel(waitingCount, lowMax, medMax) {
  if (waitingCount <= lowMax) return "LOW";
  if (waitingCount <= medMax) return "MEDIUM";
  return "HIGH";
}

export async function listDepartments() {
  const [rows] = await pool.query(
    `SELECT
       d.id, d.name, d.code, d.description, d.location_wing,
       d.avg_consultation_minutes, d.low_crowd_max, d.medium_crowd_max,
       d.noshow_grace_minutes, d.walk_in_enabled, d.open_time, d.close_time,
       d.working_days, d.is_active,
       (SELECT COUNT(*) FROM doctors doc
        JOIN users u ON u.id = doc.user_id
        WHERE doc.department_id = d.id AND u.is_active = 1) AS total_doctors,
       (SELECT COUNT(*) FROM doctors doc
        JOIN users u ON u.id = doc.user_id
        WHERE doc.department_id = d.id AND u.is_active = 1 AND doc.availability_status = 'available') AS available_doctors,
       (SELECT COUNT(*) FROM queue_tokens qt
        WHERE qt.department_id = d.id AND qt.token_date = CURDATE()
          AND qt.status IN ('waiting', 'called')) AS waiting_count
     FROM departments d
     WHERE d.is_active = 1
     ORDER BY d.name ASC`
  );

  return rows.map((row) => ({
    ...row,
    crowd_level: computeCrowdLevel(
      Number(row.waiting_count || 0),
      Number(row.low_crowd_max),
      Number(row.medium_crowd_max)
    ),
  }));
}

export async function getDepartmentById(departmentId) {
  const [rows] = await pool.query(
    `SELECT id, name, code, description, location_wing,
            avg_consultation_minutes, low_crowd_max, medium_crowd_max,
            noshow_grace_minutes, walk_in_enabled, open_time, close_time,
            working_days, is_active
     FROM departments
     WHERE id = ? AND is_active = 1 LIMIT 1`,
    [departmentId]
  );

  if (rows.length === 0) {
    throw new ApiError(404, "Department not found", "DEPARTMENT_NOT_FOUND");
  }

  const doctors = await listDoctorsByDepartment(departmentId);
  return { ...rows[0], doctors };
}

export async function listDoctorsByDepartment(departmentId) {
  const [rows] = await pool.query(
    `SELECT
       doc.id, doc.user_id, doc.department_id, doc.specialization,
       doc.room_number, doc.availability_status, doc.default_slot_minutes,
       u.full_name, u.email
     FROM doctors doc
     JOIN users u ON u.id = doc.user_id
     WHERE doc.department_id = ? AND u.is_active = 1
     ORDER BY u.full_name ASC`,
    [departmentId]
  );
  return rows;
}

export async function getAvailableSlots(departmentId, dateStr, doctorId = null) {
  const [deptRows] = await pool.query(
    `SELECT id, name, open_time, close_time, working_days, avg_consultation_minutes
     FROM departments
     WHERE id = ? AND is_active = 1 LIMIT 1`,
    [departmentId]
  );
  if (deptRows.length === 0) {
    throw new ApiError(404, "Department not found", "DEPARTMENT_NOT_FOUND");
  }

  const dept = deptRows[0];
  const parsedDate = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new ApiError(400, "Invalid appointment date", "INVALID_DATE");
  }

  const dayName = DAY_NAMES[parsedDate.getDay()];
  const workingDays = (dept.working_days || "")
    .split(",")
    .map((d) => d.trim());

  if (!workingDays.includes(dayName)) {
    return {
      departmentId: dept.id,
      date: dateStr,
      closed: true,
      message: `${dept.name} is closed on ${dayName}.`,
      slots: [],
    };
  }

  let slotDuration = Number(dept.avg_consultation_minutes) || 15;
  if (slotDuration < 10) slotDuration = 15;

  if (doctorId) {
    const [docRows] = await pool.query(
      `SELECT id, default_slot_minutes FROM doctors WHERE id = ? AND department_id = ? LIMIT 1`,
      [doctorId, departmentId]
    );
    if (docRows.length === 0) {
      throw new ApiError(404, "Doctor not found in this department", "DOCTOR_NOT_FOUND");
    }
    slotDuration = Number(docRows[0].default_slot_minutes) || slotDuration;
  }

  // Query already booked slots for this date/doctor
  const bookedParams = [departmentId, dateStr];
  let bookedQuery = `
    SELECT slot_start
    FROM appointments
    WHERE department_id = ?
      AND appointment_date = ?
      AND status IN ('scheduled', 'checked_in', 'completed')
  `;
  if (doctorId) {
    bookedQuery += " AND doctor_id = ?";
    bookedParams.push(doctorId);
  }
  const [bookedRows] = await pool.query(bookedQuery, bookedParams);
  const bookedCounts = new Map();
  for (const row of bookedRows) {
    const key = String(row.slot_start).slice(0, 5);
    bookedCounts.set(key, (bookedCounts.get(key) || 0) + 1);
  }

  // Determine slot capacity (1 per specific doctor, or number of active doctors in dept)
  let capacity = 1;
  if (!doctorId) {
    const [capRows] = await pool.query(
      `SELECT COUNT(*) AS cnt
       FROM doctors doc
       JOIN users u ON u.id = doc.user_id
       WHERE doc.department_id = ? AND u.is_active = 1`,
      [departmentId]
    );
    capacity = Math.max(1, Number(capRows[0]?.cnt || 1));
  }

  const openMin = timeToMinutes(dept.open_time);
  const closeMin = timeToMinutes(dept.close_time);
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const isToday = dateStr === todayStr;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const slots = [];
  for (let start = openMin; start + slotDuration <= closeMin; start += slotDuration) {
    const startTime = minutesToTime(start);
    const endTime = minutesToTime(start + slotDuration);
    const hhmm = startTime.slice(0, 5);
    const booked = bookedCounts.get(hhmm) || 0;
    const isPast = isToday && start <= nowMinutes;
    const available = !isPast && booked < capacity;

    slots.push({
      slotStart: startTime,
      slotEnd: endTime,
      label: hhmm,
      available,
      remainingSpots: isPast ? 0 : Math.max(0, capacity - booked),
      reason: isPast ? "past" : booked >= capacity ? "booked" : null,
    });
  }

  return {
    departmentId: dept.id,
    doctorId: doctorId || null,
    date: dateStr,
    slotMinutes: slotDuration,
    closed: false,
    slots,
  };
}
