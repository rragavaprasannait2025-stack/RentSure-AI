import { apiClient } from "./api";

export async function registerUser(payload) {
  const response = await apiClient.post("/auth/register", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post("/auth/login", payload);
  return response.data;
}

export async function logoutUser(refreshToken) {
  const response = await apiClient.post("/auth/logout", {
    refresh_token: refreshToken || null,
  });
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await apiClient.get("/auth/me");
  return response.data.data.user;
}

export async function updateProfile(payload) {
  const response = await apiClient.patch("/auth/profile", payload);
  return response.data;
}

export async function changePassword(payload) {
  const response = await apiClient.patch("/auth/change-password", payload);
  return response.data;
}
