import { apiClient } from "./api";

function cleanQueryParams(params = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
}

export async function fetchAdminDashboard(params = {}) {
  const response = await apiClient.get("/admin/dashboard", {
    params: cleanQueryParams(params),
  });
  return response.data.data;
}

export async function fetchAdminCustomers(params = {}) {
  const response = await apiClient.get("/admin/customers", {
    params: cleanQueryParams(params),
  });
  return response.data.data;
}

export async function fetchAdminCustomerDetail(customerId) {
  const response = await apiClient.get(`/admin/customers/${customerId}`);
  return response.data.data;
}
