import {
  Activity,
  ArrowRight,
  Bot,
  Camera,
  Car,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { useHealth } from "../context/HealthContext";
import { MainLayout } from "../layouts/MainLayout";
import { API_BASE_URL } from "../services/api";
import { formatTimestamp } from "../utils/formatters";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Discover & Transparent Quote",
    description:
      "Browse verified vehicles with clear daily rates and backend-calculated taxes and fees before confirming.",
  },
  {
    step: "02",
    title: "Pre-Rental Condition Passport",
    description:
      "Capture and store baseline 'Before' inspection photographs across standard vehicle angles at pickup.",
  },
  {
    step: "03",
    title: "Protected Trip & AI Assistant",
    description:
      "Get vehicle recommendations and trip support backed by graceful server-side AI fallback.",
  },
  {
    step: "04",
    title: "Post-Rental Comparison & Review",
    description:
      "AI compares 'After' images to flag potential damage observations for mandatory human admin review.",
  },
];

const ARCHITECTURE_PILLARS = [
  {
    icon: Car,
    title: "Transparent Fleet & Pricing",
    description:
      "Verified availability checks and server-calculated rental pricing before booking confirmation.",
  },
  {
    icon: Camera,
    title: "AI Vehicle Condition Passport",
    description:
      "Separate before-and-after inspection photos documented for every booking to protect both drivers and owners.",
  },
  {
    icon: UserCheck,
    title: "Human-Reviewed Damage Claims",
    description:
      "AI highlights potential damage observations only; administrators must review and decide every claim.",
  },
  {
    icon: Bot,
    title: "Intelligent Rental Assistant",
    description:
      "Isolated server-side Gemini AI integration with graceful fallback when AI services are offline.",
  },
];

const MODULE_ROADMAP = [
  { id: 1, name: "Project Foundation & Architecture", state: "Completed" },
  { id: 2, name: "Customer Frontend & User Interface", state: "Completed" },
  { id: 3, name: "Vehicle Management & Discovery", state: "Completed" },
  { id: 4, name: "Booking & Rental Management", state: "Completed" },
  { id: 5, name: "AI Vehicle Condition Passport", state: "Completed" },
  { id: 6, name: "AI Rental Assistant & Recommendations", state: "Completed" },
  { id: 7, name: "Admin Dashboard & Integration", state: "Completed" },
  { id: 8, name: "Testing, Deployment & Docs", state: "Completed" },
];

export function HomePage() {
  const { status, healthData, errorMessage, lastChecked, recheck } =
    useHealth();

  const isHealthy = status === "healthy";
  const isChecking = status === "checking";

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Hero Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_3px_0_rgb(16_24_40/0.06)] sm:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-5">
              <StatusBadge tone="info">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                RentSure AI · Condition-Protected Rentals
              </StatusBadge>
              <h1 className="text-3xl font-bold tracking-tight text-[#101828] sm:text-4xl">
                Smart Rentals.{" "}
                <span className="text-[#2563EB]">Transparent Protection.</span>
              </h1>
              <p className="text-base leading-relaxed text-[#64748B]">
                RentSure AI combines transparent vehicle booking with an{" "}
                <span className="font-medium text-[#101828]">
                  AI Vehicle Condition Passport
                </span>{" "}
                that records pre-rental and post-rental condition photos while
                keeping final damage decisions under human administrator review.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/vehicles"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
                >
                  Browse Available Fleet
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/condition-passport"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#101828] transition-colors hover:bg-slate-50"
                >
                  Inspect Condition Passport
                </Link>
              </div>
            </div>

            {/* Live Backend Connection Card */}
            <div className="flex flex-col items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 lg:min-w-[290px]">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                <Activity className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                Live Backend Connection
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold text-[#101828]">
                  {isHealthy
                    ? "Operational"
                    : isChecking
                      ? "Connecting..."
                      : "Unavailable"}
                </span>
                <StatusBadge
                  tone={isHealthy ? "success" : isChecking ? "info" : "danger"}
                >
                  {isHealthy ? "200 OK" : isChecking ? "Checking" : "Error"}
                </StatusBadge>
              </div>
              <p className="text-xs text-[#64748B]">
                Endpoint:{" "}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] text-[#101828]">
                  {API_BASE_URL}/health
                </code>
              </p>
              <Button
                onClick={recheck}
                loading={isChecking}
                size="sm"
                className="w-full sm:w-auto"
              >
                {!isChecking && (
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                )}
                {isChecking ? "Checking Health..." : "Re-check Backend Health"}
              </Button>
            </div>
          </div>
        </section>

        {/* System Diagnostics */}
        <section className="grid gap-6 md:grid-cols-3">
          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Flask REST API
                </p>
                <p className="mt-2 text-xl font-bold text-[#101828]">
                  {isHealthy
                    ? `v${healthData?.version || "0.1.0"}`
                    : isChecking
                      ? "Verifying..."
                      : "Unreachable"}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-2.5 text-[#2563EB]">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-sm text-[#64748B]">
              {isHealthy
                ? "CORS-enabled REST API responding cleanly."
                : errorMessage || "Awaiting response from Flask backend."}
            </p>
            <p className="mt-2 text-xs text-[#64748B]">
              Last checked: {formatTimestamp(lastChecked)}
            </p>
          </Card>

          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Database Layer
                </p>
                <p className="mt-2 text-xl font-bold text-[#101828]">
                  {healthData?.database?.status === "connected"
                    ? `${healthData.database.dialect?.toUpperCase()} (${healthData.database.tables_count} tables)`
                    : isChecking
                      ? "Checking..."
                      : "Disconnected"}
                </p>
              </div>
              <div className="rounded-xl bg-cyan-50 p-2.5 text-[#06B6D4]">
                <Database className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-sm text-[#64748B]">
              SQLAlchemy ORM schema initialized for Users, Vehicles, Bookings,
              Payments, Inspections, Damage Reports, Chat, and Notifications.
            </p>
          </Card>

          <Card>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  AI Service Boundary
                </p>
                <p className="mt-2 text-xl font-bold text-[#101828]">
                  {healthData?.ai_service
                    ? healthData.ai_service.configured
                      ? "Gemini Configured"
                      : "Fallback Ready"
                    : isChecking
                      ? "Checking..."
                      : "Unknown"}
                </p>
              </div>
              <div className="rounded-xl bg-slate-100 p-2.5 text-[#101828]">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-3 text-sm text-[#64748B]">
              {healthData?.ai_service?.configured
                ? `Server-side model ${healthData.ai_service.model} configured.`
                : "API keys remain server-only; graceful fallback active until GEMINI_API_KEY is supplied."}
            </p>
          </Card>
        </section>

        {/* How RentSure AI Works */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#101828]">
              How RentSure AI Protects Every Rental
            </h2>
            <p className="text-sm text-[#64748B]">
              A four-step transparent workflow connecting customers, fleet
              managers, and AI inspection assistance.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <Card key={item.step} className="p-5">
                <span className="inline-flex rounded-lg bg-[#101828] px-2.5 py-1 text-xs font-bold text-[#06B6D4]">
                  Step {item.step}
                </span>
                <h3 className="mt-3 text-sm font-semibold text-[#101828]">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                  {item.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Core Platform Pillars */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-[#101828]">
              Platform Architecture Pillars
            </h2>
            <p className="text-sm text-[#64748B]">
              Designed around transparent pricing, before-and-after condition
              evidence, and human-in-the-loop governance.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="p-5">
                  <div className="mb-3 inline-flex rounded-xl bg-slate-100 p-2.5 text-[#101828]">
                    <Icon className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#101828]">
                    {pillar.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
                    {pillar.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Development Roadmap */}
        <section>
          <Card>
            <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-semibold text-[#101828]">
                  Modular Development Roadmap
                </h2>
                <p className="text-sm text-[#64748B]">
                  All 8 platform modules completed and verified across customer,
                  Condition Passport, AI assistant, and admin workflows.
                </p>
              </div>
              <StatusBadge tone="success">Modules 1–8 Complete</StatusBadge>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MODULE_ROADMAP.map((mod) => {
                const isCompleted = mod.state === "Completed";
                const isActive = mod.state === "Active";
                return (
                  <div
                    key={mod.id}
                    className={`rounded-xl border p-3.5 ${
                      isActive
                        ? "border-[#2563EB]/40 bg-blue-50/40"
                        : isCompleted
                          ? "border-emerald-200 bg-emerald-50/30"
                          : "border-slate-200 bg-[#F8FAFC]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#64748B]">
                        Module {mod.id}
                      </span>
                      {isCompleted ? (
                        <StatusBadge tone="success">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </StatusBadge>
                      ) : isActive ? (
                        <StatusBadge tone="info">Active</StatusBadge>
                      ) : (
                        <StatusBadge tone="neutral">Planned</StatusBadge>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium text-[#101828]">
                      {mod.name}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>
        </section>
      </div>
    </MainLayout>
  );
}
