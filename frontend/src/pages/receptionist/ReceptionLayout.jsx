import { useNavigate } from "react-router-dom";
import { Calendar, LayoutDashboard, LogOut, UserPlus } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Button } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";

const RECEPTION_NAV = [
  { to: "/reception", label: "Queue Desk", icon: LayoutDashboard, end: true },
  { to: "/reception/walk-in", label: "Walk-In Registration", icon: UserPlus },
  { to: "/reception/appointments", label: "Appointments", icon: Calendar },
];

export default function ReceptionLayout({ title, subtitle, rightSlot, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <DashboardLayout
      navItems={RECEPTION_NAV}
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
