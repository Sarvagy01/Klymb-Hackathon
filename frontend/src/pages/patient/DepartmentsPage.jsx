import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CalendarPlus,
  Clock,
  MapPin,
  Stethoscope,
  Users,
} from "lucide-react";
import PatientLayout from "./PatientLayout";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  SkeletonCard,
} from "../../components/ui";
import { departmentService } from "../../services/departmentService";
import { getApiErrorMessage } from "../../services/api";
import { formatTime } from "../../utils/formatters";
import { CROWD_LEVEL_META } from "../../utils/constants";

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [doctorsMap, setDoctorsMap] = useState({});
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await departmentService.list();
      setDepartments(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load hospital departments."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const toggleDoctors = async (deptId) => {
    if (expandedId === deptId) {
      setExpandedId(null);
      return;
    }
    setExpandedId(deptId);
    if (!doctorsMap[deptId]) {
      try {
        const docs = await departmentService.getDoctors(deptId);
        setDoctorsMap((prev) => ({ ...prev, [deptId]: docs }));
      } catch {
        setDoctorsMap((prev) => ({ ...prev, [deptId]: [] }));
      }
    }
  };

  return (
    <PatientLayout
      title="Departments & Doctors"
      subtitle="Browse hospital departments, operating hours, crowd levels & available doctors"
    >
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      )}

      {!loading && error && (
        <ErrorState
          title="Could not load departments"
          message={error}
          onRetry={loadDepartments}
        />
      )}

      {!loading && !error && departments.length === 0 && (
        <EmptyState
          icon={Building2}
          title="No departments found"
          description="Departments will appear here once configured by hospital administration."
        />
      )}

      {!loading && !error && departments.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {departments.map((dept) => {
            const crowd =
              CROWD_LEVEL_META[dept.crowd_level] || CROWD_LEVEL_META.LOW;
            const isExpanded = expandedId === dept.id;
            const docs = doctorsMap[dept.id];

            return (
              <Card key={dept.id} className="flex flex-col">
                <CardContent className="flex-1 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-primary tracking-wider uppercase">
                        {dept.code}
                      </span>
                      <h3 className="text-lg font-bold text-main mt-0.5">
                        {dept.name}
                      </h3>
                    </div>
                    <Badge variant={crowd.variant}>{crowd.label}</Badge>
                  </div>

                  {dept.description && (
                    <p className="text-xs text-muted leading-relaxed">
                      {dept.description}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2.5 text-xs text-muted">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate">
                        {dept.location_wing || "Main Building"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>
                        {formatTime(dept.open_time)} –{" "}
                        {formatTime(dept.close_time)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>{dept.waiting_count || 0} currently waiting</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span>
                        {dept.available_doctors || 0} / {dept.total_doctors || 0}{" "}
                        available
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-subtle flex items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleDoctors(dept.id)}
                    >
                      {isExpanded ? "Hide Doctors" : "View Doctors"}
                    </Button>
                    <Link to={`/patient/book?departmentId=${dept.id}`}>
                      <Button size="sm" leftIcon={CalendarPlus}>
                        Book Slot
                      </Button>
                    </Link>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 space-y-2">
                      {!docs && (
                        <p className="text-xs text-muted">Loading doctors...</p>
                      )}
                      {docs && docs.length === 0 && (
                        <p className="text-xs text-muted">
                          No doctors assigned to this department yet.
                        </p>
                      )}
                      {docs &&
                        docs.map((doc) => (
                          <div
                            key={doc.id}
                            className="flex items-center justify-between rounded-xl border border-subtle bg-surface-muted/40 px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-main">
                                {doc.full_name}
                              </p>
                              <p className="text-muted">
                                {doc.specialization}
                                {doc.room_number ? ` • ${doc.room_number}` : ""}
                              </p>
                            </div>
                            <Badge
                              variant={
                                doc.availability_status === "available"
                                  ? "success"
                                  : doc.availability_status === "busy"
                                  ? "warning"
                                  : "neutral"
                              }
                              dot
                            >
                              {doc.availability_status.replace("_", " ")}
                            </Badge>
                          </div>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </PatientLayout>
  );
}
