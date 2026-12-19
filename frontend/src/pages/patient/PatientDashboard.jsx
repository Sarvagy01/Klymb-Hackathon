import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Calendar,
  CalendarPlus,
  Clock,
  MapPin,
  ShieldAlert,
  Stethoscope,
  Ticket,
  ArrowRight,
} from "lucide-react";
import PatientLayout from "./PatientLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  SkeletonCard,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { appointmentService } from "../../services/appointmentService";
import { departmentService } from "../../services/departmentService";
import { queueService } from "../../services/queueService";
import { useQueueUpdates } from "../../hooks/useQueueUpdates";
import { getApiErrorMessage } from "../../services/api";
import {
  APPOINTMENT_STATUS_META,
  formatDate,
  formatTime,
  formatWaitRange,
  getTodayDateInput,
} from "../../utils/formatters";
import { CROWD_LEVEL_META, EMERGENCY_HELPLINE_MESSAGE } from "../../utils/constants";

export default function PatientDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [activeTokens, setActiveTokens] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [appts, depts, tokens] = await Promise.all([
        appointmentService.getMyAppointments(),
        departmentService.list(),
        queueService.getMyActiveTokens(),
      ]);
      setAppointments(appts);
      setDepartments(depts);
      setActiveTokens(tokens);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useQueueUpdates(loadData);

  const today = getTodayDateInput();
  const upcomingAppointments = appointments
    .filter(
      (a) =>
        ["scheduled", "checked_in"].includes(a.status) &&
        String(a.appointment_date).slice(0, 10) >= today
    )
    .sort((a, b) =>
      `${a.appointment_date} ${a.slot_start}`.localeCompare(
        `${b.appointment_date} ${b.slot_start}`
      )
    );

  const nextAppt = upcomingAppointments[0] || null;
  const activeToken = activeTokens[0] || null;
  const completedCount = appointments.filter((a) => a.status === "completed").length;
  const recentAppointments = appointments.slice(0, 5);

  return (
    <PatientLayout
      title={`Welcome, ${user?.fullName?.split(" ")[0] || "Patient"}`}
      subtitle="Track appointments, department crowd levels, and live queue status"
      rightSlot={
        <Link to="/patient/book">
          <Button size="sm" leftIcon={CalendarPlus}>
            Book Appointment
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Emergency safety callout */}
        <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                Emergency Assistance
              </p>
              <p className="text-xs text-rose-700/90 dark:text-rose-200/80 mt-0.5">
                {EMERGENCY_HELPLINE_MESSAGE}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/emergency"
              className="inline-flex items-center justify-center h-9 px-3.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-surface text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-xs font-semibold transition"
            >
              Find Hospitals
            </Link>
            <a
              href="tel:112"
              className="inline-flex items-center justify-center h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition"
            >
              Call 112
            </a>
          </div>
        </div>

        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && error && (
          <ErrorState
            title="Could not load dashboard"
            message={error}
            onRetry={loadData}
          />
        )}

        {!loading && !error && (
          <>
            {/* KPI row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard
                label="Upcoming Visits"
                value={upcomingAppointments.length}
                sublabel={nextAppt ? `Next: ${formatDate(nextAppt.appointment_date)}` : "No visits scheduled"}
                icon={Calendar}
              />
              <StatCard
                label="Active Token"
                value={activeToken?.token_code || "—"}
                sublabel={
                  activeToken
                    ? activeToken.status === "booked"
                      ? `Check in at desk (${activeToken.department_code})`
                      : `Pos #${activeToken.queue_position ?? "—"} • ${formatWaitRange(
                          activeToken.estimated_wait_min,
                          activeToken.estimated_wait_max
                        )}`
                    : "No active token today"
                }
                icon={Ticket}
              />
              <StatCard
                label="Completed Visits"
                value={completedCount}
                sublabel="Total recorded history"
                icon={Stethoscope}
              />
              <StatCard
                label="Active Departments"
                value={departments.length}
                sublabel="View live crowd badges"
                icon={Building2}
              />
            </div>

            {/* Upcoming appointment + Quick departments */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <div>
                    <CardTitle>Next Upcoming Appointment</CardTitle>
                    <CardDescription>
                      Your soonest scheduled or checked-in hospital visit
                    </CardDescription>
                  </div>
                  <Link to="/patient/book">
                    <Button size="sm" variant="outline" leftIcon={CalendarPlus}>
                      Book New
                    </Button>
                  </Link>
                </CardHeader>
                <CardContent>
                  {nextAppt ? (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-subtle bg-surface-muted/40 p-5">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge
                            variant={
                              APPOINTMENT_STATUS_META[nextAppt.status]?.variant ||
                              "info"
                            }
                            dot
                          >
                            {APPOINTMENT_STATUS_META[nextAppt.status]?.label ||
                              nextAppt.status}
                          </Badge>
                          <span className="text-xs font-semibold text-primary">
                            {nextAppt.department_code}
                          </span>
                        </div>
                        <h4 className="text-lg font-bold text-main">
                          {nextAppt.department_name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="h-3.5 w-3.5 text-primary" />
                            {nextAppt.doctor_name || "Any available doctor"}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-primary" />
                            {formatDate(nextAppt.appointment_date)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-primary" />
                            {formatTime(nextAppt.slot_start)} –{" "}
                            {formatTime(nextAppt.slot_end)}
                          </span>
                          {nextAppt.location_wing && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              {nextAppt.location_wing}
                            </span>
                          )}
                        </div>
                      </div>
                      <Link to="/patient/history" className="shrink-0">
                        <Button variant="secondary" size="sm" rightIcon={ArrowRight}>
                          View Details
                        </Button>
                      </Link>
                    </div>
                  ) : (
                    <EmptyState
                      icon={Calendar}
                      title="No upcoming appointments"
                      description="Browse departments and book an appointment slot to plan your hospital visit."
                      action={
                        <Link to="/patient/book">
                          <Button size="sm" leftIcon={CalendarPlus}>
                            Book Appointment
                          </Button>
                        </Link>
                      }
                    />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Department Crowd</CardTitle>
                    <CardDescription>Live waiting counts</CardDescription>
                  </div>
                  <Link
                    to="/patient/departments"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    View all
                  </Link>
                </CardHeader>
                <CardContent className="space-y-3">
                  {departments.length === 0 ? (
                    <p className="text-xs text-muted py-4 text-center">
                      No active departments available yet.
                    </p>
                  ) : (
                    departments.slice(0, 5).map((dept) => {
                      const crowd =
                        CROWD_LEVEL_META[dept.crowd_level] ||
                        CROWD_LEVEL_META.LOW;
                      return (
                        <div
                          key={dept.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-subtle p-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-main truncate">
                              {dept.name}
                            </p>
                            <p className="text-[11px] text-muted">
                              {dept.waiting_count || 0} waiting •{" "}
                              {dept.available_doctors || 0} doctor(s) free
                            </p>
                          </div>
                          <Badge variant={crowd.variant}>{crowd.label}</Badge>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recent appointment history */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Recent Appointment History</CardTitle>
                  <CardDescription>Latest bookings fetched from MySQL</CardDescription>
                </div>
                {appointments.length > 0 && (
                  <Link
                    to="/patient/history"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    See all ({appointments.length})
                  </Link>
                )}
              </CardHeader>
              {recentAppointments.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="No appointments yet"
                  description="Once you book a consultation, it will appear here with its live status."
                />
              ) : (
                <Table>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Department</TableHeaderCell>
                      <TableHeaderCell>Doctor</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell>Slot</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {recentAppointments.map((appt) => {
                      const statusMeta =
                        APPOINTMENT_STATUS_META[appt.status] ||
                        APPOINTMENT_STATUS_META.scheduled;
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
                            {formatTime(appt.slot_start)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={statusMeta.variant} dot>
                              {statusMeta.label}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </Card>
          </>
        )}
      </div>
    </PatientLayout>
  );
}
