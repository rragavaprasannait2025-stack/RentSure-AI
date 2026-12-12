import { apiClient } from "./api";

export async function checkAvailability({ vehicle_id, pickup_date, return_date }) {
  const response = await apiClient.get("/bookings/availability", {
    params: { vehicle_id, pickup_date, return_date },
  });
  return response.data.data;
}

export async function createBooking(payload) {
  const response = await apiClient.post("/bookings", payload);
  return response.data;
}

export async function fetchMyBookings(status = "all") {
  const params = status && status !== "all" ? { status } : {};
  const response = await apiClient.get("/bookings", { params });
  return response.data.data.items || [];
}

export async function fetchBookingById(bookingId) {
  const response = await apiClient.get(`/bookings/${bookingId}`);
  return response.data.data.booking;
}

export async function cancelBooking(bookingId) {
  const response = await apiClient.patch(`/bookings/${bookingId}/cancel`);
  return response.data;
}

export async function fetchAllBookingsAdmin(params = {}) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(
      ([, v]) => v !== "" && v !== null && v !== undefined && v !== "all"
    )
  );
  const response = await apiClient.get("/bookings/admin/all", {
    params: cleanParams,
  });
  return response.data.data;
}

export async function adminUpdateBookingStatus(bookingId, status) {
  const response = await apiClient.patch(`/bookings/admin/${bookingId}/status`, {
    status,
  });
  return response.data;
}
