import { useEffect, useRef } from "react";
import { Bot, RefreshCw } from "lucide-react";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { AssistantStatusIndicator } from "./AssistantStatusIndicator";
import { ChatInput } from "./ChatInput";
import { ChatMessageBubble } from "./ChatMessageBubble";
import { SuggestedQuestions } from "./SuggestedQuestions";
import { TypingIndicator } from "./TypingIndicator";

const DEFAULT_SUGGESTIONS = [
  "Which vehicles are available under $75/day?",
  "What is my current booking status?",
  "How does the Vehicle Condition Passport work?",
  "What are the rental tax and cancellation rules?",
];

export function AssistantChatWindow({
  aiService,
  messages = [],
  sending = false,
  loadingHistory = false,
  error = null,
  lastFailedText = "",
  suggestedFollowUps = [],
  onSendMessage,
  onRetryLast,
}) {
  const scrollEndRef = useRef(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length, sending]);

  const activeSuggestions =
    suggestedFollowUps.length > 0 ? suggestedFollowUps : DEFAULT_SUGGESTIONS;

  return (
    <Card className="flex flex-col justify-between gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#101828] text-white">
            <Bot className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#101828]">
              RentSure AI Concierge
            </h2>
            <p className="text-xs text-[#64748B]">
              Answers grounded in live fleet, booking, and Condition Passport data
            </p>
          </div>
        </div>
        <AssistantStatusIndicator aiService={aiService} />
      </div>

      {/* Messages Area */}
      <div className="max-h-[420px] min-h-[260px] space-y-3 overflow-y-auto rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
        {loadingHistory ? (
          <p className="py-12 text-center text-xs text-[#64748B]">
            Loading conversation messages...
          </p>
        ) : messages.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-[#101828]">
            <p className="text-xs font-semibold text-[#2563EB]">
              Welcome to RentSure AI Assistant
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B] sm:text-sm">
              Ask me about available vehicles, estimated rental totals, booking
              statuses under your account, cancellation rules, or how the AI
              Vehicle Condition Passport protects your trip.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <ChatMessageBubble key={msg.id} message={msg} />
          ))
        )}

        {sending && <TypingIndicator />}
        <div ref={scrollEndRef} />
      </div>

      {error && (
        <AlertBanner tone="danger" title="Assistant Request Failed">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            {lastFailedText && (
              <Button size="sm" variant="outline" onClick={onRetryLast}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry Message
              </Button>
            )}
          </div>
        </AlertBanner>
      )}

      {/* Suggested Questions + Input */}
      <div className="space-y-3 border-t border-slate-100 pt-3">
        <SuggestedQuestions
          questions={activeSuggestions}
          onSelect={(q) => onSendMessage(q)}
          disabled={sending}
        />
        <ChatInput onSend={onSendMessage} sending={sending} />
      </div>
    </Card>
  );
}
