import { Check } from "lucide-react";

export function InspectionStepper({ inspection }) {
  const isPost = inspection?.inspection_stage === "post_rental";
  const status = inspection?.overall_status || "pending_images";
  const hasAllRequired =
    (inspection?.missing_required_angles || []).length === 0;
  const isSubmitted = status !== "pending_images";
  const isAnalyzed =
    isPost &&
    [
      "flagged_for_review",
      "fallback_manual_review",
      "cleared",
      "admin_reviewed",
    ].includes(status);

  const steps = isPost
    ? [
        { label: "Start Post-Rental", done: Boolean(inspection) },
        { label: "Capture 6 Angles", done: hasAllRequired },
        { label: "Submit Evidence", done: isSubmitted },
        { label: "AI & Human Review", done: isAnalyzed },
      ]
    : [
        { label: "Start Pre-Rental", done: Boolean(inspection) },
        { label: "Capture 6 Angles", done: hasAllRequired },
        { label: "Submit Baseline", done: isSubmitted },
      ];

  return (
    <nav aria-label="Inspection progress" className="rounded-2xl border border-slate-200 bg-white p-4">
      <ol className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {steps.map((step, idx) => (
          <li key={step.label} className="flex items-center gap-2.5">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done
                  ? "bg-[#16A34A] text-white"
                  : "border border-slate-300 bg-[#F8FAFC] text-[#64748B]"
              }`}
            >
              {step.done ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                idx + 1
              )}
            </span>
            <span
              className={`text-xs font-semibold ${
                step.done ? "text-[#101828]" : "text-[#64748B]"
              }`}
            >
              {step.label}
            </span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
