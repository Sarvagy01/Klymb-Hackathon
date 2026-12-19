import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Megaphone,
  Play,
  RefreshCw,
  ShieldAlert,
  Stethoscope,
  Users,
} from "lucide-react";
import DoctorLayout from "./DoctorLayout";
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
  SkeletonCard,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { doctorService } from "../../services/doctorService";
import { queueService } from "../../services/queueService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";
import { useQueueUpdates } from "../../hooks/useQueueUpdates";
import { PRIORITY_META, TOKEN_STATUS_META } from "../../utils/constants";

export default function DoctorDashboard() {
  const { showToast } = useToast();
  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState("available");
  const [updatingAvail, setUpdatingAvail] = useState(false);
  const [busyTokenId, setBusyTokenId] = useState(null);
  const [priorityTarget, setPriorityTarget] = useState(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await doctorService.getMyQueue();
      setBoard(data);
      if (data?.doctor?.availability_status) {
        setAvailability(data.doctor.availability_status);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your consultation queue."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  useQueueUpdates(loadQueue);

  const handleAvailabilityChange = async (nextStatus) => {
    setAvailability(nextStatus);
    setUpdatingAvail(true);
    try {
      await doctorService.updateAvailability(nextStatus);
      showToast({
        title: "Availability updated",
        message: `Queue estimates updated (${nextStatus.replace("_", " ")}).`,
        type: "success",
      });
      loadQueue();
    } catch (err) {
      showToast({
        title: "Update failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setUpdatingAvail(false);
    }
  };

  const runAction = async (tokenId, fn, msg) => {
    setBusyTokenId(tokenId);
    try {
      await fn(tokenId);
      showToast({ title: "Status updated", message: msg, type: "success" });
      loadQueue();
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
  const inConsult = tokens.find((t) => t.status === "in_consultation") || null;
  const called = tokens.find((t) => t.status === "called") || null;
  const nextWaiting = tokens.find((t) => t.status === "waiting") || null;
  const spotlight = inConsult || called || nextWaiting;

  return (
    <DoctorLayout
      title="Doctor Workspace"
      subtitle={board?.department ? `${board.department.name} • Live Queue` : "Consultation & availability controls"}
      rightSlot={
        <div className="flex items-center gap-2">
          <Select
            value={availability}
            disabled={updatingAvail}
            onChange={(e) => handleAvailabilityChange(e.target.value)}
            options={[
              { value: "available", label: "Available" },
              { value: "busy", label: "Busy" },
              { value: "on_break", label: "On Break" },
              { value: "offline", label: "Offline" },
            ]}
            className="w-36"
          />
          <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadQueue}>
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {!loading && error && (
          <ErrorState title="Could not load queue" message={error} onRetry={loadQueue} />
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard
                label="Waiting Patients"
                value={board?.waitingCount ?? 0}
                sublabel={board?.department?.name}
                icon={Users}
              />
              <StatCard
                label="Current Token"
                value={inConsult?.token_code || called?.token_code || "—"}
                sublabel={inConsult ? "In consultation" : called ? "Called" : "Idle"}
                icon={Stethoscope}
              />
              <StatCard
                label="Completed Today"
                value={tokens.filter((t) => t.status === "completed").length}
                sublabel={board?.doctor?.room_number || "Room"}
                icon={CheckCircle2}
              />
            </div>

            {/* Next / Current Patient Spotlight */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>
                    {inConsult
                      ? "Current Consultation"
                      : called
                      ? "Called Patient"
                      : "Next Patient in Queue"}
                  </CardTitle>
                  <CardDescription>
                    Quick actions automatically notify the patient and update wait
                    times
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                {!spotlight ? (
                  <EmptyState
                    icon={Stethoscope}
                    title="Queue is clear"
                    description="No waiting or active patients in your department right now."
                  />
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-subtle bg-primary-soft/20 p-5">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-3xl font-bold text-primary">
                          {spotlight.token_code}
                        </span>
                        <Badge
                          variant={
                            TOKEN_STATUS_META[spotlight.status]?.variant || "info"
                          }
                          dot
                        >
                          {TOKEN_STATUS_META[spotlight.status]?.label}
                        </Badge>
                      </div>
                      <p className="text-base font-semibold text-main mt-1.5">
                        {spotlight.patient_name}
                      </p>
                      {spotlight.accessibility_preference && (
                        <p className="text-xs text-muted mt-0.5">
                          Accessibility: {spotlight.accessibility_preference}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {spotlight.status === "waiting" && (
                        <Button
                          leftIcon={Megaphone}
                          loading={busyTokenId === spotlight.id}
                          onClick={() =>
                            runAction(spotlight.id, queueService.call, `Called ${spotlight.token_code}.`)
                          }
                        >
                          Call Next
                        </Button>
                      )}
                      {spotlight.status === "called" && (
                        <Button
                          leftIcon={Play}
                          loading={busyTokenId === spotlight.id}
                          onClick={() =>
                            runAction(spotlight.id, queueService.start, `Started consultation for ${spotlight.token_code}.`)
                          }
                        >
                          Start Consultation
                        </Button>
                      )}
                      {spotlight.status === "in_consultation" && (
                        <Button
                          leftIcon={CheckCircle2}
                          loading={busyTokenId === spotlight.id}
                          onClick={() =>
                            runAction(spotlight.id, queueService.complete, `Completed ${spotlight.token_code}.`)
                          }
                        >
                          Complete Visit
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Full department queue */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Department Queue Overview</CardTitle>
                  <CardDescription>All tokens in {board?.department?.name} today</CardDescription>
                </div>
              </CardHeader>
              {tokens.length === 0 ? (
                <EmptyState
                  icon={Users}
                  title="No patients queued today"
                  description="Patients checked in by reception will appear here."
                />
              ) : (
                <Table>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Token</TableHeaderCell>
                      <TableHeaderCell>Patient</TableHeaderCell>
                      <TableHeaderCell>Priority</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell className="text-right">Action</TableHeaderCell>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {tokens.map((tok) => {
                      const sMeta = TOKEN_STATUS_META[tok.status] || TOKEN_STATUS_META.booked;
                      const pMeta = PRIORITY_META[tok.priority_level] || PRIORITY_META.normal;
                      return (
                        <TableRow key={tok.id}>
                          <TableCell className="font-bold text-primary">
                            {tok.token_code}
                          </TableCell>
                          <TableCell className="font-medium text-main">
                            {tok.patient_name}
                          </TableCell>
                          <TableCell>
                            <Badge variant={pMeta.variant}>{pMeta.label}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={sMeta.variant} dot>
                              {sMeta.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {tok.status === "waiting" && (
                                <Button
                                  size="sm"
                                  disabled={busyTokenId === tok.id}
                                  onClick={() =>
                                    runAction(tok.id, queueService.call, `Called ${tok.token_code}.`)
                                  }
                                >
                                  Call
                                </Button>
                              )}
                              {tok.status === "called" && (
                                <Button
                                  size="sm"
                                  disabled={busyTokenId === tok.id}
                                  onClick={() =>
                                    runAction(tok.id, queueService.start, `Started ${tok.token_code}.`)
                                  }
                                >
                                  Start
                                </Button>
                              )}
                              {tok.status === "in_consultation" && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  disabled={busyTokenId === tok.id}
                                  onClick={() =>
                                    runAction(tok.id, queueService.complete, `Completed ${tok.token_code}.`)
                                  }
                                >
                                  Complete
                                </Button>
                              )}
                              {!["completed", "cancelled"].includes(tok.status) && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  title="Staff-verified priority override"
                                  onClick={() => setPriorityTarget(tok)}
                                >
                                  <ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                                </Button>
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
          </>
        )}
      </div>

      <PriorityModal
        token={priorityTarget}
        onClose={() => setPriorityTarget(null)}
        onUpdated={loadQueue}
      />
    </DoctorLayout>
  );
}
