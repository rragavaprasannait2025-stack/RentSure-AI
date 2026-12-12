import { apiClient } from "./api";

export async function createInspection(payload) {
  const response = await apiClient.post("/inspections", payload);
  return response.data;
}

export async function fetchMyInspections(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
  const response = await apiClient.get("/inspections", { params: cleanParams });
  return response.data.data.items || [];
}

export async function fetchInspectionById(inspectionId) {
  const response = await apiClient.get(`/inspections/${inspectionId}`);
  return response.data.data.inspection;
}

export async function uploadInspectionImage(
  inspectionId,
  angleLabel,
  file,
  onProgress
) {
  const formData = new FormData();
  formData.append("angle_label", angleLabel);
  formData.append("image", file);
  formData.append("replace", "true");
  const response = await apiClient.post(
    `/inspections/${inspectionId}/images`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (evt) => {
        if (onProgress && evt.total) {
          onProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      },
    }
  );
  return response.data;
}

export async function deleteInspectionImage(inspectionId, imageId) {
  const response = await apiClient.delete(
    `/inspections/${inspectionId}/images/${imageId}`
  );
  return response.data;
}

export async function submitInspection(inspectionId, payload = {}) {
  const response = await apiClient.post(
    `/inspections/${inspectionId}/submit`,
    payload
  );
  return response.data;
}

export async function analyzeInspection(inspectionId) {
  const response = await apiClient.post(`/inspections/${inspectionId}/analyze`);
  return response.data;
}

export async function fetchInspectionReport(inspectionId) {
  const response = await apiClient.get(`/inspections/${inspectionId}/report`);
  return response.data.data;
}

export async function fetchAdminInspections(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
  const response = await apiClient.get("/inspections/admin/all", {
    params: cleanParams,
  });
  return response.data.data;
}

export async function fetchAdminInspectionById(inspectionId) {
  const response = await apiClient.get(`/inspections/admin/${inspectionId}`);
  return response.data.data.inspection;
}

export async function reviewDamageReport(reportId, payload) {
  const response = await apiClient.patch(
    `/inspections/admin/damage-reports/${reportId}/review`,
    payload
  );
  return response.data;
}

export async function saveAdminInspectionNotes(inspectionId, payload) {
  const response = await apiClient.post(
    `/inspections/admin/${inspectionId}/notes`,
    payload
  );
  return response.data;
}
