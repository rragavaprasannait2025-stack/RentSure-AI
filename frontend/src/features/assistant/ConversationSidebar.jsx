import { MessageSquarePlus, Trash2 } from "lucide-react";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";

export function ConversationSidebar({
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  loading = false,
}) {
  return (
    <Card className="space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#101828]">Conversations</h2>
        <Button size="sm" variant="outline" onClick={onNewConversation}>
          <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
          New Chat
        </Button>
      </div>

      {loading ? (
        <p className="text-xs text-[#64748B]">Loading saved threads...</p>
      ) : conversations.length === 0 ? (
        <p className="text-xs text-[#64748B]">
          No saved conversations yet. Send a message to start one.
        </p>
      ) : (
        <ul className="space-y-1.5" aria-label="Conversation history">
          {conversations.map((conv) => {
            const active = conv.conversation_id === activeConversationId;
            return (
              <li
                key={conv.conversation_id}
                className={`flex items-center justify-between gap-1 rounded-xl border px-2.5 py-2 transition-colors ${
                  active
                    ? "border-[#2563EB]/40 bg-blue-50/50"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conv.conversation_id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-[#101828]">
                    {conv.title}
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {conv.message_count} message
                    {conv.message_count === 1 ? "" : "s"}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.conversation_id)}
                  aria-label={`Delete conversation ${conv.title}`}
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-red-50 hover:text-[#DC2626]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
