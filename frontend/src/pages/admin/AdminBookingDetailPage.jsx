import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Camera, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import {
  ADMIN_BOOKING_TRANSITIONS,
  BOOKING_STATUS_META,
  PAYMENT_STATUS_META,
} from "../../features/bookings/bookingConstants";
import { InspectionStatusBadge } from "../../features/inspections/InspectionStatusBadge";
import { AdminLayout } from "../../layouts/AdminLayout";
import {
  adminUpdateBookingStatus,
  fetchBookingById,
} from "../../services/bookingService";
import { fetchMyInspections } from "../../services/inspectionService";
import { extractApiError } from "../../services/vehicleService";

export function AdminBookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [inspections, setInspections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, inspItems] = await Promise.all([
        fetchBookingById(id),
        fetchMyInspections({ booking_id: id }).catch(() => []),
      ]);
      setBooking(data);
      setInspections(inspItems);
    } catch (err) {
      setError(extractApiError(err, "Unable to load booking details."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadBooking();
  }, [loadBooking]);

  const handleTransition = async (nextStatus) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await adminUpdateBookingStatus(id, nextStatus);
      setBooking(resp.data.booking);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to update booking status."),
      });
    } finally {
      setBusy(false);
    }
  };

  const statusMeta = booking
    ? BOOKING_STATUS_META[booking.status] || BOOKING_STATUS_META.pending_payment
    : null;
  const nextStates = booking
    ? ADMIN_BOOKING_TRANSITIONS[booking.status] || []
    : [];

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to All Bookings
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
              title={`Admin View · ${booking.booking_reference}`}
              description={`${booking.vehicle?.year} ${booking.vehicle?.make} ${booking.vehicle?.model} (${booking.vehicle?.license_plate})`}
              rightSlot={
                nextStates.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {nextStates.map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={st === "cancelled" ? "outline" : "primary"}
                        loading={busy}
                        onClick={() => handleTransition(st)}
                      >
                        Mark {BOOKING_STATUS_META[st]?.label || st}
                      </Button>
                    ))}
                  </div>
                )
              }
            />

            {feedback && (
              <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="space-y-3">
                <h2 className="text-base font-semibold text-[#101828]">
                  Customer Information
                </h2>
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-[#64748B]">Full Name</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.customer?.full_name || `User #${booking.user_id}`}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Email</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.customer?.email || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#64748B]">Phone</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.customer?.phone || "Not provided"}
                    </dd>
                  </div>
                </dl>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-semibold text-[#101828]">
                  Rental &amp; Pricing Breakdown
                </h2>
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-[#64748B]">Dates</dt>
                    <dd className="font-medium text-[#101828]">
                      {booking.pickup_date} &rarr; {booking.return_date}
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
                  <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-[#101828]">
                    <dt>Total</dt>
                    <dd className="text-[#2563EB]">
                      ${Number(booking.total_amount).toFixed(2)}
                    </dd>
                  </div>
                </dl>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-semibold text-[#101828]">
                  Simulated Payments
                </h2>
                {booking.payments && booking.payments.length > 0 ? (
                  <div className="space-y-2.5">
                    {booking.payments.map((p) => {
                      const pm =
                        PAYMENT_STATUS_META[p.status] ||
                        PAYMENT_STATUS_META.pending;
                      return (
                        <div
                          key={p.id}
                          className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#101828]">
                              {p.transaction_reference}
                            </span>
                            <StatusBadge tone={pm.tone}>{pm.label}</StatusBadge>
                          </div>
                          <p className="mt-1 text-[#64748B]">
                            ${Number(p.amount).toFixed(2)} {p.currency} ·{" "}
                            {p.payment_method}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    No simulated payment records yet.
                  </p>
                )}
              </Card>
            </div>

            {/* Linked Condition Passport Inspections */}
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                  <h2 className="text-base font-semibold text-[#101828]">
                    Condition Passport Inspections
                  </h2>
                </div>
                <Link
                  to="/admin/inspections"
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Open All Reviews
                </Link>
              </div>
              {inspections.length === 0 ? (
                <p className="text-xs text-[#64748B]">
                  No Condition Passport inspections have been started for this reservation yet.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {inspections.map((insp) => (
                    <div
                      key={insp.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold capitalize text-[#101828]">
                          {insp.inspection_stage.replace("_", "-")} Inspection
                        </p>
                        <p className="mt-0.5 text-[#64748B]">
                          {insp.damage_reports?.length || 0} observation(s) · AI:{" "}
                          {insp.ai_service_status}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <InspectionStatusBadge status={insp.overall_status} />
                        <Link
                          to={`/admin/inspections/${insp.id}`}
                          className="rounded-lg bg-[#2563EB] px-2.5 py-1.5 font-medium text-white hover:bg-blue-700"
                        >
                          Review
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
