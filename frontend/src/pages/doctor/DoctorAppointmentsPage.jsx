import { useCallback, useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import DoctorLayout from "./DoctorLayout";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { doctorService } from "../../services/doctorService";
import { getApiErrorMessage } from "../../services/api";
import {
  APPOINTMENT_STATUS_META,
  formatDate,
  formatTime,
} from "../../utils/formatters";

export default function DoctorAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await doctorService.getMyAppointments();
      setAppointments(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your appointments."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <DoctorLayout
      title="My Appointments"
      subtitle="Upcoming and historical appointments assigned to you"
    >
      <Card>
        {loading && <SkeletonTable rows={5} cols={5} />}
        {!loading && error && (
          <div className="p-6">
            <ErrorState title="Could not load" message={error} onRetry={load} />
          </div>
        )}
        {!loading && !error && appointments.length === 0 && (
          <EmptyState
            icon={Calendar}
            title="No assigned appointments"
            description="Scheduled bookings assigned to you will appear here."
          />
        )}
        {!loading && !error && appointments.length > 0 && (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Token</TableHeaderCell>
                <TableHeaderCell>Patient</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Slot</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {appointments.map((appt) => {
                const meta =
                  APPOINTMENT_STATUS_META[appt.status] ||
                  APPOINTMENT_STATUS_META.scheduled;
                return (
                  <TableRow key={appt.id}>
                    <TableCell className="font-semibold text-primary">
                      {appt.token_code || "—"}
                    </TableCell>
                    <TableCell>
                      <p className="font-medium text-main">{appt.patient_name}</p>
                      {appt.booking_reason_short && (
                        <p className="text-[11px] text-muted">{appt.booking_reason_short}</p>
                      )}
                    </TableCell>
                    <TableCell>{formatDate(appt.appointment_date)}</TableCell>
                    <TableCell className="text-muted">
                      {formatTime(appt.slot_start)} – {formatTime(appt.slot_end)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </DoctorLayout>
  );
}
