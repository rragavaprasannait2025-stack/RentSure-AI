import { useCallback, useEffect, useState } from "react";
import { Bot, Lock, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../components/common/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { useAuth } from "../context/AuthContext";
import { useHealth } from "../context/HealthContext";
import { AssistantChatWindow } from "../features/assistant/AssistantChatWindow";
import { AssistantStatusIndicator } from "../features/assistant/AssistantStatusIndicator";
import { ConversationSidebar } from "../features/assistant/ConversationSidebar";
import { RecommendationList } from "../features/assistant/RecommendationList";
import { RecommendationPreferences } from "../features/assistant/RecommendationPreferences";
import { MainLayout } from "../layouts/MainLayout";
import {
  deleteConversation,
  fetchConversationMessages,
  fetchConversations,
  fetchVehicleRecommendations,
  sendAssistantMessage,
} from "../services/assistantService";
import { extractApiError } from "../services/vehicleService";

export function AssistantPage() {
  const { healthData } = useHealth();
  const { isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState("chat"); // chat | recommendations

  // Chat state
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [lastFailedText, setLastFailedText] = useState("");
  const [suggestedFollowUps, setSuggestedFollowUps] = useState([]);

  // Recommendations state
  const [lastPreferences, setLastPreferences] = useState({
    passengers: 2,
    duration_days: 3,
  });
  const [recData, setRecData] = useState(null);
  const [recLoading, setRecLoading] = useState(true);
  const [recError, setRecError] = useState(null);

  const loadConversations = useCallback(async () => {
    if (!isAuthenticated) {
      setConversations([]);
      return;
    }
    setLoadingConversations(true);
    try {
      const data = await fetchConversations({ per_page: 20 });
      setConversations(data.items || []);
    } catch {
      // Handled gracefully if empty
    } finally {
      setLoadingConversations(false);
    }
  }, [isAuthenticated]);

  const loadRecommendations = useCallback(async (prefs) => {
    setLastPreferences(prefs);
    setRecLoading(true);
    setRecError(null);
    try {
      const data = await fetchVehicleRecommendations(prefs);
      setRecData(data);
    } catch (err) {
      setRecError(extractApiError(err, "Unable to load vehicle recommendations."));
    } finally {
      setRecLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    loadRecommendations({ passengers: 2, duration_days: 3 });
  }, [loadRecommendations]);

  const handleSelectConversation = async (convId) => {
    setActiveConversationId(convId);
    setLoadingHistory(true);
    setChatError(null);
    try {
      const data = await fetchConversationMessages(convId, { per_page: 50 });
      setMessages(data.items || []);
      const lastAssistant = [...(data.items || [])]
        .reverse()
        .find((m) => m.sender_role === "assistant");
      setSuggestedFollowUps(lastAssistant?.suggested_follow_ups || []);
    } catch (err) {
      setChatError(extractApiError(err, "Unable to load conversation history."));
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleNewConversation = () => {
    setActiveConversationId(null);
    setMessages([]);
    setSuggestedFollowUps([]);
    setChatError(null);
    setLastFailedText("");
  };

  const handleDeleteConversation = async (convId) => {
    setChatError(null);
    try {
      await deleteConversation(convId);
      if (activeConversationId === convId) {
        handleNewConversation();
      }
      await loadConversations();
    } catch (err) {
      setChatError(extractApiError(err, "Unable to delete conversation."));
    }
  };

  const handleSendMessage = async (text) => {
    setSending(true);
    setChatError(null);
    setLastFailedText("");
    try {
      const resp = await sendAssistantMessage({
        message: text,
        conversation_id: activeConversationId,
      });
      const data = resp.data;
      setActiveConversationId(data.conversation_id);
      setMessages((prev) => [
        ...prev,
        data.user_message,
        data.assistant_message,
      ]);
      setSuggestedFollowUps(data.suggested_follow_ups || []);
      await loadConversations();
      return true;
    } catch (err) {
      setChatError(extractApiError(err, "Assistant could not process message."));
      setLastFailedText(text);
      return false;
    } finally {
      setSending(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<AssistantStatusIndicator aiService={healthData?.ai_service} />}
          title="AI Rental Assistant & Smart Recommendations"
          description="Chat with the grounded RentSure AI assistant or match vehicles against live fleet inventory, availability, and server-side pricing."
        />

        {/* Workspace Switcher */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Assistant mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "chat"}
            onClick={() => setActiveTab("chat")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "chat"
                ? "bg-[#101828] text-white"
                : "border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#101828]"
            }`}
          >
            <Bot className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
            AI Rental Chat
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "recommendations"}
            onClick={() => setActiveTab("recommendations")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === "recommendations"
                ? "bg-[#101828] text-white"
                : "border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#101828]"
            }`}
          >
            <Sparkles className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            Smart Vehicle Recommendations
          </button>
        </div>

        {activeTab === "chat" ? (
          !isAuthenticated ? (
            <Card className="mx-auto max-w-xl space-y-4 py-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-[#2563EB]">
                <Lock className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="text-lg font-bold text-[#101828]">
                Sign In to Chat with RentSure Assistant
              </h2>
              <p className="mx-auto max-w-md text-sm text-[#64748B]">
                Conversations are persisted securely to your account so you can
                review fleet options, your own booking statuses, and Condition
                Passport steps. You can also browse{" "}
                <button
                  type="button"
                  onClick={() => setActiveTab("recommendations")}
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  Smart Vehicle Recommendations
                </button>{" "}
                without signing in.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link
                  to="/login"
                  state={{ from: "/assistant" }}
                  className="rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  state={{ from: "/assistant" }}
                  className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-[#101828] hover:bg-slate-50"
                >
                  Create Account
                </Link>
              </div>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4">
                <ConversationSidebar
                  conversations={conversations}
                  activeConversationId={activeConversationId}
                  onSelectConversation={handleSelectConversation}
                  onNewConversation={handleNewConversation}
                  onDeleteConversation={handleDeleteConversation}
                  loading={loadingConversations}
                />
              </div>
              <div className="lg:col-span-8">
                <AssistantChatWindow
                  aiService={healthData?.ai_service}
                  messages={messages}
                  sending={sending}
                  loadingHistory={loadingHistory}
                  error={chatError}
                  lastFailedText={lastFailedText}
                  suggestedFollowUps={suggestedFollowUps}
                  onSendMessage={handleSendMessage}
                  onRetryLast={() =>
                    lastFailedText && handleSendMessage(lastFailedText)
                  }
                />
              </div>
            </div>
          )
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <RecommendationPreferences
                onSearch={loadRecommendations}
                loading={recLoading}
              />
            </div>
            <div className="lg:col-span-7">
              <RecommendationList
                data={recData}
                loading={recLoading}
                error={recError}
                onRetry={() => loadRecommendations(lastPreferences)}
              />
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
