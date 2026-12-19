import { useState } from "react";
import {
  Activity,
  Bell,
  Clock,
  Home,
  Palette,
  Search,
  Sparkles,
  Ticket,
  Users,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import DashboardLayout from "../../layouts/DashboardLayout";
import ThemeSwitcher from "../../components/layout/ThemeSwitcher";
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
  Input,
  Modal,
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
import { useTheme } from "../../context/ThemeContext";
import { useToast } from "../../context/ToastContext";
import { TOKEN_STATUS_META, CROWD_LEVEL_META } from "../../utils/constants";

// UI specimen data only for Phase 2 component preview (replaced by real MySQL API data in Phases 3–10)
const PREVIEW_QUEUE_ROWS = [
  {
    token: "GEN-014",
    department: "General OPD",
    status: "in_consultation",
    wait: "Now serving",
    crowd: "MEDIUM",
  },
  {
    token: "GEN-015",
    department: "General OPD",
    status: "called",
    wait: "2–5 min (est.)",
    crowd: "MEDIUM",
  },
  {
    token: "CAR-008",
    department: "Cardiology",
    status: "waiting",
    wait: "18–28 min (est.)",
    crowd: "HIGH",
  },
  {
    token: "ORT-004",
    department: "Orthopedics",
    status: "booked",
    wait: "10–15 min (est.)",
    crowd: "LOW",
  },
];

const PREVIEW_CHART_DATA = [
  { dept: "General", waiting: 14 },
  { dept: "Cardio", waiting: 9 },
  { dept: "Ortho", waiting: 6 },
  { dept: "ENT", waiting: 4 },
  { dept: "Pedia", waiting: 11 },
];

const PREVIEW_NAV = [
  { to: "/", label: "Overview Home", icon: Home, end: true },
  { to: "/design-system", label: "Design System", icon: Palette, badge: "P2" },
];

export default function DesignSystemPage() {
  const { isDark, themeMode, resolvedTheme } = useTheme();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [showSkeletons, setShowSkeletons] = useState(false);
  const [deptFilter, setDeptFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredRows = PREVIEW_QUEUE_ROWS.filter((row) => {
    const matchDept = !deptFilter || row.department === deptFilter;
    const matchQuery =
      !searchQuery ||
      row.token.toLowerCase().includes(searchQuery.toLowerCase()) ||
      row.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchDept && matchQuery;
  });

  const gridColor = isDark ? "#263449" : "#E2E8F0";
  const axisColor = isDark ? "#94A3B8" : "#64748B";
  const barColor = isDark ? "#2DD4BF" : "#0D9488";
  const tooltipBg = isDark ? "#151F30" : "#FFFFFF";
  const tooltipText = isDark ? "#F1F5F9" : "#172B3A";

  return (
    <DashboardLayout
      navItems={PREVIEW_NAV}
      title="UI Design System"
      subtitle="Phase 2 component preview • Light, Dark & System theme verification"
      unreadCount={2}
      onNotificationClick={() =>
        showToast({
          title: "Notification center preview",
          message: "Persistent MySQL notifications are wired in Phase 7.",
          type: "info",
        })
      }
      rightSlot={
        <Button
          size="sm"
          variant="outline"
          onClick={() => setModalOpen(true)}
        >
          Open Modal
        </Button>
      }
    >
      <div className="space-y-6">
        {/* Theme switcher showcase */}
        <Card>
          <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold text-main">
                  Theme Engine Preview
                </h2>
                <Badge variant="primary">
                  Mode: {themeMode} ({resolvedTheme})
                </Badge>
              </div>
              <p className="text-xs text-muted mt-1">
                Saved in <code>localStorage</code> with an inline anti-flash
                script in <code>index.html</code>. Sample rows below are UI
                placeholders only until Phase 3 connects MySQL.
              </p>
            </div>
            <ThemeSwitcher variant="segmented" />
          </CardContent>
        </Card>

        {/* KPI cards or Skeletons */}
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-main">
            KPI Stat Cards & Loading Skeletons
          </h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? "Show Cards" : "Preview Skeletons"}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {showSkeletons ? (
            <>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </>
          ) : (
            <>
              <StatCard
                label="Active Tokens"
                value="44"
                sublabel="Sample UI preview"
                trend="+ Live in P5"
                icon={Ticket}
              />
              <StatCard
                label="Patients Waiting"
                value="28"
                sublabel="Across 5 depts"
                icon={Users}
              />
              <StatCard
                label="Est. Wait Range"
                value="15–25m"
                sublabel="Explainable estimate"
                icon={Clock}
              />
              <StatCard
                label="Completed Today"
                value="96"
                sublabel="UI specimen count"
                icon={CheckCircle2}
              />
            </>
          )}
        </div>

        {/* Buttons, Badges & Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <div>
                <CardTitle>Theme-Aware Recharts Preview</CardTitle>
                <CardDescription>
                  Waiting count specimen — real analytics queries start in Phase 10
                </CardDescription>
              </div>
              <Activity className="h-5 w-5 text-primary" />
            </CardHeader>
            <CardContent className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={PREVIEW_CHART_DATA}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis
                    dataKey="dept"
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
                    cursor={{ fill: isDark ? "rgba(45,212,191,0.08)" : "rgba(13,148,136,0.08)" }}
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: gridColor,
                      borderRadius: "12px",
                      color: tooltipText,
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="waiting" fill={barColor} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Controls & Badges</CardTitle>
                <CardDescription>Buttons, toasts & token statuses</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    showToast({
                      title: "Success toast",
                      message: "Token status updated smoothly.",
                      type: "success",
                    })
                  }
                >
                  Primary
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    showToast({
                      title: "Warning toast",
                      message: "Queue load is nearing threshold.",
                      type: "warning",
                    })
                  }
                >
                  Secondary
                </Button>
                <Button size="sm" variant="outline" leftIcon={Bell}>
                  Outline
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    showToast({
                      title: "Error toast",
                      message: "Request failed. Please retry.",
                      type: "error",
                    })
                  }
                >
                  Danger
                </Button>
                <Button size="sm" loading>
                  Loading
                </Button>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted">Token Statuses</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(TOKEN_STATUS_META).map(([key, meta]) => (
                    <Badge key={key} variant={meta.variant} dot>
                      {meta.label}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-muted">Crowd Levels</p>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(CROWD_LEVEL_META).map(([key, meta]) => (
                    <Badge key={key} variant={meta.variant}>
                      {meta.label}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Inputs & Table */}
        <Card>
          <CardHeader className="flex-col sm:flex-row sm:items-center">
            <div>
              <CardTitle>Queue Table & Form Controls</CardTitle>
              <CardDescription>
                Try filtering rows to test both data & empty states
              </CardDescription>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
              <Input
                icon={Search}
                placeholder="Search token or dept..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="sm:w-56"
              />
              <Select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                placeholder="All Departments"
                options={[
                  { value: "General OPD", label: "General OPD" },
                  { value: "Cardiology", label: "Cardiology" },
                  { value: "Orthopedics", label: "Orthopedics" },
                ]}
                className="sm:w-44"
              />
            </div>
          </CardHeader>

          {filteredRows.length === 0 ? (
            <EmptyState
              title="No matching specimen rows"
              description="Clear the search filter to restore the Phase 2 UI preview rows."
              action={
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSearchQuery("");
                    setDeptFilter("");
                  }}
                >
                  Clear Filters
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Token</TableHeaderCell>
                  <TableHeaderCell>Department</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Wait Estimate</TableHeaderCell>
                  <TableHeaderCell>Crowd</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {filteredRows.map((row) => {
                  const statusMeta = TOKEN_STATUS_META[row.status];
                  const crowdMeta = CROWD_LEVEL_META[row.crowd];
                  return (
                    <TableRow key={row.token}>
                      <TableCell className="font-semibold text-primary">
                        {row.token}
                      </TableCell>
                      <TableCell>{row.department}</TableCell>
                      <TableCell>
                        <Badge variant={statusMeta.variant} dot>
                          {statusMeta.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted">{row.wait}</TableCell>
                      <TableCell>
                        <Badge variant={crowdMeta.variant}>
                          {crowdMeta.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>

        {/* Error state specimen */}
        <ErrorState
          title="Error State Component Preview"
          message="Used across dashboards whenever a REST API call or network request fails — never shows fake success messages."
          onRetry={() =>
            showToast({
              title: "Retry triggered",
              message: "In live screens this re-fetches from Express + MySQL.",
              type: "info",
            })
          }
        />
      </div>

      {/* Modal preview */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Accessible Modal Preview"
        description="Supports Escape key closing, backdrop click, and light/dark themes."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                showToast({
                  title: "Action confirmed",
                  message: "Modal dialog closed cleanly.",
                  type: "success",
                });
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Sample Department Name"
            placeholder="e.g., Cardiology OPD"
            hint="Form inputs support labels, hints, errors, and keyboard focus rings."
          />
          <div className="flex items-start gap-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 p-3 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <p>
              All forms in Phases 3–10 will submit strictly to validated backend
              APIs backed by MySQL.
            </p>
          </div>
        </div>
      </Modal>
    </DashboardLayout>
  );
}
