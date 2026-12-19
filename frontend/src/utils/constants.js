export const THEME_STORAGE_KEY = "mediqueue-theme";

export const ROLES = {
  PATIENT: "patient",
  RECEPTIONIST: "receptionist",
  DOCTOR: "doctor",
  ADMIN: "admin",
};

export const ROLE_LABELS = {
  patient: "Patient",
  receptionist: "Receptionist",
  doctor: "Doctor",
  admin: "Administrator",
};

export const TOKEN_STATUS_META = {
  booked: { label: "Booked", variant: "info" },
  waiting: { label: "Waiting", variant: "warning" },
  called: { label: "Called", variant: "primary" },
  in_consultation: { label: "In Consultation", variant: "indigo" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
  no_show: { label: "No-show", variant: "neutral" },
};

export const CROWD_LEVEL_META = {
  LOW: { label: "Low Crowd", variant: "success" },
  MEDIUM: { label: "Moderate", variant: "warning" },
  HIGH: { label: "High Rush", variant: "danger" },
};

export const PRIORITY_META = {
  normal: { label: "Normal", variant: "neutral" },
  priority: { label: "Priority (Verified)", variant: "warning" },
  urgent_staff_verified: { label: "Urgent (Staff Verified)", variant: "danger" },
};

export const EMERGENCY_HELPLINE_MESSAGE =
  "For life-threatening emergencies, contact India's emergency helpline 112 or local emergency services immediately. Do not delay emergency care while searching for a hospital.";
