import { Link } from "react-router-dom";
import { ShieldOff } from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout";
import { Button } from "../../components/ui";
import { getRoleHomePath, useAuth } from "../../context/AuthContext";

export default function UnauthorizedPage() {
  const { user, isAuthenticated } = useAuth();
  const homePath = isAuthenticated ? getRoleHomePath(user?.role) : "/";

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto py-20 px-4 text-center">
        <div className="h-14 w-14 mx-auto rounded-2xl bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mb-4">
          <ShieldOff className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-main">Access Denied</h1>
        <p className="text-sm text-muted mt-2 leading-relaxed">
          Your current account role does not have permission to view this page.
          MediQueue enforces role-based access control on both frontend and
          backend.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link to={homePath}>
            <Button>Go to My Dashboard</Button>
          </Link>
          <Link to="/">
            <Button variant="outline">Back Home</Button>
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
}
