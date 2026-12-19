import { useNavigate } from "react-router-dom";
import { LogOut, ShieldCheck, UserCheck, LayoutDashboard } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS } from "../../utils/constants";

export default function RoleDashboardShell({ title, subtitle, nextPhaseNote }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const navItems = [
    { to: `/${user?.role === "receptionist" ? "reception" : user?.role}`, label: "Dashboard", icon: LayoutDashboard, end: true },
  ];

  return (
    <DashboardLayout
      navItems={navItems}
      title={title}
      subtitle={subtitle}
      user={user}
      rightSlot={
        <Button size="sm" variant="outline" leftIcon={LogOut} onClick={handleLogout}>
          Sign Out
        </Button>
      }
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Authenticated Session Verified</CardTitle>
              <CardDescription>
                Loaded directly from Express API + MySQL via JWT authentication.
              </CardDescription>
            </div>
            <Badge variant="primary" dot>
              {ROLE_LABELS[user?.role] || user?.role}
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="rounded-xl bg-surface-muted/60 p-4 border border-subtle">
              <p className="text-xs text-muted">Full Name</p>
              <p className="font-semibold text-main mt-1">{user?.fullName}</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-4 border border-subtle">
              <p className="text-xs text-muted">Email</p>
              <p className="font-semibold text-main mt-1 truncate">{user?.email}</p>
            </div>
            <div className="rounded-xl bg-surface-muted/60 p-4 border border-subtle">
              <p className="text-xs text-muted">RBAC Role</p>
              <p className="font-semibold text-primary mt-1 capitalize flex items-center gap-1.5">
                <UserCheck className="h-4 w-4" />
                {user?.role}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-main">Next Milestone</p>
              <p className="text-xs text-muted mt-1 leading-relaxed">
                {nextPhaseNote}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
