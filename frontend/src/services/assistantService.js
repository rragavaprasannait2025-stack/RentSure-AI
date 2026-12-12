import { apiClient } from "./api";

export async function sendAssistantMessage(payload) {
  const response = await apiClient.post("/assistant/chat", payload);
  return response.data;
}

export async function fetchConversations(params = {}) {
  const response = await apiClient.get("/assistant/conversations", { params });
  return response.data.data;
}

export async function fetchConversationMessages(conversationId, params = {}) {
  const response = await apiClient.get(
    `/assistant/conversations/${conversationId}`,
    { params }
  );
  return response.data.data;
}

export async function deleteConversation(conversationId) {
  const response = await apiClient.delete(
    `/assistant/conversations/${conversationId}`
  );
  return response.data;
}

export async function fetchVehicleRecommendations(preferences = {}) {
  const response = await apiClient.post("/assistant/recommendations", preferences);
  return response.data.data;
}
