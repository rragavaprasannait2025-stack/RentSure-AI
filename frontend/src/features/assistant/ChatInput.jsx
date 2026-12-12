import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "../../components/common/Button";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";

export function ChatInput({ onSend, sending = false }) {
  const [text, setText] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    const ok = await onSend(trimmed);
    if (ok) setText("");
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-1.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          maxLength={1500}
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={sending}
          placeholder="Ask about fleet vehicles, pricing, bookings, or Condition Passport..."
          aria-label="Assistant message"
          className={INPUT_BASE_CLASS}
        />
        <Button
          type="submit"
          loading={sending}
          disabled={!text.trim() || sending}
          className="shrink-0"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          Send
        </Button>
      </div>
      <div className="flex justify-between text-[11px] text-[#64748B]">
        <span>Grounded in live RentSure AI database records</span>
        <span>{text.length}/1500</span>
      </div>
    </form>
  );
}
