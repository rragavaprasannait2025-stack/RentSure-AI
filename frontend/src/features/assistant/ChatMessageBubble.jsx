import { ArrowUpRight, Bot, User } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "../../components/common/StatusBadge";

function formatMsgTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatMessageBubble({ message }) {
  const isUser = message.sender_role === "user";

  return (
    <div
      className={`flex items-start gap-2.5 ${
        isUser ? "flex-row-reverse" : "flex-row"
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
          isUser ? "bg-[#2563EB] text-white" : "bg-[#101828] text-white"
        }`}
      >
        {isUser ? (
          <User className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Bot className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
        )}
      </div>

      <div
        className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm ${
          isUser
            ? "bg-[#2563EB] text-white"
            : "border border-slate-200 bg-white text-[#101828]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold ${
              isUser ? "text-blue-100" : "text-[#64748B]"
            }`}
          >
            {isUser ? "You" : "RentSure Assistant"}
          </span>
          <div className="flex items-center gap-1.5">
            {!isUser && message.is_fallback && (
              <StatusBadge tone="warning">Fallback</StatusBadge>
            )}
            <span
              className={`text-[10px] ${
                isUser ? "text-blue-100" : "text-slate-400"
              }`}
            >
              {formatMsgTime(message.created_at)}
            </span>
          </div>
        </div>

        <p className="whitespace-pre-line text-xs leading-relaxed sm:text-sm">
          {message.message_text}
        </p>

        {!isUser &&
          Array.isArray(message.vehicle_references) &&
          message.vehicle_references.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
              {message.vehicle_references.map((v) => (
                <Link
                  key={v.id}
                  to={`/vehicles/${v.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-semibold text-[#2563EB] hover:border-[#2563EB]"
                >
                  {v.name} (${Number(v.daily_rate).toFixed(0)}/day)
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
      </div>
    </div>
  );
}
