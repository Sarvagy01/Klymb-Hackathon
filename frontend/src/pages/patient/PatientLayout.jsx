import { useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import DashboardLayout from "../../layouts/DashboardLayout";
import { Button } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { PATIENT_NAV_ITEMS } from "./patientNav";

export default function PatientLayout({ title, subtitle, rightSlot, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <DashboardLayout
      navItems={PATIENT_NAV_ITEMS}
      title={title}
      subtitle={subtitle}
      user={user}
      rightSlot={rightSlot}
      sidebarFooter={
        <Button
          variant="ghost"
          size="sm"
          leftIcon={LogOut}
          onClick={handleLogout}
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
