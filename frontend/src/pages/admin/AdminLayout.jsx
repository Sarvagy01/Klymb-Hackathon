import { useNavigate } from "react-router-dom";
import {
  Activity,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Users,
} from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Button } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";

const ADMIN_NAV = [
  { to: "/admin", label: "Analytics Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/crowd", label: "Crowd & Rush Intel", icon: Activity },
  { to: "/admin/departments", label: "Departments", icon: Building2 },
  { to: "/admin/users", label: "Staff & Users", icon: Users },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: ClipboardList },
];

export default function AdminLayout({ title, subtitle, rightSlot, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <DashboardLayout
      navItems={ADMIN_NAV}
      title={title}
      subtitle={subtitle}
      user={user}
      rightSlot={rightSlot}
      sidebarFooter={
        <Button
          variant="ghost"
          size="sm"
          leftIcon={LogOut}
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="w-full justify-start text-muted hover:text-rose-600 dark:hover:text-rose-400"
        >
          Sign Out
        </Button>
      }
    >
      {children}
    </DashboardLayout>
  );
}
