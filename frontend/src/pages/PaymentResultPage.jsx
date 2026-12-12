import { useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, XCircle } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { MainLayout } from "../layouts/MainLayout";
import { fetchBookingById } from "../services/bookingService";
import { extractApiError } from "../services/vehicleService";

export function PaymentResultPage() {
  const { bookingId } = useParams();
  const location = useLocation();
  const [booking, setBooking] = useState(location.state?.booking || null);
  const [payment, setPayment] = useState(location.state?.payment || null);
  const [loading, setLoading] = useState(!location.state?.booking);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const data = await fetchBookingById(bookingId);
        if (!active) return;
        setBooking(data);
        setPayment(data.latest_payment || null);
      } catch (err) {
        if (active) setError(extractApiError(err, "Unable to load payment result."));
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [bookingId]);

  const isSuccess =
    payment?.status === "completed" || booking?.status === "confirmed";

  return (
    <MainLayout>
      <div className="mx-auto max-w-xl py-4">
        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading simulated payment receipt...
          </Card>
        ) : error ? (
          <AlertBanner tone="danger" title="Receipt Unavailable">
            {error}
          </AlertBanner>
        ) : (
          <Card className="space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
              {isSuccess ? (
                <CheckCircle2
                  className="h-8 w-8 text-[#16A34A]"
                  aria-hidden="true"
                />
              ) : (
                <XCircle
                  className="h-8 w-8 text-[#DC2626]"
                  aria-hidden="true"
                />
              )}
            </div>

            <div className="space-y-2">
              <StatusBadge tone={isSuccess ? "success" : "danger"}>
                {isSuccess
                  ? "Simulated Payment Confirmed"
                  : "Simulated Payment Failed"}
              </StatusBadge>
              <h1 className="text-2xl font-bold text-[#101828]">
                {isSuccess
                  ? "Your Reservation Is Confirmed"
                  : "Payment Was Not Completed"}
              </h1>
              <p className="text-sm text-[#64748B]">
                Demo Payment — No Real Money Charged
              </p>
            </div>

            {booking && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-left text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Booking Reference</span>
                  <span className="font-mono font-semibold text-[#101828]">
                    {booking.booking_reference}
                  </span>
                </div>
                {payment && (
                  <div className="flex justify-between">
                    <span className="text-[#64748B]">Transaction Reference</span>
                    <span className="font-mono text-xs font-semibold text-[#101828]">
                      {payment.transaction_reference}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Amount</span>
                  <span className="font-bold text-[#101828]">
                    ${Number(booking.total_amount).toFixed(2)} USD
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64748B]">Vehicle</span>
                  <span className="font-medium text-[#101828]">
                    {booking.vehicle?.year} {booking.vehicle?.make}{" "}
                    {booking.vehicle?.model}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3">
              {!isSuccess && booking?.can_pay && (
                <Link
                  to={`/checkout/${booking.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry Simulated Payment
                </Link>
              )}
              <Link
                to={`/bookings/${bookingId}`}
                className="rounded-xl bg-[#101828] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                View Booking Details
              </Link>
              <Link
                to="/bookings"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-[#101828] hover:bg-slate-50"
              >
                My Bookings
              </Link>
            </div>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
