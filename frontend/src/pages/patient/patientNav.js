import {
  Building2,
  CalendarPlus,
  History,
  LayoutDashboard,
  ShieldAlert,
  Ticket,
  UserCog,
} from "lucide-react";

export const PATIENT_NAV_ITEMS = [
  { to: "/patient", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/patient/tokens", label: "My Tokens", icon: Ticket },
  { to: "/patient/departments", label: "Departments", icon: Building2 },
  { to: "/patient/book", label: "Book Appointment", icon: CalendarPlus },
  { to: "/patient/history", label: "Appointment History", icon: History },
  { to: "/patient/profile", label: "My Profile", icon: UserCog },
  { to: "/emergency", label: "Emergency Help", icon: ShieldAlert },
];
