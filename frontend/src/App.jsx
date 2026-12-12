import { BrowserRouter, Route, Routes } from "react-router-dom";
import { ProtectedAdminRoute } from "./components/auth/ProtectedAdminRoute";
import { ProtectedRoute } from "./components/auth/ProtectedRoute";
import { AppProvider } from "./context/AppContext";
import { AuthProvider } from "./context/AuthContext";
import { HealthProvider } from "./context/HealthContext";
import { AssistantPage } from "./pages/AssistantPage";
import { BookingCreatePage } from "./pages/BookingCreatePage";
import { BookingDetailPage } from "./pages/BookingDetailPage";
import { BookingInspectionFlowPage } from "./pages/BookingInspectionFlowPage";
import { BookingsPage } from "./pages/BookingsPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { ConditionPassportPage } from "./pages/ConditionPassportPage";
import { HomePage } from "./pages/HomePage";
import { InspectionDetailPage } from "./pages/InspectionDetailPage";
import { InspectionReportPage } from "./pages/InspectionReportPage";
import { InspectionsPage } from "./pages/InspectionsPage";
import { LoginPage } from "./pages/LoginPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { PaymentResultPage } from "./pages/PaymentResultPage";
import { ProfilePage } from "./pages/ProfilePage";
import { RegisterPage } from "./pages/RegisterPage";
import { VehicleDetailPage } from "./pages/VehicleDetailPage";
import { VehiclesPage } from "./pages/VehiclesPage";
import { AdminBookingDetailPage } from "./pages/admin/AdminBookingDetailPage";
import { AdminBookingsPage } from "./pages/admin/AdminBookingsPage";
import { AdminCustomersPage } from "./pages/admin/AdminCustomersPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { AdminInspectionDetailPage } from "./pages/admin/AdminInspectionDetailPage";
import { AdminInspectionsPage } from "./pages/admin/AdminInspectionsPage";
import { AdminPaymentsPage } from "./pages/admin/AdminPaymentsPage";
import { AdminVehicleFormPage } from "./pages/admin/AdminVehicleFormPage";
import { AdminVehiclesPage } from "./pages/admin/AdminVehiclesPage";

export function App() {
  return (
    <AppProvider>
      <HealthProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/vehicles" element={<VehiclesPage />} />
              <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
              <Route
                path="/condition-passport"
                element={<ConditionPassportPage />}
              />
              <Route path="/assistant" element={<AssistantPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Authenticated Customer Routes */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/booking/:vehicleId"
                element={
                  <ProtectedRoute>
                    <BookingCreatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/checkout/:bookingId"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment/result/:bookingId"
                element={
                  <ProtectedRoute>
                    <PaymentResultPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <BookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/:bookingId"
                element={
                  <ProtectedRoute>
                    <BookingDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/:bookingId/inspection/before"
                element={
                  <ProtectedRoute>
                    <BookingInspectionFlowPage stage="pre_rental" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/:bookingId/inspection/after"
                element={
                  <ProtectedRoute>
                    <BookingInspectionFlowPage stage="post_rental" />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inspections"
                element={
                  <ProtectedRoute>
                    <InspectionsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inspections/:id"
                element={
                  <ProtectedRoute>
                    <InspectionDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/inspections/:id/report"
                element={
                  <ProtectedRoute>
                    <InspectionReportPage />
                  </ProtectedRoute>
                }
              />

              {/* Administrator Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedAdminRoute>
                    <AdminDashboardPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedAdminRoute>
                    <AdminCustomersPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/vehicles"
                element={
                  <ProtectedAdminRoute>
                    <AdminVehiclesPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/vehicles/new"
                element={
                  <ProtectedAdminRoute>
                    <AdminVehicleFormPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/vehicles/:id/edit"
                element={
                  <ProtectedAdminRoute>
                    <AdminVehicleFormPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/bookings"
                element={
                  <ProtectedAdminRoute>
                    <AdminBookingsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/bookings/:id"
                element={
                  <ProtectedAdminRoute>
                    <AdminBookingDetailPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={
                  <ProtectedAdminRoute>
                    <AdminPaymentsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/inspections"
                element={
                  <ProtectedAdminRoute>
                    <AdminInspectionsPage />
                  </ProtectedAdminRoute>
                }
              />
              <Route
                path="/admin/inspections/:id"
                element={
                  <ProtectedAdminRoute>
                    <AdminInspectionDetailPage />
                  </ProtectedAdminRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </HealthProvider>
    </AppProvider>
  );
}

export default App;
