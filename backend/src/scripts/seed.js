import bcrypt from "bcryptjs";
import { pool } from "../config/db.js";

const SAMPLE_DEPARTMENTS = [
  {
    name: "General Medicine",
    code: "GEN",
    description: "General OPD consultations, fever, check-ups, and follow-ups.",
    location_wing: "Block A, Ground Floor",
    avg_consultation_minutes: 10,
    low_crowd_max: 5,
    medium_crowd_max: 12,
    noshow_grace_minutes: 15,
    open_time: "08:00:00",
    close_time: "20:00:00",
  },
  {
    name: "Cardiology",
    code: "CAR",
    description: "Heart health consultations and follow-up visits.",
    location_wing: "Block B, 2nd Floor",
    avg_consultation_minutes: 15,
    low_crowd_max: 4,
    medium_crowd_max: 9,
    noshow_grace_minutes: 15,
    open_time: "09:00:00",
    close_time: "18:00:00",
  },
  {
    name: "Orthopedics",
    code: "ORT",
    description: "Bone, joint, spine, and mobility consultations.",
    location_wing: "Block A, 1st Floor",
    avg_consultation_minutes: 12,
    low_crowd_max: 4,
    medium_crowd_max: 10,
    noshow_grace_minutes: 15,
    open_time: "09:00:00",
    close_time: "19:00:00",
  },
  {
    name: "Pediatrics",
    code: "PED",
    description: "Child and adolescent healthcare consultations.",
    location_wing: "Block C, Ground Floor",
    avg_consultation_minutes: 10,
    low_crowd_max: 5,
    medium_crowd_max: 12,
    noshow_grace_minutes: 15,
    open_time: "08:30:00",
    close_time: "19:30:00",
  },
  {
    name: "ENT",
    code: "ENT",
    description: "Ear, nose, and throat outpatient care.",
    location_wing: "Block B, 1st Floor",
    avg_consultation_minutes: 10,
    low_crowd_max: 4,
    medium_crowd_max: 9,
    noshow_grace_minutes: 15,
    open_time: "09:00:00",
    close_time: "17:00:00",
  },
];

async function upsertDepartment(conn, dept) {
  await conn.query(
    `INSERT INTO departments
      (name, code, description, location_wing, avg_consultation_minutes, low_crowd_max, medium_crowd_max, noshow_grace_minutes, open_time, close_time)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       description = VALUES(description),
       location_wing = VALUES(location_wing)`,
    [
      dept.name,
      dept.code,
      dept.description,
      dept.location_wing,
      dept.avg_consultation_minutes,
      dept.low_crowd_max,
      dept.medium_crowd_max,
      dept.noshow_grace_minutes,
      dept.open_time,
      dept.close_time,
    ]
  );

  const [rows] = await conn.query("SELECT id FROM departments WHERE code = ?", [
    dept.code,
  ]);
  return rows[0].id;
}

async function upsertUser(conn, { fullName, email, phone, passwordHash, role }) {
  const [existing] = await conn.query("SELECT id FROM users WHERE email = ?", [
    email,
  ]);
  if (existing.length > 0) return existing[0].id;

  const [result] = await conn.query(
    `INSERT INTO users (full_name, email, phone, password_hash, role, is_active)
     VALUES (?, ?, ?, ?, ?, 1)`,
    [fullName, email, phone, passwordHash, role]
  );
  return result.insertId;
}

async function runSeed() {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const deptIds = {};
    for (const dept of SAMPLE_DEPARTMENTS) {
      deptIds[dept.code] = await upsertDepartment(conn, dept);
    }

    // Demo passwords for college project demonstration only — change before production!
    const adminHash = await bcrypt.hash("Admin@1234", 10);
    const doctorHash = await bcrypt.hash("Doctor@1234", 10);
    const receptionHash = await bcrypt.hash("Reception@1234", 10);
    const patientHash = await bcrypt.hash("Patient@1234", 10);

    // Admin
    await upsertUser(conn, {
      fullName: "Hospital Administrator",
      email: "admin@mediqueue.demo",
      phone: "9000000001",
      passwordHash: adminHash,
      role: "admin",
    });

    // Doctors
    const drOneId = await upsertUser(conn, {
      fullName: "Dr. Ananya Sharma",
      email: "ananya.sharma@mediqueue.demo",
      phone: "9000000002",
      passwordHash: doctorHash,
      role: "doctor",
    });
    await conn.query(
      `INSERT IGNORE INTO doctors (user_id, department_id, specialization, room_number, availability_status, default_slot_minutes)
       VALUES (?, ?, ?, ?, 'available', 15)`,
      [drOneId, deptIds.GEN, "Internal Medicine", "Room 104"]
    );

    const drTwoId = await upsertUser(conn, {
      fullName: "Dr. Rohan Mehta",
      email: "rohan.mehta@mediqueue.demo",
      phone: "9000000003",
      passwordHash: doctorHash,
      role: "doctor",
    });
    await conn.query(
      `INSERT IGNORE INTO doctors (user_id, department_id, specialization, room_number, availability_status, default_slot_minutes)
       VALUES (?, ?, ?, ?, 'available', 15)`,
      [drTwoId, deptIds.CAR, "Cardiology", "Room 208"]
    );

    // Receptionist
    const recepId = await upsertUser(conn, {
      fullName: "Priya Verma",
      email: "reception@mediqueue.demo",
      phone: "9000000004",
      passwordHash: receptionHash,
      role: "receptionist",
    });
    await conn.query(
      `INSERT IGNORE INTO receptionists (user_id, department_id, desk_number)
       VALUES (?, ?, 'Desk A1')`,
      [recepId, deptIds.GEN]
    );

    // Sample Patient
    const patientUserId = await upsertUser(conn, {
      fullName: "Aarav Patel",
      email: "patient@mediqueue.demo",
      phone: "9000000005",
      passwordHash: patientHash,
      role: "patient",
    });
    await conn.query(
      `INSERT IGNORE INTO patients (user_id, gender, data_consent_accepted, data_consent_at)
       VALUES (?, 'male', 1, NOW())`,
      [patientUserId]
    );

    await conn.commit();
    console.log("Seed completed successfully.");
    console.log("Demo accounts (college project testing only):");
    console.log("  Admin:        admin@mediqueue.demo / Admin@1234");
    console.log("  Doctor (GEN): ananya.sharma@mediqueue.demo / Doctor@1234");
    console.log("  Doctor (CAR): rohan.mehta@mediqueue.demo / Doctor@1234");
    console.log("  Receptionist: reception@mediqueue.demo / Reception@1234");
    console.log("  Patient:      patient@mediqueue.demo / Patient@1234");
  } catch (error) {
    await conn.rollback();
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    conn.release();
    await pool.end();
  }
}

runSeed();
