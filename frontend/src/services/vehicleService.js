import { apiClient } from "./api";

export function extractApiError(err, fallback = "Request failed.") {
  return (
    err?.response?.data?.error?.message ||
    err?.message ||
    fallback
  );
}

export async function fetchVehicles(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
  const response = await apiClient.get("/vehicles", { params: cleanParams });
  return response.data.data;
}

export async function fetchVehicleById(vehicleId) {
  const response = await apiClient.get(`/vehicles/${vehicleId}`);
  return response.data.data.vehicle;
}

export async function fetchFleetSummary() {
  const response = await apiClient.get("/vehicles/admin/summary");
  return response.data.data;
}

export async function createVehicle(payload) {
  const response = await apiClient.post("/vehicles", payload);
  return response.data;
}

export async function updateVehicle(vehicleId, payload) {
  const response = await apiClient.put(`/vehicles/${vehicleId}`, payload);
  return response.data;
}

export async function updateVehicleStatus(vehicleId, status) {
  const response = await apiClient.patch(`/vehicles/${vehicleId}/status`, {
    status,
  });
  return response.data;
}

export async function deleteVehicle(vehicleId) {
  const response = await apiClient.delete(`/vehicles/${vehicleId}`);
  return response.data;
}

export async function uploadVehicleImage(vehicleId, file, isPrimary = false) {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("is_primary", isPrimary ? "true" : "false");
  const response = await apiClient.post(
    `/vehicles/${vehicleId}/images`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    }
  );
  return response.data;
}

export async function deleteVehicleImage(vehicleId, imageId) {
  const response = await apiClient.delete(
    `/vehicles/${vehicleId}/images/${imageId}`
  );
  return response.data;
}
