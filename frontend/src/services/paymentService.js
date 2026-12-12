import { apiClient } from "./api";

export async function simulatePayment(payload) {
  const response = await apiClient.post("/payments/simulate", payload);
  return response.data;
}

export async function fetchPaymentById(paymentId) {
  const response = await apiClient.get(`/payments/${paymentId}`);
  return response.data.data.payment;
}

export async function fetchBookingPayments(bookingId) {
  const response = await apiClient.get(`/payments/booking/${bookingId}`);
  return response.data.data.items || [];
}

export async function fetchAllPaymentsAdmin(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
  const response = await apiClient.get("/payments/admin/all", {
    params: cleanParams,
  });
  return response.data.data;
}
