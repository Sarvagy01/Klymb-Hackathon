import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Search, UserPlus } from "lucide-react";
import ReceptionLayout from "./ReceptionLayout";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from "../../components/ui";
import { departmentService } from "../../services/departmentService";
import { receptionService } from "../../services/receptionService";
import { getApiErrorMessage } from "../../services/api";
import { useToast } from "../../context/ToastContext";

export default function WalkInDeskPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [searching, setSearching] = useState(false);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    gender: "",
    accessibilityPreference: "",
    departmentId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    departmentService.list().then((list) => {
      setDepartments(list);
      if (list.length > 0) {
        setForm((prev) => ({ ...prev, departmentId: String(list[0].id) }));
      }
    });
  }, []);

  const handleSearch = async () => {
    setSearching(true);
    try {
      const results = await receptionService.searchPatients(searchQuery.trim());
      setMatches(results);
    } catch (err) {
      showToast({
        title: "Search failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setSearching(false);
    }
  };

  const selectExistingPatient = (p) => {
    setForm((prev) => ({
      ...prev,
      fullName: p.full_name || "",
      phone: p.phone || "",
      email: p.email?.endsWith("@mediqueue.local") ? "" : p.email || "",
      gender: p.gender || "",
      accessibilityPreference: p.accessibility_preference || "",
    }));
    showToast({
      title: "Patient selected",
      message: `${p.full_name} details loaded into the walk-in form.`,
      type: "info",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = await receptionService.registerWalkInPatient({
        ...form,
        departmentId: Number(form.departmentId),
      });
      showToast({
        title: `Token ${token.tokenCode} Issued`,
        message: `${token.patientName} added to ${token.departmentName} waiting queue.`,
        type: "success",
      });
      navigate("/reception");
    } catch (err) {
      showToast({
        title: "Walk-in failed",
        message: getApiErrorMessage(err),
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ReceptionLayout
      title="Assisted Walk-In Registration"
      subtitle="Search an existing patient or quickly register a new walk-in visit & issue a token"
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Walk-In Patient Form</CardTitle>
              <CardDescription>
                Generates an atomic queue token and places the patient in Waiting
                status immediately.
              </CardDescription>
            </div>
            <UserPlus className="h-5 w-5 text-primary" />
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Patient Full Name"
                  required
                  placeholder="e.g., Suresh Nair"
                  value={form.fullName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, phone: e.target.value }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Email (Optional)"
                  type="email"
                  placeholder="patient@example.com"
                  value={form.email}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, email: e.target.value }))
                  }
                />
                <Select
                  label="Gender (Optional)"
                  placeholder="Select"
                  value={form.gender}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, gender: e.target.value }))
                  }
                  options={[
                    { value: "male", label: "Male" },
                    { value: "female", label: "Female" },
                    { value: "other", label: "Other" },
                    { value: "prefer_not_to_say", label: "Prefer not to say" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Department"
                  required
                  value={form.departmentId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, departmentId: e.target.value }))
                  }
                  options={departments.map((d) => ({
                    value: String(d.id),
                    label: `${d.name} (${d.waiting_count || 0} waiting)`,
                  }))}
                />
                <Input
                  label="Accessibility Support (Optional)"
                  placeholder="e.g., Wheelchair, hearing assistance"
                  value={form.accessibilityPreference}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      accessibilityPreference: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button variant="outline" onClick={() => navigate("/reception")}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  loading={submitting}
                  leftIcon={CheckCircle2}
                >
                  Register & Issue Token
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Patient lookup helper */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Find Existing Patient</CardTitle>
              <CardDescription>Search by name, phone, or email</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                icon={Search}
                placeholder="Name or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                className="flex-1"
              />
              <Button size="md" variant="secondary" loading={searching} onClick={handleSearch}>
                Find
              </Button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {matches.length === 0 ? (
                <p className="text-xs text-muted text-center py-6">
                  Search results will appear here.
                </p>
              ) : (
                matches.map((p) => (
                  <button
                    key={p.patient_id}
                    type="button"
                    onClick={() => selectExistingPatient(p)}
                    className="w-full text-left rounded-xl border border-subtle hover:border-primary/50 hover:bg-surface-muted/50 p-3 transition"
                  >
                    <p className="text-sm font-semibold text-main">
                      {p.full_name}
                    </p>
                    <p className="text-xs text-muted">
                      {p.phone || "No phone"} • {p.email}
                    </p>
                  </button>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </ReceptionLayout>
  );
}
