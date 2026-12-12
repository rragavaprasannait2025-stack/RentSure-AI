import { Clock } from "lucide-react";
import { Card } from "../../components/common/Card";
import { AI_SERVICE_STATUS_LABELS } from "./inspectionConstants";

function fmtDate(iso) {
  if (!iso) return "Pending";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

export function InspectionTimeline({ inspection }) {
  if (!inspection) return null;

  const events = [
    {
      title: "Inspection Session Created",
      detail: `Stage: ${inspection.inspection_stage}`,
      time: fmtDate(inspection.created_at),
    },
    {
      title: "Photographs Uploaded",
      detail: `${inspection.images?.length || 0} angle photograph(s) stored`,
      time:
        inspection.images?.length > 0
          ? fmtDate(inspection.images[inspection.images.length - 1].created_at)
          : "Pending",
    },
    {
      title: "Customer Submission",
      detail: inspection.inspected_at
        ? "Inspection submitted and locked"
        : "Not yet submitted",
      time: fmtDate(inspection.inspected_at),
    },
  ];

  if (inspection.inspection_stage === "post_rental") {
    events.push({
      title: "AI Comparison Status",
      detail:
        AI_SERVICE_STATUS_LABELS[inspection.ai_service_status] ||
        inspection.ai_service_status,
      time: fmtDate(inspection.updated_at),
    });

    const reviewedCount = (inspection.damage_reports || []).filter(
      (r) => r.review_status !== "pending_review"
    ).length;
    events.push({
      title: "Administrator Human Review",
      detail:
        (inspection.damage_reports || []).length > 0
          ? `${reviewedCount} of ${inspection.damage_reports.length} observation(s) reviewed`
          : inspection.admin_notes
            ? "Manual administrator notes recorded"
            : "No observations requiring review",
      time: fmtDate(inspection.updated_at),
    });
  }

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2">
        <Clock className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
        <h2 className="text-base font-semibold text-[#101828]">
          Condition Passport Audit Timeline
        </h2>
      </div>
      <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
        {events.map((evt) => (
          <li key={evt.title} className="space-y-0.5">
            <p className="text-xs font-semibold text-[#101828]">{evt.title}</p>
            <p className="text-xs text-[#64748B]">{evt.detail}</p>
            <p className="text-[11px] text-slate-400">{evt.time}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
