import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  LayoutDashboard,
  ShieldAlert,
  Stethoscope,
  Users,
  UserCheck,
  Activity,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import PublicLayout from "../../layouts/PublicLayout";
import { Badge, Button, Card, CardContent } from "../../components/ui";
import api from "../../services/api";
import { EMERGENCY_HELPLINE_MESSAGE } from "../../utils/constants";

const FLOW_STEPS = [
  { num: "01", title: "Register", desc: "Online booking or assisted walk-in" },
  { num: "02", title: "Assess", desc: "Department & priority verified by staff" },
  { num: "03", title: "Queue", desc: "Unique concurrency-safe digital token" },
  { num: "04", title: "Estimate", desc: "Explainable wait-time range updates" },
  { num: "05", title: "Notify", desc: "Real-time Socket.IO alerts & bell feed" },
  { num: "06", title: "Review", desc: "Crowd insights & bottleneck analytics" },
];

const ROLES_OVERVIEW = [
  {
    icon: Users,
    title: "Patient",
    desc: "Book appointments, track your live token & wait range, receive alerts, and find nearby hospitals.",
  },
  {
    icon: UserCheck,
    title: "Receptionist",
    desc: "Register walk-ins, verify details, check patients in, manage queues, and handle no-shows.",
  },
  {
    icon: Stethoscope,
    title: "Doctor",
    desc: "See assigned appointments, call the next patient, update consultation status & availability.",
  },
  {
    icon: LayoutDashboard,
    title: "Admin",
    desc: "Monitor crowd heatmaps, rush patterns, no-show rates, staff allocations, and audit logs.",
  },
];

export default function LandingPage() {
  const [apiStatus, setApiStatus] = useState({ loading: true, online: false, db: false });

  useEffect(() => {
    let active = true;
    api
      .get("/health")
      .then((res) => {
        if (!active) return;
        setApiStatus({
          loading: false,
          online: true,
          db: Boolean(res.data?.data?.database?.connected),
        });
      })
      .catch(() => {
        if (!active) return;
        setApiStatus({ loading: false, online: false, db: false });
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      {/* Emergency helpline bar */}
      <div className="bg-rose-50 dark:bg-rose-950/35 border-b border-rose-200/80 dark:border-rose-900/50 px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center text-xs text-rose-800 dark:text-rose-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>{EMERGENCY_HELPLINE_MESSAGE}</span>
        </div>
      </div>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <Badge variant="primary" dot>
              Smart Hospital Rush Management
            </Badge>
            {!apiStatus.loading && (
              <Badge variant={apiStatus.online ? "success" : "warning"}>
                {apiStatus.online ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    API Online {apiStatus.db ? "• MySQL Connected" : "• DB Pending"}
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    API Offline
                  </>
                )}
              </Badge>
            )}
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-main leading-[1.15]">
            Less waiting. Smarter flow.{" "}
            <span className="text-primary">Better care.</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted leading-relaxed max-w-2xl">
            MediQueue replaces uncertain hospital waiting lines with digital
            tokens, real-time queue visibility, explainable wait-time ranges,
            and crowd intelligence across patients, receptionists, doctors, and
            administrators.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register">
              <Button size="lg" rightIcon={ArrowRight}>
                Get Started
              </Button>
            </Link>
            <Link to="/emergency">
              <Button size="lg" variant="danger" leftIcon={ShieldAlert}>
                Emergency Help
              </Button>
            </Link>
            <Link to="/design-system">
              <Button size="lg" variant="outline">
                UI Preview
              </Button>
            </Link>
          </div>
        </div>

        {/* Connected flow strip */}
        <div className="mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {FLOW_STEPS.map((step) => (
            <Card key={step.num} className="p-4 hover:border-primary/40 transition">
              <span className="text-xs font-bold text-primary tracking-wider">
                {step.num}
              </span>
              <h3 className="text-sm font-semibold text-main mt-1">
                {step.title}
              </h3>
              <p className="text-xs text-muted mt-1 leading-snug">
                {step.desc}
              </p>
            </Card>
          ))}
        </div>
      </section>

      {/* Four roles */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-20">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-main tracking-tight">
              Built around four connected roles
            </h2>
            <p className="text-sm text-muted mt-1">
              Least-privilege screens keep information relevant and actions
              audited.
            </p>
          </div>
          <Activity className="hidden sm:block h-6 w-6 text-primary/70" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {ROLES_OVERVIEW.map((role) => {
            const Icon = role.icon;
            return (
              <Card key={role.title}>
                <CardContent className="space-y-3">
                  <div className="h-10 w-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-main">
                      {role.title}
                    </h3>
                    <p className="text-xs text-muted mt-1.5 leading-relaxed">
                      {role.desc}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </PublicLayout>
  );
}
