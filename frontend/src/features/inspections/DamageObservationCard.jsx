import { AlertCircle, UserCheck } from "lucide-react";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ConfidenceIndicator } from "./ConfidenceIndicator";
import { ImagePreview } from "./ImagePreview";
import { REVIEW_STATUS_META } from "./inspectionConstants";

export function DamageObservationCard({ observation, children }) {
  const reviewMeta =
    REVIEW_STATUS_META[observation.review_status] ||
    REVIEW_STATUS_META.pending_review;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone="warning">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {observation.ai_observation_label}
            </StatusBadge>
            <ConfidenceIndicator level={observation.confidence_level} />
          </div>
          <h3 className="text-base font-bold text-[#101828]">
            {observation.angle_display} ·{" "}
            <span className="capitalize">
              {String(observation.observation_type || "").replaceAll("_", " ")}
            </span>
          </h3>
        </div>

        <StatusBadge tone={reviewMeta.tone}>
          <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {reviewMeta.label}
        </StatusBadge>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-3 lg:col-span-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
              AI Visual Assessment
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#101828]">
              {observation.description}
            </p>
          </div>

          {observation.evidence_explanation && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Supporting Evidence
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm">
                {observation.evidence_explanation}
              </p>
            </div>
          )}

          {observation.comparison_limitations && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs text-[#92400E]">
              <strong>Comparison Limitations:</strong>{" "}
              {observation.comparison_limitations}
            </div>
          )}

          {/* Human Review Record */}
          <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs">
            <p className="font-semibold text-[#101828]">
              Human Administrator Decision
            </p>
            <p className="mt-1 text-[#64748B]">
              Status: <strong className="text-[#101828]">{reviewMeta.label}</strong>
              {observation.reviewed_by_admin_name
                ? ` · Reviewed by ${observation.reviewed_by_admin_name}`
                : " · Awaiting human reviewer"}
            </p>
            {observation.admin_notes && (
              <p className="mt-1.5 whitespace-pre-line text-[#101828]">
                Notes: {observation.admin_notes}
              </p>
            )}
          </div>
        </div>

        {/* Supporting Before/After Thumbnails */}
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
          {observation.before_image_url && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-[#64748B]">
                Before Reference
              </p>
              <ImagePreview
                protectedUrl={observation.before_image_url}
                alt={`${observation.angle_display} before reference`}
                caption={`${observation.angle_display} — Before`}
                heightClass="h-28"
              />
            </div>
          )}
          {observation.after_image_url && (
            <div className="space-y-1">
              <p className="text-[11px] font-semibold text-[#64748B]">
                After Reference
              </p>
              <ImagePreview
                protectedUrl={observation.after_image_url}
                alt={`${observation.angle_display} after reference`}
                caption={`${observation.angle_display} — After`}
                heightClass="h-28"
              />
            </div>
          )}
        </div>
      </div>

      {children && <div className="border-t border-slate-100 pt-4">{children}</div>}
    </Card>
  );
}
