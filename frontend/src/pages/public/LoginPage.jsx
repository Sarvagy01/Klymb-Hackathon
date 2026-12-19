import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertTriangle, Lock, Mail } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { Button, Input } from "../../components/ui";
import { getRoleHomePath, useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../services/api";

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login({ email: email.trim(), password });
      showToast({
        title: `Welcome back, ${user.fullName}`,
        message: `Signed in as ${user.role}.`,
        type: "success",
      });

      const fromPath = location.state?.from?.pathname;
      const target = fromPath || getRoleHomePath(user.role);
      navigate(target, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to sign in. Please check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign in to MediQueue"
      subtitle="Access your patient, receptionist, doctor, or admin workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-300"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <Button type="submit" loading={submitting} className="w-full" size="lg">
          Sign In
        </Button>

        <p className="text-center text-xs text-muted pt-1">
          New patient?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline"
          >
            Create an account
          </Link>
        </p>

        <div className="rounded-xl bg-surface-muted/70 border border-subtle p-3 text-[11px] text-muted space-y-1">
          <p className="font-semibold text-main">Seeded Demo Accounts (after db:seed):</p>
          <p>Patient: <code>patient@mediqueue.demo</code> / <code>Patient@1234</code></p>
          <p>Reception: <code>reception@mediqueue.demo</code> / <code>Reception@1234</code></p>
          <p>Doctor: <code>ananya.sharma@mediqueue.demo</code> / <code>Doctor@1234</code></p>
          <p>Admin: <code>admin@mediqueue.demo</code> / <code>Admin@1234</code></p>
        </div>
      </form>
    </AuthLayout>
  );
}
