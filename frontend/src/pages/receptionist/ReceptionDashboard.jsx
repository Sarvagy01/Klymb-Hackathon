import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  Megaphone,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Ticket,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import ReceptionLayout from "./ReceptionLayout";
import PriorityModal from "../../components/queue/PriorityModal";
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
  Select,
  SkeletonTable,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { departmentService } from "../../services/departmentService";
import { queueService } from "../../services/queueService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { useQueueUpdates } from "../../hooks/useQueueUpdates";
import {
  CROWD_LEVEL_META,
  PRIORITY_META,
  TOKEN_STATUS_META,
} from "../../utils/constants";
import { formatWaitRange } from "../../utils/formatters";

export default function ReceptionDashboard() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [priorityTarget, setPriorityTarget] = useState(null);
  const [busyTokenId, setBusyTokenId] = useState(null);

  useEffect(() => {
    departmentService
      .list()
      .then((list) => {
        setDepartments(list);
        if (list.length > 0) setSelectedDeptId(String(list[0].id));
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, "Unable to load departments."));
        setLoading(false);
      });
  }, []);

  const loadBoard = useCallback(async () => {
    if (!selectedDeptId) return;
    setLoading(true);
    setError("");
    try {
      const data = await queueService.getDepartmentQueue(selectedDeptId);
      setBoard(data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load department queue."));
    } finally {
      setLoading(false);
    }
  }, [selectedDeptId]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useQueueUpdates(loadBoard, selectedDeptId ? Number(selectedDeptId) : null);

  const runAction = async (tokenId, actionFn, successMsg) => {
    setBusyTokenId(tokenId);
    try {
      await actionFn(tokenId);
      showToast({ title: "Queue updated", message: successMsg, type: "success" });
      loadBoard();
    } catch (err) {
      showToast({
        title: "Action failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setBusyTokenId(null);
    }
  };

  const tokens = board?.tokens || [];
  const bookedCount = tokens.filter((t) => t.status === "booked").length;
  const completedCount = tokens.filter((t) => t.status === "completed").length;
  const crowdMeta =
    CROWD_LEVEL_META[board?.crowdLevel] || CROWD_LEVEL_META.LOW;

  return (
    <ReceptionLayout
      title="Reception Queue Desk"
      subtitle="Check in patients, call tokens, manage no-shows & verified priority"
      rightSlot={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadBoard}>
            Refresh
          </Button>
          <Link to="/reception/walk-in">
            <Button size="sm" leftIcon={UserPlus}>
              New Walk-In
            </Button>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Department selector */}
        <Card>
          <CardContent className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <Select
              label="Active Department Queue"
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              options={departments.map((d) => ({
                value: String(d.id),
                label: `${d.name} (${d.code})`,
              }))}
              className="sm:w-72"
            />
            {board && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">Current Load:</span>
                <Badge variant={crowdMeta.variant}>{crowdMeta.label}</Badge>
              </div>
            )}
          </CardContent>
        </Card>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Waiting / Called"
            value={board?.waitingCount ?? 0}
            sublabel="In live queue"
            icon={Users}
          />
          <StatCard
            label="Awaiting Check-In"
            value={bookedCount}
            sublabel="Scheduled appointments"
            icon={Ticket}
          />
          <StatCard
            label="Completed Today"
            value={completedCount}
            sublabel="Closed visits"
            icon={CheckCircle2}
          />
          <StatCard
            label="Now Serving"
            value={board?.nowServing?.[0]?.token_code || "—"}
            sublabel={board?.nowServing?.[0]?.patient_name || "No active token"}
            icon={Megaphone}
          />
        </div>

        {/* Queue table */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                {board?.department?.name || "Department"} Live Queue
              </CardTitle>
              <CardDescription>
                Ordered by active status, staff-verified priority, and token
                sequence
              </CardDescription>
            </div>
          </CardHeader>

          {loading && <SkeletonTable rows={5} cols={6} />}

          {!loading && error && (
            <div className="p-6">
              <ErrorState
                title="Unable to load queue"
                message={error}
                onRetry={loadBoard}
              />
            </div>
          )}

          {!loading && !error && tokens.length === 0 && (
            <EmptyState
              icon={Ticket}
              title="No tokens for today"
              description="Register a walk-in patient or check in scheduled appointments."
              action={
                <Link to="/reception/walk-in">
                  <Button size="sm" leftIcon={UserPlus}>
                    Register Walk-In
                  </Button>
                </Link>
              }
            />
          )}

          {!loading && !error && tokens.length > 0 && (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Token</TableHeaderCell>
                  <TableHeaderCell>Patient</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Est. Wait</TableHeaderCell>
                  <TableHeaderCell className="text-right">Actions</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {tokens.map((tok) => {
                  const statusMeta =
                    TOKEN_STATUS_META[tok.status] || TOKEN_STATUS_META.booked;
                  const priorityMeta =
                    PRIORITY_META[tok.priority_level] || PRIORITY_META.normal;
                  const busy = busyTokenId === tok.id;

                  return (
                    <TableRow key={tok.id}>
                      <TableCell>
                        <p className="font-bold text-primary">{tok.token_code}</p>
                        <p className="text-[11px] text-muted capitalize">
                          {tok.visit_type.replace("_", " ")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-main">{tok.patient_name}</p>
                        <p className="text-[11px] text-muted">
                          {tok.patient_phone || "No phone"}
                          {tok.accessibility_preference
                            ? ` • ${tok.accessibility_preference}`
                            : ""}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant={priorityMeta.variant}>
                          {priorityMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted">
                        {["waiting", "called"].includes(tok.status)
                          ? formatWaitRange(
                              tok.estimated_wait_min,
                              tok.estimated_wait_max
                            )
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {tok.status === "booked" && (
                            <Button
                              size="sm"
                              loading={busy}
                              onClick={() =>
                                runAction(tok.id, queueService.checkIn, `${tok.token_code} checked in.`)
                              }
                            >
                              Check In
                            </Button>
                          )}
                          {tok.status === "waiting" && (
                            <Button
                              size="sm"
                              loading={busy}
                              onClick={() =>
                                runAction(tok.id, queueService.call, `${tok.token_code} called.`)
                              }
                            >
                              Call
                            </Button>
                          )}
                          {tok.status === "in_consultation" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              loading={busy}
                              onClick={() =>
                                runAction(tok.id, queueService.complete, `${tok.token_code} completed.`)
                              }
                            >
                              Complete
                            </Button>
                          )}
                          {["waiting", "called"].includes(tok.status) && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  tok.id,
                                  (id) => queueService.markNoShow(id, "Marked absent at desk"),
                                  `${tok.token_code} marked no-show.`
                                )
                              }
                            >
                              No-show
                            </Button>
                          )}
                          {tok.status === "no_show" && (
                            <Button
                              size="sm"
                              variant="outline"
                              leftIcon={RotateCcw}
                              disabled={busy}
                              onClick={() =>
                                runAction(
                                  tok.id,
                                  (id) => queueService.requeue(id, "Patient arrived after grace period"),
                                  `${tok.token_code} re-queued.`
                                )
                              }
                            >
                              Re-queue
                            </Button>
                          )}
                          {!["completed", "cancelled"].includes(tok.status) && (
                            <>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Staff-verified priority override"
                                onClick={() => setPriorityTarget(tok)}
                              >
                                <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                title="Cancel token"
                                disabled={busy}
                                onClick={() =>
                                  runAction(
                                    tok.id,
                                    (id) => queueService.cancel(id, "Cancelled at reception desk"),
                                    `${tok.token_code} cancelled.`
                                  )
                                }
                              >
                                <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      <PriorityModal
        token={priorityTarget}
        onClose={() => setPriorityTarget(null)}
        onUpdated={loadBoard}
      />
    </ReceptionLayout>
  );
}
