export function getTodayDateInput() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return "—";
  const clean = String(dateStr).slice(0, 10);
  const parsed = new Date(`${clean}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return clean;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTime(timeStr) {
  if (!timeStr) return "—";
  const [hhRaw, mmRaw] = String(timeStr).split(":");
  const hh = Number(hhRaw);
  const mm = Number(mmRaw || 0);
  if (Number.isNaN(hh)) return String(timeStr);
  const period = hh >= 12 ? "PM" : "AM";
  const hour12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${hour12}:${String(mm).padStart(2, "0")} ${period}`;
}

export function formatDateTime(isoStr) {
  if (!isoStr) return "—";
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return String(isoStr);
  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatWaitRange(minVal, maxVal) {
  if (minVal == null && maxVal == null) return "Estimating...";
  if (minVal === maxVal || maxVal == null) return `~${minVal} min (est.)`;
  return `${minVal}–${maxVal} min (est.)`;
}

export const APPOINTMENT_STATUS_META = {
  scheduled: { label: "Scheduled", variant: "info" },
  checked_in: { label: "Checked In", variant: "primary" },
  completed: { label: "Completed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "danger" },
  no_show: { label: "No-show", variant: "neutral" },
};
