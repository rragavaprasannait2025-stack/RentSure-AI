import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { ImagePreview } from "./ImagePreview";

export function BeforeAfterComparison({ pairedComparison }) {
  const pairs = pairedComparison?.angle_pairs || [];
  const missingAngles = pairedComparison?.missing_angles || [];

  if (pairs.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-[#64748B]">
        No before/after angle pairs are available yet.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[#101828]">
            Side-by-Side Before &amp; After Evidence
          </h2>
          <p className="text-xs text-[#64748B]">
            Matched by angle label ({pairedComparison?.matched_count || 0}{" "}
            comparable pair{pairedComparison?.matched_count === 1 ? "" : "s"}).
          </p>
        </div>
        {missingAngles.length > 0 && (
          <StatusBadge tone="warning">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            {missingAngles.length} Incomplete Pair
            {missingAngles.length === 1 ? "" : "s"}
          </StatusBadge>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {pairs.map((pair) => (
          <Card key={pair.angle} className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <span className="text-sm font-bold text-[#101828]">
                {pair.angle_display}
              </span>
              {pair.is_matched ? (
                <StatusBadge tone="success">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  Matched Pair
                </StatusBadge>
              ) : (
                <StatusBadge tone="warning">Missing Pair</StatusBadge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Before (Pre-Rental)
                </p>
                {pair.before_image ? (
                  <ImagePreview
                    protectedUrl={pair.before_image.image_url}
                    alt={`${pair.angle_display} before rental`}
                    caption={`${pair.angle_display} — Before (Pre-Rental)`}
                    heightClass="h-36"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-2 text-center text-xs text-[#64748B]">
                    No before photo
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  After (Post-Rental)
                </p>
                {pair.after_image ? (
                  <ImagePreview
                    protectedUrl={pair.after_image.image_url}
                    alt={`${pair.angle_display} after rental`}
                    caption={`${pair.angle_display} — After (Post-Rental)`}
                    heightClass="h-36"
                  />
                ) : (
                  <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-2 text-center text-xs text-[#64748B]">
                    No after photo
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
