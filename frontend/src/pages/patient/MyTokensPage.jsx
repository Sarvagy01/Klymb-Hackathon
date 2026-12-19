import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  Info,
  MapPin,
  Plus,
  RefreshCw,
  Stethoscope,
  Ticket,
  Users,
  XCircle,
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
  Modal,
  Select,
  SkeletonCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { queueService } from "../../services/queueService";
import { departmentService } from "../../services/departmentService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { useQueueUpdates } from "../../hooks/useQueueUpdates";
import { PRIORITY_META, TOKEN_STATUS_META } from "../../utils/constants";
import {
  formatDate,
  formatDateTime,
  formatWaitRange,
} from "../../utils/formatters";

export default function MyTokensPage() {
  const { showToast } = useToast();
  const [activeTokens, setActiveTokens] = useState([]);
  const [history, setHistory] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [walkInOpen, setWalkInOpen] = useState(false);
  const [walkInDeptId, setWalkInDeptId] = useState("");
  const [issuingWalkIn, setIssuingWalkIn] = useState(false);

  const [eventsModal, setEventsModal] = useState({ open: false, tokenCode: "", events: [], loading: false });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [active, hist, depts] = await Promise.all([
        queueService.getMyActiveTokens(),
        queueService.getMyHistory(),
        departmentService.list(),
      ]);
      setActiveTokens(active);
      setHistory(hist);
      setDepartments(depts.filter((d) => d.walk_in_enabled));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your queue tokens."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useQueueUpdates(loadData);

  const handleIssueWalkIn = async () => {
    if (!walkInDeptId) return;
    setIssuingWalkIn(true);
    try {
      const token = await queueService.registerWalkIn({
        departmentId: Number(walkInDeptId),
      });
      showToast({
        title: `Token ${token.tokenCode} issued`,
        message: "You have been added to today's waiting queue.",
        type: "success",
      });
      setWalkInOpen(false);
      setWalkInDeptId("");
      loadData();
    } catch (err) {
      showToast({
        title: "Could not issue token",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setIssuingWalkIn(false);
    }
  };

  const handleCancelToken = async (token) => {
    try {
      await queueService.cancel(token.id, "Cancelled by patient");
      showToast({
        title: `Token ${token.token_code} cancelled`,
        message: "Queue estimates have been updated.",
        type: "success",
      });
      loadData();
    } catch (err) {
      showToast({
        title: "Cancel failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    }
  };

  const openTimeline = async (token) => {
    setEventsModal({ open: true, tokenCode: token.token_code, events: [], loading: true });
    try {
      const events = await queueService.getTokenEvents(token.id);
      setEventsModal({ open: true, tokenCode: token.token_code, events, loading: false });
    } catch {
      setEventsModal((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <PatientLayout
      title="My Queue Tokens"
      subtitle="Live digital token number, queue position & explainable waiting-time estimates"
      rightSlot={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadData}>
            Refresh
          </Button>
          {departments.length > 0 && (
            <Button size="sm" leftIcon={Plus} onClick={() => setWalkInOpen(true)}>
              Walk-In Token
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && error && (
          <ErrorState title="Could not load tokens" message={error} onRetry={loadData} />
        )}

        {!loading && !error && (
          <>
            {activeTokens.length === 0 ? (
              <Card>
                <EmptyState
                  icon={Ticket}
                  title="No active queue tokens"
                  description="Book an appointment to auto-generate a token, or request a walk-in token for an enabled department."
                  action={
                    departments.length > 0 && (
                      <Button size="sm" leftIcon={Plus} onClick={() => setWalkInOpen(true)}>
                        Get Walk-In Token
                      </Button>
                    )
                  }
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {activeTokens.map((tok) => {
                  const statusMeta =
                    TOKEN_STATUS_META[tok.status] || TOKEN_STATUS_META.booked;
                  const priorityMeta =
                    PRIORITY_META[tok.priority_level] || PRIORITY_META.normal;
                  const canCancel = ["booked", "waiting"].includes(tok.status);

                  return (
                    <Card key={tok.id} className="overflow-hidden">
                      <div className="p-5 border-b border-subtle flex items-start justify-between gap-4 bg-primary-soft/25">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            {tok.department_name} • {tok.visit_type.replace("_", " ")}
                          </p>
                          <h3 className="text-3xl font-bold tracking-tight text-primary mt-1">
                            {tok.token_code}
                          </h3>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <Badge variant={statusMeta.variant} dot>
                            {statusMeta.label}
                          </Badge>
                          {tok.priority_level !== "normal" && (
                            <Badge variant={priorityMeta.variant}>
                              {priorityMeta.label}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="rounded-xl bg-surface-muted/60 p-3 border border-subtle">
                            <p className="text-[11px] text-muted">Queue Pos.</p>
                            <p className="text-lg font-bold text-main mt-0.5">
                              {tok.queue_position ? `#${tok.queue_position}` : "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-surface-muted/60 p-3 border border-subtle">
                            <p className="text-[11px] text-muted flex items-center justify-center gap-1">
                              <Users className="h-3 w-3" /> Ahead
                            </p>
                            <p className="text-lg font-bold text-main mt-0.5">
                              {tok.patients_ahead ?? "—"}
                            </p>
                          </div>
                          <div className="rounded-xl bg-surface-muted/60 p-3 border border-subtle">
                            <p className="text-[11px] text-muted flex items-center justify-center gap-1">
                              <Clock className="h-3 w-3" /> Est. Wait
                            </p>
                            <p className="text-sm font-bold text-primary mt-1">
                              {tok.status === "booked"
                                ? "Check in"
                                : formatWaitRange(
                                    tok.estimated_wait_min,
                                    tok.estimated_wait_max
                                  )}
                            </p>
                          </div>
                        </div>

                        {tok.wait_explanation && (
                          <div className="flex items-start gap-2 rounded-xl bg-surface-muted/50 border border-subtle p-3 text-xs text-muted leading-relaxed">
                            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <span>
                              {tok.wait_explanation}{" "}
                              <strong className="text-main">
                                (Estimate only — not guaranteed.)
                              </strong>
                            </span>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="h-3.5 w-3.5 text-primary" />
                            {tok.doctor_name || "Assigned at desk"}
                          </span>
                          {tok.location_wing && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-primary" />
                              {tok.location_wing}
                            </span>
                          )}
                          <span>{formatDate(tok.token_date)}</span>
                        </div>

                        <div className="pt-2 border-t border-subtle flex items-center justify-between gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openTimeline(tok)}
                          >
                            View Timeline
                          </Button>
                          {canCancel && (
                            <Button
                              size="sm"
                              variant="ghost"
                              leftIcon={XCircle}
                              onClick={() => handleCancelToken(tok)}
                              className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              Cancel Token
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Token History */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Token History</CardTitle>
                  <CardDescription>All issued tokens linked to your account</CardDescription>
                </div>
              </CardHeader>
              {history.length === 0 ? (
                <EmptyState
                  icon={Ticket}
                  title="No token history yet"
                  description="Issued tokens will appear here automatically."
                />
              ) : (
                <Table>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Token</TableHeaderCell>
                      <TableHeaderCell>Department</TableHeaderCell>
                      <TableHeaderCell>Type</TableHeaderCell>
                      <TableHeaderCell>Date</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell className="text-right">Log</TableHeaderCell>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {history.map((t) => {
                      const meta = TOKEN_STATUS_META[t.status] || TOKEN_STATUS_META.booked;
                      return (
                        <TableRow key={t.id}>
                          <TableCell className="font-semibold text-primary">
                            {t.token_code}
                          </TableCell>
                          <TableCell>{t.department_name}</TableCell>
                          <TableCell className="capitalize text-muted">
                            {t.visit_type.replace("_", " ")}
                          </TableCell>
                          <TableCell>{formatDate(t.token_date)}</TableCell>
                          <TableCell>
                            <Badge variant={meta.variant} dot>
                              {meta.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => openTimeline(t)}
                            >
                              Events
                            </Button>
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

      {/* Self Walk-In Modal */}
      <Modal
        isOpen={walkInOpen}
        onClose={() => !issuingWalkIn && setWalkInOpen(false)}
        title="Request Walk-In Token"
        description="Only departments with walk-in queue registration enabled appear below."
        footer={
          <>
            <Button variant="outline" onClick={() => setWalkInOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={issuingWalkIn}
              disabled={!walkInDeptId}
              onClick={handleIssueWalkIn}
            >
              Generate Token
            </Button>
          </>
        }
      >
        <Select
          label="Department"
          required
          placeholder="Select department"
          value={walkInDeptId}
          onChange={(e) => setWalkInDeptId(e.target.value)}
          options={departments.map((d) => ({
            value: String(d.id),
            label: `${d.name} (${d.waiting_count || 0} waiting)`,
          }))}
        />
      </Modal>

      {/* Token Events Timeline Modal */}
      <Modal
        isOpen={eventsModal.open}
        onClose={() => setEventsModal({ open: false, tokenCode: "", events: [], loading: false })}
        title={`Token Timeline: ${eventsModal.tokenCode}`}
        description="Audit log of every status transition for this token"
      >
        {eventsModal.loading ? (
          <p className="text-xs text-muted py-4 text-center">Loading events...</p>
        ) : eventsModal.events.length === 0 ? (
          <p className="text-xs text-muted py-4 text-center">No events recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {eventsModal.events.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-subtle bg-surface-muted/40 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-main capitalize">
                    {ev.event_type.replace("_", " ")}
                  </span>
                  <span className="text-muted">{formatDateTime(ev.created_at)}</span>
                </div>
                {ev.reason && <p className="text-muted">{ev.reason}</p>}
                <p className="text-[11px] text-muted">
                  By {ev.actor_name} ({ev.actor_role})
                </p>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </PatientLayout>
  );
}
