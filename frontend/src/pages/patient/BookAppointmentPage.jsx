import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, Calendar, CheckCircle2, Clock } from "lucide-react";
import PatientLayout from "./PatientLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "../../components/ui";
import { departmentService } from "../../services/departmentService";
import { appointmentService } from "../../services/appointmentService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { formatTime, getTodayDateInput } from "../../utils/formatters";

export default function BookAppointmentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [slotsData, setSlotsData] = useState(null);

  const [departmentId, setDepartmentId] = useState(
    searchParams.get("departmentId") || ""
  );
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState(getTodayDateInput());
  const [selectedSlot, setSelectedSlot] = useState("");
  const [reason, setReason] = useState("");

  const [loadingDepts, setLoadingDepts] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoadingDepts(true);
    departmentService
      .list()
      .then((list) => setDepartments(list))
      .catch((err) => setError(getApiErrorMessage(err, "Unable to load departments.")))
      .finally(() => setLoadingDepts(false));
  }, []);

  useEffect(() => {
    setDoctorId("");
    setSelectedSlot("");
    setSlotsData(null);
    if (!departmentId) {
      setDoctors([]);
      return;
    }
    departmentService
      .getDoctors(departmentId)
      .then((list) => setDoctors(list))
      .catch(() => setDoctors([]));
  }, [departmentId]);

  useEffect(() => {
    setSelectedSlot("");
    if (!departmentId || !date) {
      setSlotsData(null);
      return;
    }

    setLoadingSlots(true);
    setError("");
    departmentService
      .getSlots(departmentId, date, doctorId || undefined)
      .then((res) => setSlotsData(res))
      .catch((err) => {
        setSlotsData(null);
        setError(getApiErrorMessage(err, "Unable to load available time slots."));
      })
      .finally(() => setLoadingSlots(false));
  }, [departmentId, date, doctorId]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!departmentId || !date || !selectedSlot) {
      setError("Please select a department, date, and available time slot.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const appt = await appointmentService.book({
        departmentId: Number(departmentId),
        doctorId: doctorId ? Number(doctorId) : null,
        appointmentDate: date,
        slotStart: selectedSlot,
        bookingReasonShort: reason.trim(),
      });
      showToast({
        title: "Appointment booked!",
        message: appt.token_code
          ? `Token ${appt.token_code} issued for ${appt.department_name} at ${formatTime(appt.slot_start)}.`
          : `Scheduled for ${appt.department_name} at ${formatTime(appt.slot_start)}.`,
        type: "success",
      });
      navigate("/patient/tokens");
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to book appointment."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PatientLayout
      title="Book Appointment"
      subtitle="Choose a department, optional doctor, date, and live available slot"
    >
      <div className="max-w-3xl">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Schedule a Hospital Visit</CardTitle>
              <CardDescription>
                A unique concurrency-safe digital queue token is automatically generated when you confirm your booking.
              </CardDescription>
            </div>
            <Calendar className="h-5 w-5 text-primary" />
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Department"
                  required
                  placeholder={loadingDepts ? "Loading departments..." : "Select department"}
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  disabled={loadingDepts}
                  options={departments.map((d) => ({
                    value: String(d.id),
                    label: `${d.name} (${d.code})`,
                  }))}
                />

                <Select
                  label="Doctor (Optional)"
                  placeholder="Any available doctor"
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  disabled={!departmentId}
                  options={doctors.map((doc) => ({
                    value: String(doc.id),
                    label: `${doc.full_name} — ${doc.specialization}`,
                  }))}
                />
              </div>

              <Input
                label="Appointment Date"
                type="date"
                required
                min={getTodayDateInput()}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />

              {/* Live slot grid */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-main flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-primary" />
                    Available Time Slots
                  </label>
                  {slotsData?.slotMinutes && (
                    <Badge variant="neutral">
                      {slotsData.slotMinutes} min slots
                    </Badge>
                  )}
                </div>

                {!departmentId && (
                  <p className="text-xs text-muted rounded-xl border border-dashed border-subtle p-4 text-center">
                    Select a department above to view available time slots.
                  </p>
                )}

                {departmentId && loadingSlots && (
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="h-9 rounded-lg bg-surface-muted animate-pulse"
                      />
                    ))}
                  </div>
                )}

                {departmentId && !loadingSlots && slotsData?.closed && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 rounded-xl p-4">
                    {slotsData.message}
                  </p>
                )}

                {departmentId &&
                  !loadingSlots &&
                  slotsData &&
                  !slotsData.closed && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {slotsData.slots.map((slot) => {
                        const active = selectedSlot === slot.slotStart;
                        return (
                          <button
                            key={slot.slotStart}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedSlot(slot.slotStart)}
                            className={`h-10 rounded-lg border text-xs font-medium transition ${
                              active
                                ? "bg-primary text-white dark:text-slate-950 border-primary shadow-sm"
                                : slot.available
                                ? "bg-surface border-subtle text-main hover:border-primary hover:bg-primary-soft/40"
                                : "bg-surface-muted/60 border-subtle text-muted/50 cursor-not-allowed line-through"
                            }`}
                          >
                            {formatTime(slot.slotStart)}
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>

              <Input
                label="Short Visit Note (Optional)"
                placeholder="e.g., Routine follow-up, prescription renewal"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={200}
                hint="Avoid entering sensitive medical diagnoses — operational scheduling info only."
              />

              <div className="pt-2 flex items-center justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => navigate("/patient")}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={submitting}
                  disabled={!departmentId || !selectedSlot}
                  leftIcon={CheckCircle2}
                >
                  Confirm Appointment
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </PatientLayout>
  );
}
