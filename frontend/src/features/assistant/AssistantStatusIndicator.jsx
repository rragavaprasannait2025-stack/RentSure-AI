import { Bot, ShieldAlert } from "lucide-react";
import { StatusBadge } from "../../components/common/StatusBadge";

export function AssistantStatusIndicator({ aiService }) {
  const configured = Boolean(aiService?.configured);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <StatusBadge tone={configured ? "success" : "warning"}>
        {configured ? (
          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        {configured
          ? `Gemini Ready (${aiService?.model || "gemini-2.5-flash"})`
          : "Deterministic Fallback Mode"}
      </StatusBadge>
    </div>
  );
}
