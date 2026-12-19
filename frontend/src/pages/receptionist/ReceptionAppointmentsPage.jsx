import { useCallback, useEffect, useState } from "react";
import { Calendar } from "lucide-react";
import ReceptionLayout from "./ReceptionLayout";
import {
  Badge,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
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
import {
  APPOINTMENT_STATUS_META,
  formatDate,
  formatTime,
  getTodayDateInput,
} from "../../utils/formatters";

export default function ReceptionAppointmentsPage() {
  const [date, setDate] = useState(getTodayDateInput());
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await appointmentService.listAll({ date });
      setAppointments(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load appointments."));
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  return (
    <ReceptionLayout
      title="Scheduled Appointments"
      subtitle="View scheduled hospital visits by date"
    >
      <div className="space-y-4">
        <Card>
          <CardContent className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <Input
              label="Filter by Date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="sm:w-56"
            />
            <p className="text-xs text-muted">
              {appointments.length} appointment(s) found
            </p>
          </CardContent>
        </Card>

        <Card>
          {loading && <SkeletonTable rows={5} cols={6} />}
          {!loading && error && (
            <div className="p-6">
              <ErrorState title="Load error" message={error} onRetry={loadAppointments} />
            </div>
          )}
          {!loading && !error && appointments.length === 0 && (
            <EmptyState
              icon={Calendar}
              title="No appointments on this date"
              description="Try choosing a different date above."
            />
          )}
          {!loading && !error && appointments.length > 0 && (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Token</TableHeaderCell>
                  <TableHeaderCell>Patient</TableHeaderCell>
                  <TableHeaderCell>Department</TableHeaderCell>
                  <TableHeaderCell>Doctor</TableHeaderCell>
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
                        <p className="text-[11px] text-muted">{appt.patient_phone || "—"}</p>
                      </TableCell>
                      <TableCell>{appt.department_name}</TableCell>
                      <TableCell className="text-muted">
                        {appt.doctor_name || "Any available"}
                      </TableCell>
                      <TableCell>
                        {formatDate(appt.appointment_date)} • {formatTime(appt.slot_start)}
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
      </div>
    </ReceptionLayout>
  );
}
