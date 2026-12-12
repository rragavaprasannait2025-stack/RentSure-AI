import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5" aria-live="polite">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#101828] text-white">
        <Bot className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1.5">
          Checking live RentSure AI data
          <span className="inline-flex gap-1">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:120ms]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#2563EB] [animation-delay:240ms]" />
          </span>
        </span>
      </div>
    </div>
  );
}
