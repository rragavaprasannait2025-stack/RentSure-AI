import { CheckCircle2, Circle } from "lucide-react";
import { INSPECTION_ANGLES } from "./inspectionConstants";

export function InspectionAngleSelector({
  selectedAngle,
  onSelectAngle,
  uploadedAngles = new Set(),
}) {
  return (
    <div
      className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
      role="tablist"
      aria-label="Vehicle inspection angles"
    >
      {INSPECTION_ANGLES.map((angle) => {
        const isSelected = selectedAngle === angle.key;
        const isUploaded = uploadedAngles.has(angle.key);

        return (
          <button
            key={angle.key}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectAngle(angle.key)}
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
              isSelected
                ? "border-[#2563EB] bg-blue-50/70 text-[#101828]"
                : "border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#101828]"
            }`}
          >
            <div>
              <p className="font-semibold text-[#101828]">{angle.label}</p>
              <p className="text-[11px] text-[#64748B]">
                {angle.required ? "Required" : "Optional"}
              </p>
            </div>
            {isUploaded ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0 text-[#16A34A]"
                aria-label="Uploaded"
              />
            ) : (
              <Circle
                className="h-4 w-4 shrink-0 text-slate-300"
                aria-label="Not uploaded"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
