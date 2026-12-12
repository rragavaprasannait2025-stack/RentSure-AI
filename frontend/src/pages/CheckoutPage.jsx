import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import {
  BOOKING_STATUS_META,
  SIMULATED_METHODS,
} from "../features/bookings/bookingConstants";
import { MainLayout } from "../layouts/MainLayout";
import { fetchBookingById } from "../services/bookingService";
import { simulatePayment } from "../services/paymentService";
import { extractApiError } from "../services/vehicleService";

function createAttemptKey(bookingId) {
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  return `SIM-IDEM-${bookingId}-${rand}`.slice(0, 64);
}

export function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("simulated_card");
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    createAttemptKey(bookingId)
  );
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchBookingById(bookingId);
      setBooking(data);
    } catch (err) {
      setLoadError(extractApiError(err, "Unable to load booking for checkout."));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleSimulate = async (outcome) => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const resp = await simulatePayment({
        booking_id: Number(bookingId),
        payment_method: paymentMethod,
        outcome,
        idempotency_key: idempotencyKey,
      });
      navigate(`/payment/result/${bookingId}`, {
        replace: true,
        state: {
          payment: resp.data.payment,
          booking: resp.data.booking,
          disclaimer: resp.data.disclaimer,
        },
      });
    } catch (err) {
      setSubmitError(extractApiError(err, "Simulated payment failed."));
      setIdempotencyKey(createAttemptKey(bookingId));
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = booking
    ? BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending_payment
    : null;

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <Link
            to="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Bookings
          </Link>
        </div>

        <SectionHeader
          badge={<StatusBadge tone="warning">Step 2 of 2 · Demo Checkout</StatusBadge>}
          title="Simulated Payment Checkout"
          description="Complete your reservation using RentSure AI's hackathon demo payment simulator."
        />

        <AlertBanner tone="warning" title="Demo Payment — No Real Money Charged">
          This prototype does not process real payments and never accepts or
          stores real card numbers, CVVs, or banking credentials.
        </AlertBanner>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading checkout summary...
          </Card>
        ) : loadError ? (
          <AlertBanner tone="danger" title="Checkout Unavailable">
            {loadError}
          </AlertBanner>
        ) : booking ? (
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="space-y-5 lg:col-span-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#101828]">
                    Select Simulated Method
                  </h2>
                </div>
                <StatusBadge tone={statusMeta.tone}>
                  {statusMeta.label}
                </StatusBadge>
              </div>

              {submitError && (
                <AlertBanner tone="danger" title="Payment Notice">
                  {submitError}
                </AlertBanner>
              )}

              {!booking.can_pay ? (
                <AlertBanner tone="info" title="Payment Already Processed or Closed">
                  This booking is currently in <strong>{statusMeta.label}</strong>{" "}
                  status and cannot be charged again.{" "}
                  <Link
                    to={`/bookings/${booking.id}`}
                    className="font-semibold text-[#2563EB] underline"
                  >
                    View booking details
                  </Link>
                </AlertBanner>
              ) : (
                <>
                  <div className="space-y-2.5" role="radiogroup" aria-label="Simulated payment method">
                    {SIMULATED_METHODS.map((method) => {
                      const active = paymentMethod === method.value;
                      return (
                        <label
                          key={method.value}
                          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors ${
                            active
                              ? "border-[#2563EB] bg-blue-50/40"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name="payment_method"
                            value={method.value}
                            checked={active}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="mt-1 h-4 w-4 text-[#2563EB]"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[#101828]">
                              {method.label}
                            </p>
                            <p className="text-xs text-[#64748B]">
                              {method.hint}
                            </p>
                          </div>
                        </label>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                    Idempotency Key:{" "}
                    <code className="text-[#101828]">{idempotencyKey}</code>
                  </div>

                  <div className="grid gap-3 pt-1 sm:grid-cols-2">
                    <Button
                      onClick={() => handleSimulate("success")}
                      loading={submitting}
                      className="w-full"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Simulate Payment Success
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleSimulate("failed")}
                      disabled={submitting}
                      className="w-full border-red-200 text-[#DC2626] hover:bg-red-50"
                    >
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      Simulate Payment Failure
                    </Button>
                  </div>
                </>
              )}
            </Card>

            {/* Booking Amount Summary */}
            <Card className="space-y-4 lg:col-span-2">
              <h2 className="text-base font-semibold text-[#101828]">
                Order Summary
              </h2>
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-[#101828]">
                  {booking.vehicle?.year} {booking.vehicle?.make}{" "}
                  {booking.vehicle?.model}
                </p>
                <p className="font-mono text-xs text-[#64748B]">
                  Ref: {booking.booking_reference}
                </p>
                <p className="text-xs text-[#64748B]">
                  {booking.pickup_date} &rarr; {booking.return_date} (
                  {booking.total_days} days)
                </p>
              </div>

              <dl className="space-y-2 border-t border-slate-100 pt-3 text-sm">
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
                  <dt>Server Total</dt>
                  <dd className="text-[#2563EB]">
                    ${Number(booking.total_amount).toFixed(2)} USD
                  </dd>
                </div>
              </dl>

              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-[#B45309]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Demo Payment — No Real Money Charged</span>
              </div>
            </Card>
          </div>
        ) : null}
      </div>
    </MainLayout>
  );
}
