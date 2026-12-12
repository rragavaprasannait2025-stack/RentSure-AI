import { useState } from "react";
import {
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  FileSearch,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Card } from "../components/common/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { MainLayout } from "../layouts/MainLayout";

const INSPECTION_ANGLES = [
  {
    key: "front",
    label: "Front Bumper & Grille",
    beforeNote: "Baseline pre-rental capture slot (before stage).",
    afterNote: "Return post-rental comparison slot (after stage).",
  },
  {
    key: "rear",
    label: "Rear Bumper & Trunk",
    beforeNote: "Baseline rear condition photograph stored separately.",
    afterNote: "Post-rental rear capture aligned to baseline angle.",
  },
  {
    key: "left_side",
    label: "Driver Side Panels",
    beforeNote: "Pre-rental left doors, mirrors, and wheel arches.",
    afterNote: "Post-rental left profile checked for surface changes.",
  },
  {
    key: "right_side",
    label: "Passenger Side Panels",
    beforeNote: "Pre-rental right doors, fender, and rims.",
    afterNote: "Post-rental right profile compared against baseline.",
  },
  {
    key: "interior",
    label: "Cabin & Upholstery",
    beforeNote: "Baseline seats, console, and rear cabin cleanliness.",
    afterNote: "Return cabin verification photograph.",
  },
  {
    key: "dashboard",
    label: "Odometer & Fuel Gauge",
    beforeNote: "Pre-rental mileage and fuel level documentation.",
    afterNote: "Post-rental mileage and fuel level documentation.",
  },
];

export function ConditionPassportPage() {
  const [activeAngle, setActiveAngle] = useState("front");
  const currentAngle =
    INSPECTION_ANGLES.find((a) => a.key === activeAngle) ||
    INSPECTION_ANGLES[0];

  return (
    <MainLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="success">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Core Innovation · Live Condition Passport
            </StatusBadge>
          }
          title="AI Vehicle Condition Passport"
          description="Every rental separates pre-rental ('before') and post-rental ('after') evidence. AI highlights potential damage observations, and human administrators make every final review decision."
          rightSlot={
            <Link
              to="/inspections"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
            >
              Open My Passports
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />

        <AlertBanner tone="warning" title="Human-in-the-Loop Protection Rule">
          AI inspection outputs are strictly labeled{" "}
          <strong>
            &ldquo;Potential damage observation - requires human
            verification&rdquo;
          </strong>
          . AI never automatically declares a customer responsible for damage or
          triggers charges.
        </AlertBanner>

        {/* Angle Switcher */}
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-[#101828]">
                Standard Inspection Angles
              </h2>
              <p className="text-xs text-[#64748B]">
                Select an inspection angle to inspect the side-by-side Passport
                frame layout.
              </p>
            </div>
            <StatusBadge tone="neutral">6 Standard Angles</StatusBadge>
          </div>

          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Inspection angles">
            {INSPECTION_ANGLES.map((angle) => {
              const isSelected = angle.key === activeAngle;
              return (
                <button
                  key={angle.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveAngle(angle.key)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-[#101828] text-white"
                      : "bg-slate-100 text-[#64748B] hover:bg-slate-200 hover:text-[#101828]"
                  }`}
                >
                  {angle.label}
                </button>
              );
            })}
          </div>

          {/* Before & After Comparison Frame */}
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <div className="flex items-center justify-between">
                <StatusBadge tone="success">Pre-Rental · Before</StatusBadge>
                <span className="text-xs font-medium text-[#64748B]">
                  {currentAngle.label}
                </span>
              </div>
              <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 text-center">
                <Camera className="h-8 w-8 text-[#2563EB]" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#101828]">
                  Before Photo Capture Slot
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {currentAngle.beforeNote}
                </p>
              </div>
              <div className="mt-4">
                <Link
                  to="/inspections"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50"
                >
                  Open Live Pre-Rental Capture
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
              <div className="flex items-center justify-between">
                <StatusBadge tone="info">Post-Rental · After</StatusBadge>
                <span className="text-xs font-medium text-[#64748B]">
                  {currentAngle.label}
                </span>
              </div>
              <div className="mt-4 flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 text-center">
                <FileSearch className="h-8 w-8 text-[#06B6D4]" aria-hidden="true" />
                <p className="mt-2 text-sm font-medium text-[#101828]">
                  After Photo Comparison Slot
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {currentAngle.afterNote}
                </p>
              </div>
              <div className="mt-4">
                <Link
                  to="/inspections"
                  className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50"
                >
                  Open Live Post-Rental Capture
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#101828]">
                AI Side-by-Side Comparison Pipeline
              </p>
              <p className="text-xs text-[#64748B]">
                Live photo upload and server-side Gemini comparison via{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[#101828]">
                  POST /api/inspections/:id/analyze
                </code>
                .
              </p>
            </div>
            <Link
              to="/inspections"
              className="inline-flex items-center gap-2 rounded-xl bg-[#101828] px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Go to Inspections
            </Link>
          </div>
        </Card>

        {/* Governance Guarantees */}
        <div className="grid gap-5 md:grid-cols-3">
          <Card className="p-5">
            <Eye className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-[#101828]">
              1. Separate Stage Storage
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Pre-rental and post-rental photos are persisted separately in{" "}
              <code>inspection_images</code> using explicit stage tags.
            </p>
          </Card>

          <Card className="p-5">
            <CheckCircle2 className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-[#101828]">
              2. Structured Observations
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              AI outputs store vehicle zone, severity, confidence, and optional
              bounding-box metadata as potential observations only.
            </p>
          </Card>

          <Card className="p-5">
            <UserCheck className="h-5 w-5 text-[#16A34A]" aria-hidden="true" />
            <h3 className="mt-3 text-sm font-semibold text-[#101828]">
              3. Mandatory Admin Review
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              Every report enters <code>pending_review</code> until an
              administrator approves, dismisses, or requests more evidence.
            </p>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}
