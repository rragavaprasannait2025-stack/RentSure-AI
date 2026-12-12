import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Camera, CreditCard, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import {
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
} from "../features/bookings/bookingConstants";
import { MainLayout } from "../layouts/MainLayout";
import { cancelBooking, fetchBookingById } from "../services/bookingService";
import { extractApiError } from "../services/vehicleService";

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load booking details."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleCancel = async () => {
    setCancelling(true);
    setFeedback(null);
    try {
      const resp = await cancelBooking(bookingId);
      setBooking(resp.data.booking);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to cancel booking."),
      });
    } finally {
      setCancelling(false);
    }
  };

  const statusMeta = booking
    ? BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending_payment
    : null;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Bookings
          </Link>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading booking details...
          </Card>
        ) : error ? (
          <AlertBanner tone="danger" title="Booking Unavailable">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadBooking}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        ) : booking ? (
          <>
            <SectionHeader
              badge={<StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>}
              title={`Reservation ${booking.booking_reference}`}
              description={`${booking.vehicle?.year} ${booking.vehicle?.make} ${booking.vehicle?.model} · ${booking.pickup_date} to ${booking.return_date}`}
              rightSlot={
                <div className="flex flex-wrap items-center gap-2">
                  {["confirmed", "active", "completed"].includes(
                    booking.status
                  ) && (
                    <>
                      <Link
                        to={`/bookings/${booking.id}/inspection/before`}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#101828] px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                      >
                        <Camera className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                        Before Passport
                      </Link>
                      <Link
                        to={`/bookings/${booking.id}/inspection/after`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#101828] hover:bg-slate-50"
                      >
                        <Camera className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        After Passport
                      </Link>
                    </>
                  )}
                  {booking.can_pay && (
                    <Link
                      to={`/checkout/${booking.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      Proceed to Checkout
                    </Link>
                  )}
                  {booking.can_cancel && (
                    <Button
                      variant="outline"
                      loading={cancelling}
                      onClick={handleCancel}
                      className="border-red-200 text-[#DC2626] hover:bg-red-50"
                    >
                      Cancel Booking
                    </Button>
                  )}
                </div>
              }
            />

            {feedback && (
              <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="space-y-4">
                <h2 className="text-base font-semibold text-[#101828]">
                  Trip &amp; Pricing Summary
                </h2>
                <dl className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Pickup Location</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.pickup_location}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Return Location</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.return_location}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Daily Rate Snapshot</dt>
                    <dd className="font-medium text-[#101828]">
                      ${Number(booking.daily_rate_snapshot).toFixed(2)} ×{" "}
                      {booking.total_days} days
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Subtotal</dt>
                    <dd className="font-medium text-[#101828]">
                      ${Number(booking.subtotal).toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Taxes &amp; Fees</dt>
                    <dd className="font-medium text-[#101828]">
                      ${Number(booking.taxes_and_fees).toFixed(2)}
                    </dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-bold text-[#101828]">
                    <dt>Total Amount</dt>
                    <dd className="text-[#2563EB]">
                      ${Number(booking.total_amount).toFixed(2)} USD
                    </dd>
                  </div>
                </dl>
                {booking.notes && (
                  <p className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                    Notes: {booking.notes}
                  </p>
                )}
              </Card>

              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#101828]">
                    Simulated Payment History
                  </h2>
                  <StatusBadge tone="neutral">Demo Only</StatusBadge>
                </div>

                {booking.payments && booking.payments.length > 0 ? (
                  <div className="space-y-3">
                    {booking.payments.map((pay) => {
                      const pMeta =
                        PAYMENT_STATUS_META[pay.status] ||
                        PAYMENT_STATUS_META.pending;
                      return (
                        <div
                          key={pay.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-[#101828]">
                              {pay.transaction_reference}
                            </span>
                            <StatusBadge tone={pMeta.tone}>
                              {pMeta.label}
                            </StatusBadge>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-xs text-[#64748B]">
                            <span className="capitalize">
                              {pay.payment_method.replace("_", " ")}
                            </span>
                            <span className="font-semibold text-[#101828]">
                              ${Number(pay.amount).toFixed(2)} {pay.currency}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-[#64748B]">
                    No simulated payment attempts recorded yet.
                  </p>
                )}
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
