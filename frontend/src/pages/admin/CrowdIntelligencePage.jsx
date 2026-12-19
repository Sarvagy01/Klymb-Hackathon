import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Info,
  RefreshCw,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import AdminLayout from "./AdminLayout";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "../../components/ui";
import { adminService } from "../../services/adminService";
import { getApiErrorMessage } from "../../services/api";
import { useTheme } from "../../context/ThemeContext";
import { useSocket } from "../../context/SocketContext";
import { CROWD_LEVEL_META } from "../../utils/constants";

const HEATMAP_STYLES = {
  LOW: "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25",
  MEDIUM:
    "border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25",
  HIGH: "border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25",
};

export default function CrowdIntelligencePage() {
  const { isDark } = useTheme();
  const socketCtx = useSocket();

  const [heatmap, setHeatmap] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [noShow, setNoShow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [h, p, s, n] = await Promise.all([
        adminService.getCrowdHeatmap(),
        adminService.getRushPrediction(),
        adminService.getStaffSuggestions(),
        adminService.getNoShowAnalysis(),
      ]);
      setHeatmap(h);
      setPrediction(p);
      setSuggestions(s);
      setNoShow(n);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load crowd intelligence data."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!socketCtx?.socket) return undefined;
    const handleCrowd = () => loadAll();
    socketCtx.socket.on("crowd:updated", handleCrowd);
    return () => socketCtx.socket.off("crowd:updated", handleCrowd);
  }, [socketCtx, loadAll]);

  const gridColor = isDark ? "#263449" : "#E2E8F0";
  const axisColor = isDark ? "#94A3B8" : "#64748B";
  const primaryColor = isDark ? "#2DD4BF" : "#0D9488";
  const tooltipBg = isDark ? "#151F30" : "#FFFFFF";
  const tooltipText = isDark ? "#F1F5F9" : "#172B3A";

  return (
    <AdminLayout
      title="Crowd Heatmap & Rush Intelligence"
      subtitle="Live department congestion, transparent statistical rush forecast & no-show insights"
      rightSlot={
        <Button size="sm" variant="outline" leftIcon={RefreshCw} onClick={loadAll}>
          Refresh
        </Button>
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
          <ErrorState title="Could not load data" message={error} onRetry={loadAll} />
        )}

        {!loading && !error && (
          <>
            {/* Crowd Heatmap Grid */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Live Department Crowd Heatmap</CardTitle>
                  <CardDescription>
                    Real queue counts from MySQL classified into Low, Moderate,
                    and High Rush
                  </CardDescription>
                </div>
                <Activity className="h-5 w-5 text-primary" />
              </CardHeader>
              <CardContent>
                {!heatmap?.departments?.length ? (
                  <EmptyState
                    icon={Activity}
                    title="No active departments"
                    description="Departments configured in Admin will appear in this heatmap."
                  />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {heatmap.departments.map((dept) => {
                      const meta =
                        CROWD_LEVEL_META[dept.crowdLevel] ||
                        CROWD_LEVEL_META.LOW;
                      return (
                        <div
                          key={dept.id}
                          className={`rounded-2xl border p-4 space-y-3 ${
                            HEATMAP_STYLES[dept.crowdLevel] || HEATMAP_STYLES.LOW
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-bold tracking-wider uppercase text-muted">
                                {dept.code}
                              </span>
                              <h4 className="text-base font-bold text-main">
                                {dept.name}
                              </h4>
                            </div>
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </div>

                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-lg bg-surface/80 p-2 border border-subtle">
                              <p className="text-[10px] text-muted">Waiting</p>
                              <p className="text-lg font-bold text-main">
                                {dept.waitingCount}
                              </p>
                            </div>
                            <div className="rounded-lg bg-surface/80 p-2 border border-subtle">
                              <p className="text-[10px] text-muted">Doctors</p>
                              <p className="text-lg font-bold text-main">
                                {dept.activeDoctors}
                              </p>
                            </div>
                            <div className="rounded-lg bg-surface/80 p-2 border border-subtle">
                              <p className="text-[10px] text-muted">Est. Load</p>
                              <p className="text-sm font-bold text-primary mt-1">
                                ~{dept.estimatedLoadMinutes}m
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Staff Suggestions */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Smart Staff Allocation Suggestions</CardTitle>
                  <CardDescription>
                    {suggestions?.governanceNote}
                  </CardDescription>
                </div>
                <AlertTriangle className="h-5 w-5 text-amber-500" />
              </CardHeader>
              <CardContent className="space-y-3">
                {!suggestions?.suggestions?.length ? (
                  <p className="text-xs text-muted py-3 text-center">
                    All departments are currently within normal crowd thresholds.
                  </p>
                ) : (
                  suggestions.suggestions.map((s) => (
                    <div
                      key={s.departmentId}
                      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 p-4 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-main">
                            {s.departmentName}
                          </span>
                          <Badge
                            variant={s.severity === "high" ? "danger" : "warning"}
                          >
                            {s.severity.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {s.recommendation}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* Statistical Rush Prediction Chart */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Hourly Rush Forecast</CardTitle>
                  <CardDescription>
                    {prediction?.methodLabel} • Based on{" "}
                    {prediction?.totalObservedVisits ?? 0} historical arrivals
                    (last {prediction?.windowDays ?? 60} days)
                  </CardDescription>
                </div>
                {prediction?.peakHour && (
                  <Badge variant="warning">
                    Peak: {prediction.peakHour.label} (
                    {prediction.peakHour.expectedArrivals}/hr)
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={prediction?.hourlyForecast || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: axisColor, fontSize: 12 }}
                        axisLine={{ stroke: gridColor }}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: gridColor,
                          borderRadius: "12px",
                          color: tooltipText,
                          fontSize: "12px",
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="expectedArrivals"
                        name="Avg Arrivals"
                        stroke={primaryColor}
                        fill={primaryColor}
                        fillOpacity={0.18}
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex items-start gap-2 rounded-xl bg-surface-muted/60 border border-subtle p-3 text-xs text-muted">
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>{prediction?.disclaimer}</span>
                </div>
              </CardContent>
            </Card>

            {/* No-Show Analysis Table */}
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>No-Show Analysis (Last 30 Days)</CardTitle>
                  <CardDescription>
                    Department-wise missed appointment percentages
                  </CardDescription>
                </div>
                <Users className="h-5 w-5 text-primary" />
              </CardHeader>
              {!noShow?.departments?.length ? (
                <EmptyState
                  icon={Users}
                  title="No appointment data yet"
                  description="No-show percentages will populate as appointments are scheduled."
                />
              ) : (
                <Table>
                  <TableHead>
                    <tr>
                      <TableHeaderCell>Department</TableHeaderCell>
                      <TableHeaderCell>Total Appts</TableHeaderCell>
                      <TableHeaderCell>No-shows</TableHeaderCell>
                      <TableHeaderCell>Cancelled</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        No-show Rate
                      </TableHeaderCell>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {noShow.departments.map((d) => (
                      <TableRow key={d.departmentId}>
                        <TableCell className="font-medium text-main">
                          {d.departmentName}
                        </TableCell>
                        <TableCell>{d.totalAppointments}</TableCell>
                        <TableCell>{d.noShowCount}</TableCell>
                        <TableCell className="text-muted">
                          {d.cancelledCount}
                        </TableCell>
                        <TableCell className="text-right">
                          <Badge
                            variant={
                              d.noShowRatePercent >= 20
                                ? "danger"
                                : d.noShowRatePercent >= 10
                                ? "warning"
                                : "success"
                            }
                          >
                            {d.noShowRatePercent}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
