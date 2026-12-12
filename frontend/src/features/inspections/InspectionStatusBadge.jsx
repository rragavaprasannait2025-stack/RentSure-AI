import { StatusBadge } from "../../components/common/StatusBadge";
import { INSPECTION_STATUS_META } from "./inspectionConstants";

export function InspectionStatusBadge({ status }) {
  const meta = INSPECTION_STATUS_META[status] || {
    label: status || "Unknown",
    tone: "neutral",
  };
  return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
}
