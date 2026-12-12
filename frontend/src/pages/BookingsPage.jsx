import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  CalendarCheck2,
  Car,
  CreditCard,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { EmptyState } from "../components/common/EmptyState";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { BOOKING_STATUS_META } from "../features/bookings/bookingConstants";
import { MainLayout } from "../layouts/MainLayout";
import { cancelBooking, fetchMyBookings } from "../services/bookingService";
import { extractApiError } from "../services/vehicleService";

const BOOKING_TABS = [
  { key: "all", label: "All Rentals" },
  { key: "pending_payment", label: "Pending Payment" },
  { key: "confirmed", label: "Confirmed" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "payment_failed", label: "Payment Failed" },
  { key: "cancelled", label: "Cancelled" },
];

export function BookingsPage() {
  const [activeTab, setActiveTab] = useState("all");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchMyBookings(activeTab);
      setBookings(items);
    } catch (err) {
      setError(extractApiError(err, "Unable to load your bookings."));
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setFeedback(null);
    try {
      const resp = await cancelBooking(cancelTarget.id);
      setFeedback({ tone: "success", message: resp.message });
      setCancelTarget(null);
      await loadBookings();
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to cancel booking."),
      });
      setCancelTarget(null);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<StatusBadge tone="success">Customer Bookings</StatusBadge>}
          title="My Bookings & Reservations"
          description="Track your rental status, complete simulated demo payments, and manage upcoming reservations."
          rightSlot={
            <Link
              to="/vehicles"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <Car className="h-4 w-4" aria-hidden="true" />
              Browse Fleet
            </Link>
          }
        />

        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            title={feedback.tone === "success" ? "Updated" : "Error"}
          >
            {feedback.message}
          </AlertBanner>
        )}

        {/* Status Filter Tabs */}
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Booking status filter"
        >
          {BOOKING_TABS.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  selected
                    ? "bg-[#101828] text-white"
                    : "border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#101828]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {error && (
          <AlertBanner tone="danger" title="Failed to load bookings">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadBookings}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading your booking history...
          </Card>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title={`No ${
              activeTab === "all" ? "" : `${activeTab.replace("_", " ")} `
            }bookings found`}
            description="Browse the live fleet to select pickup/return dates and create a reservation."
            action={
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Explore Vehicles
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const meta =
                BOOKING_STATUS_META[booking.status] ||
                BOOKING_STATUS_META.pending_payment;

              return (
                <Card key={booking.id} className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#64748B]">
                          {booking.booking_reference}
                        </span>
                        <StatusBadge tone={meta.tone}>
                          {meta.label}
                        </StatusBadge>
                      </div>
                      <h2 className="text-lg font-bold text-[#101828]">
                        {booking.vehicle?.year} {booking.vehicle?.make}{" "}
                        {booking.vehicle?.model}
                      </h2>
                      <p className="text-xs text-[#64748B] sm:text-sm">
                        {booking.pickup_date} &rarr; {booking.return_date} (
                        {booking.total_days} days) · {booking.pickup_location}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="mr-2 text-left lg:text-right">
                        <p className="text-xs text-[#64748B]">Total</p>
                        <p className="text-lg font-bold text-[#101828]">
                          ${Number(booking.total_amount).toFixed(2)}
                        </p>
                      </div>

                      {booking.can_pay && (
                        <Link
                          to={`/checkout/${booking.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          Complete Payment
                        </Link>
                      )}

                      {booking.can_cancel && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setCancelTarget(booking)}
                          className="border-red-200 text-[#DC2626] hover:bg-red-50"
                        >
                          Cancel
                        </Button>
                      )}

                      <Link
                        to={`/bookings/${booking.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50"
                      >
                        Details
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {cancelTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-booking-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <h2
                id="cancel-booking-title"
                className="text-lg font-bold text-[#101828]"
              >
                Cancel Reservation?
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Cancel booking{" "}
                <strong className="font-mono text-[#101828]">
                  {cancelTarget.booking_reference}
                </strong>
                ? Any completed simulated payment will be marked as{" "}
                <strong>refunded</strong>.
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCancelTarget(null)}
                  disabled={cancelling}
                >
                  Keep Booking
                </Button>
                <Button
                  variant="danger"
                  loading={cancelling}
                  onClick={handleConfirmCancel}
                >
                  Confirm Cancellation
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
