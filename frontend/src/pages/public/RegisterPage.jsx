import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, Lock, Mail, Phone, User } from "lucide-react";
import AuthLayout from "../../layouts/AuthLayout";
import { Button, Input, Select } from "../../components/ui";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { getApiErrorMessage } from "../../services/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    gender: "",
    accessibilityPreference: "",
    dataConsentAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!form.dataConsentAccepted) {
      setError("Please accept the operational data consent notice to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        ...form,
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        accessibilityPreference: form.accessibilityPreference.trim(),
      });
      showToast({
        title: "Account created!",
        message: `Welcome to MediQueue, ${user.fullName}.`,
        type: "success",
      });
      navigate("/patient", { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create Patient Account"
      subtitle="Register to book appointments, track digital tokens, and receive live queue updates."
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
          label="Full Name"
          icon={User}
          placeholder="e.g., Aarav Patel"
          value={form.fullName}
          onChange={(e) => updateField("fullName", e.target.value)}
          required
        />

        <Input
          label="Email Address"
          type="email"
          icon={Mail}
          placeholder="you@example.com"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Phone (Optional)"
            type="tel"
            icon={Phone}
            placeholder="9876543210"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
          />
          <Select
            label="Gender (Optional)"
            placeholder="Select"
            value={form.gender}
            onChange={(e) => updateField("gender", e.target.value)}
            options={[
              { value: "male", label: "Male" },
              { value: "female", label: "Female" },
              { value: "other", label: "Other" },
              { value: "prefer_not_to_say", label: "Prefer not to say" },
            ]}
          />
        </div>

        <Input
          label="Password"
          type="password"
          icon={Lock}
          placeholder="Minimum 8 characters"
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          minLength={8}
          required
        />

        <Input
          label="Accessibility Support (Optional)"
          placeholder="e.g., Wheelchair assistance, large text"
          value={form.accessibilityPreference}
          onChange={(e) => updateField("accessibilityPreference", e.target.value)}
          hint="Helps reception assist you smoothly at the desk."
        />

        <label className="flex items-start gap-2.5 text-xs text-muted leading-relaxed cursor-pointer">
          <input
            type="checkbox"
            checked={form.dataConsentAccepted}
            onChange={(e) => updateField("dataConsentAccepted", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-subtle accent-teal-600"
            required
          />
          <span>
            I consent to MediQueue storing my basic contact and queue data for
            appointment and token management. I understand this is not a medical
            diagnosis service.
          </span>
        </label>

        <Button type="submit" loading={submitting} className="w-full" size="lg">
          Create Account
        </Button>

        <p className="text-center text-xs text-muted pt-1">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
