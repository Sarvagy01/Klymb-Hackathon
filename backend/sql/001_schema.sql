-- ============================================================================
-- MediQueue – Smart Hospital Rush Management System
-- Schema Migration 001: Core Normalized Relational Database (MySQL 8 / InnoDB)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS mediqueue_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE mediqueue_db;

-- 1. USERS (Shared authentication identity for all 4 roles)
CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(25) DEFAULT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('patient', 'receptionist', 'doctor', 'admin') NOT NULL DEFAULT 'patient',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role_active (role, is_active)
) ENGINE=InnoDB;

-- 2. DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(10) NOT NULL,
  description VARCHAR(255) DEFAULT NULL,
  location_wing VARCHAR(100) DEFAULT NULL,
  avg_consultation_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 10,
  low_crowd_max SMALLINT UNSIGNED NOT NULL DEFAULT 5,
  medium_crowd_max SMALLINT UNSIGNED NOT NULL DEFAULT 12,
  noshow_grace_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  walk_in_enabled TINYINT(1) NOT NULL DEFAULT 1,
  open_time TIME NOT NULL DEFAULT '08:00:00',
  close_time TIME NOT NULL DEFAULT '20:00:00',
  working_days VARCHAR(60) NOT NULL DEFAULT 'Mon,Tue,Wed,Thu,Fri,Sat',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_departments_name (name),
  UNIQUE KEY uq_departments_code (code)
) ENGINE=InnoDB;

-- 3. PATIENTS (Minimal operational profile — no clinical diagnosis notes)
CREATE TABLE IF NOT EXISTS patients (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  date_of_birth DATE DEFAULT NULL,
  gender ENUM('male', 'female', 'other', 'prefer_not_to_say') DEFAULT NULL,
  emergency_contact_name VARCHAR(120) DEFAULT NULL,
  emergency_contact_phone VARCHAR(25) DEFAULT NULL,
  accessibility_preference VARCHAR(200) DEFAULT NULL,
  data_consent_accepted TINYINT(1) NOT NULL DEFAULT 0,
  data_consent_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_patients_user_id (user_id),
  CONSTRAINT fk_patients_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. DOCTORS
CREATE TABLE IF NOT EXISTS doctors (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  specialization VARCHAR(120) NOT NULL,
  room_number VARCHAR(30) DEFAULT NULL,
  availability_status ENUM('available', 'busy', 'on_break', 'offline') NOT NULL DEFAULT 'available',
  default_slot_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_doctors_user_id (user_id),
  KEY idx_doctors_dept_status (department_id, availability_status),
  CONSTRAINT fk_doctors_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_doctors_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 5. RECEPTIONISTS
CREATE TABLE IF NOT EXISTS receptionists (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED DEFAULT NULL,
  desk_number VARCHAR(30) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_receptionists_user_id (user_id),
  KEY idx_receptionists_dept (department_id),
  CONSTRAINT fk_receptionists_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_receptionists_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 6. APPOINTMENTS
CREATE TABLE IF NOT EXISTS appointments (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED DEFAULT NULL,
  appointment_date DATE NOT NULL,
  slot_start TIME NOT NULL,
  slot_end TIME NOT NULL,
  status ENUM('scheduled', 'checked_in', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'scheduled',
  booking_reason_short VARCHAR(200) DEFAULT NULL,
  created_by_user_id INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appt_dept_date_status (department_id, appointment_date, status),
  KEY idx_appt_doctor_date_slot (doctor_id, appointment_date, slot_start),
  KEY idx_appt_patient_date (patient_id, appointment_date),
  CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appt_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL,
  CONSTRAINT fk_appt_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 7. VISITS (Covers both scheduled appointments and walk-in arrivals)
CREATE TABLE IF NOT EXISTS visits (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  patient_id INT UNSIGNED NOT NULL,
  appointment_id INT UNSIGNED DEFAULT NULL,
  department_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED DEFAULT NULL,
  visit_type ENUM('appointment', 'walk_in') NOT NULL,
  arrived_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_in_at DATETIME DEFAULT NULL,
  consultation_started_at DATETIME DEFAULT NULL,
  consultation_ended_at DATETIME DEFAULT NULL,
  status ENUM('active', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'active',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_visits_appointment_id (appointment_id),
  KEY idx_visits_dept_arrived (department_id, arrived_at),
  KEY idx_visits_patient (patient_id),
  CONSTRAINT fk_visits_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT,
  CONSTRAINT fk_visits_appt FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL,
  CONSTRAINT fk_visits_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_visits_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 8. TOKEN_COUNTERS (Concurrency-safe per-department daily sequence lock)
CREATE TABLE IF NOT EXISTS token_counters (
  department_id INT UNSIGNED NOT NULL,
  counter_date DATE NOT NULL,
  last_sequence INT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (department_id, counter_date),
  CONSTRAINT fk_counter_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. QUEUE_TOKENS
CREATE TABLE IF NOT EXISTS queue_tokens (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_code VARCHAR(24) NOT NULL,
  token_number INT UNSIGNED NOT NULL,
  token_date DATE NOT NULL,
  visit_id INT UNSIGNED NOT NULL,
  patient_id INT UNSIGNED NOT NULL,
  department_id INT UNSIGNED NOT NULL,
  doctor_id INT UNSIGNED DEFAULT NULL,
  priority_level ENUM('normal', 'priority', 'urgent_staff_verified') NOT NULL DEFAULT 'normal',
  priority_rank TINYINT UNSIGNED NOT NULL DEFAULT 3,
  status ENUM('booked', 'waiting', 'called', 'in_consultation', 'completed', 'cancelled', 'no_show') NOT NULL DEFAULT 'booked',
  estimated_wait_min SMALLINT UNSIGNED DEFAULT NULL,
  estimated_wait_max SMALLINT UNSIGNED DEFAULT NULL,
  called_at DATETIME DEFAULT NULL,
  started_at DATETIME DEFAULT NULL,
  completed_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_token_visit (visit_id),
  UNIQUE KEY uq_token_dept_date_num (department_id, token_date, token_number),
  UNIQUE KEY uq_token_dept_date_code (department_id, token_date, token_code),
  KEY idx_queue_order (department_id, token_date, status, priority_rank, token_number),
  KEY idx_queue_patient_date (patient_id, token_date),
  KEY idx_queue_doctor_date (doctor_id, token_date, status),
  CONSTRAINT fk_tokens_visit FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
  CONSTRAINT fk_tokens_patient FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE RESTRICT,
  CONSTRAINT fk_tokens_dept FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE RESTRICT,
  CONSTRAINT fk_tokens_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 10. QUEUE_EVENTS (Immutable lifecycle log for every token transition)
CREATE TABLE IF NOT EXISTS queue_events (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  token_id INT UNSIGNED NOT NULL,
  actor_user_id INT UNSIGNED NOT NULL,
  from_status VARCHAR(32) DEFAULT NULL,
  to_status VARCHAR(32) DEFAULT NULL,
  event_type VARCHAR(40) NOT NULL,
  reason VARCHAR(255) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_events_token_created (token_id, created_at),
  KEY idx_events_type_created (event_type, created_at),
  CONSTRAINT fk_events_token FOREIGN KEY (token_id) REFERENCES queue_tokens(id) ON DELETE CASCADE,
  CONSTRAINT fk_events_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- 11. NOTIFICATIONS (Persisted in MySQL so alerts survive page refresh)
CREATE TABLE IF NOT EXISTS notifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  token_id INT UNSIGNED DEFAULT NULL,
  title VARCHAR(140) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'queue_update', 'called', 'warning', 'system') NOT NULL DEFAULT 'info',
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user_read_created (user_id, is_read, created_at),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_token FOREIGN KEY (token_id) REFERENCES queue_tokens(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. AUDIT_LOGS (Security, admin actions & staff-verified priority overrides)
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id INT UNSIGNED DEFAULT NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id INT UNSIGNED DEFAULT NULL,
  metadata_json TEXT DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;
