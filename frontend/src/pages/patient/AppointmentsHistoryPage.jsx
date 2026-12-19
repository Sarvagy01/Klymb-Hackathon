import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, CalendarPlus, XCircle } from "lucide-react";
import PatientLayout from "./PatientLayout";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { appointmentService } from "../../services/appointmentService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  APPOINTMENT_STATUS_META,
  formatDate,
  formatTime,
} from "../../utils/formatters";

export default function AppointmentsHistoryPage() {
  const { showToast } = useToast();
  const [appointments, setAppointments] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await appointmentService.getMyAppointments();
      setAppointments(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load appointment history."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await appointmentService.cancel(cancelTarget.id, cancelReason.trim());
      showToast({
        title: "Appointment cancelled",
        message: "Your slot has been released.",
        type: "success",
      });
      setCancelTarget(null);
      setCancelReason("");
      loadAppointments();
    } catch (err) {
      showToast({
        title: "Cancel failed",
        message: getApiErrorMessage(err, "Unable to cancel appointment."),
        type: "error",
      });
    } finally {
      setCancelling(false);
    }
  };

  const filtered = appointments.filter((a) => {
    if (filter === "upcoming") return ["scheduled", "checked_in"].includes(a.status);
    if (filter === "past") return ["completed", "cancelled", "no_show"].includes(a.status);
    return true;
  });

  return (
    <PatientLayout
      title="Appointment History"
      subtitle="View your upcoming bookings, past consultations, and cancellations"
      rightSlot={
        <Link to="/patient/book">
          <Button size="sm" leftIcon={CalendarPlus}>
            Book Appointment
          </Button>
        </Link>
      }
    >
      <div className="space-y-4">
        <div className="inline-flex rounded-xl border border-subtle bg-surface-muted p-1 gap-1">
          {[
            { id: "all", label: "All" },
            { id: "upcoming", label: "Upcoming" },
            { id: "past", label: "Past / Closed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                filter === tab.id
                  ? "bg-surface text-main shadow-sm"
                  : "text-muted hover:text-main"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Card>
          {loading && <SkeletonTable rows={5} cols={6} />}

          {!loading && error && (
            <div className="p-6">
              <ErrorState
                title="Could not load appointments"
                message={error}
                onRetry={loadAppointments}
              />
            </div>
          )}

          {!loading && !error && filtered.length === 0 && (
            <EmptyState
              icon={Calendar}
              title="No appointments in this view"
              description="Book a consultation to see your appointment schedule and digital tokens."
              action={
                <Link to="/patient/book">
                  <Button size="sm" leftIcon={CalendarPlus}>
                    Book Appointment
                  </Button>
                </Link>
              }
            />
          )}

          {!loading && !error && filtered.length > 0 && (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Department</TableHeaderCell>
                  <TableHeaderCell>Doctor</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Time Slot</TableHeaderCell>
                  <TableHeaderCell>Token</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell className="text-right">Action</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {filtered.map((appt) => {
                  const statusMeta =
                    APPOINTMENT_STATUS_META[appt.status] ||
                    APPOINTMENT_STATUS_META.scheduled;
                  const canCancel = ["scheduled", "checked_in"].includes(appt.status);

                  return (
                    <TableRow key={appt.id}>
                      <TableCell className="font-medium">
                        {appt.department_name}
                      </TableCell>
                      <TableCell className="text-muted">
                        {appt.doctor_name || "Any available"}
                      </TableCell>
                      <TableCell>{formatDate(appt.appointment_date)}</TableCell>
                      <TableCell className="text-muted">
                        {formatTime(appt.slot_start)} – {formatTime(appt.slot_end)}
                      </TableCell>
                      <TableCell className="font-semibold text-primary">
                        {appt.token_code || "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canCancel ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            leftIcon={XCircle}
                            onClick={() => setCancelTarget(appt)}
                            className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          >
                            Cancel
                          </Button>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => {
          if (!cancelling) {
            setCancelTarget(null);
            setCancelReason("");
          }
        }}
        title="Cancel Appointment"
        description={
          cancelTarget
            ? `Cancel ${cancelTarget.department_name} on ${formatDate(
                cancelTarget.appointment_date
              )} at ${formatTime(cancelTarget.slot_start)}?`
            : ""
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={cancelling}
              onClick={() => {
                setCancelTarget(null);
                setCancelReason("");
              }}
            >
              Keep Booking
            </Button>
            <Button
              variant="danger"
              loading={cancelling}
              onClick={handleConfirmCancel}
            >
              Confirm Cancel
            </Button>
          </>
        }
      >
        <Input
          label="Reason (Optional)"
          placeholder="e.g., Rescheduling to next week"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </Modal>
    </PatientLayout>
  );
}
