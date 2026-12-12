import { StatusBadge } from "../../components/common/StatusBadge";
import { CONFIDENCE_LEVEL_META } from "./inspectionConstants";

export function ConfidenceIndicator({ level = "insufficient" }) {
  const normalized = String(level || "insufficient").toLowerCase();
  const meta =
    CONFIDENCE_LEVEL_META[normalized] || CONFIDENCE_LEVEL_META.insufficient;
  return <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>;
}
