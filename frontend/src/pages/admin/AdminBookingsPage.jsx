import { useCallback, useEffect, useState } from "react";
import { CalendarCheck2, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import {
  ADMIN_BOOKING_TRANSITIONS,
  BOOKING_STATUS_META,
} from "../../features/bookings/bookingConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import {
  adminUpdateBookingStatus,
  fetchAllBookingsAdmin,
} from "../../services/bookingService";
import { extractApiError } from "../../services/vehicleService";

export function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [pendingConfirm, setPendingConfirm] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllBookingsAdmin({
        search: search.trim(),
        status: statusFilter,
        page,
        per_page: 15,
      });
      setBookings(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(extractApiError(err, "Unable to load all bookings."));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const executeTransition = async (bookingId, nextStatus) => {
    if (!nextStatus) return;
    setBusyId(bookingId);
    setFeedback(null);
    try {
      const resp = await adminUpdateBookingStatus(bookingId, nextStatus);
      setFeedback({ tone: "success", message: resp.message });
      setPendingConfirm(null);
      await loadBookings();
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to update booking status."),
      });
      setPendingConfirm(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleTransitionRequest = (booking, nextStatus) => {
    if (!nextStatus) return;
    if (["cancelled", "completed", "active"].includes(nextStatus)) {
      setPendingConfirm({ booking, nextStatus });
      return;
    }
    executeTransition(booking.id, nextStatus);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<StatusBadge tone="info">Administrator Bookings</StatusBadge>}
          title="Booking & Rental Operations"
          description="Monitor all customer reservations, inspect customer contact details, and manage valid rental lifecycle transitions."
        />

        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            title={feedback.tone === "success" ? "Updated" : "Transition Error"}
          >
            {feedback.message}
          </AlertBanner>
        )}

        {error && (
          <AlertBanner tone="danger" title="Unable to load bookings">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadBookings}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by booking ref, customer name/email, or vehicle..."
                className={`${INPUT_BASE_CLASS} pl-10`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter bookings by status"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Statuses</option>
              {Object.entries(BOOKING_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading all customer bookings...
          </Card>
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck2}
            title="No bookings match your filters"
            description="Customer reservations will appear here as soon as bookings are created."
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Booking &amp; Dates</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Vehicle</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Status &amp; Transition</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => {
                    const meta =
                      BOOKING_STATUS_META[b.status] ||
                      BOOKING_STATUS_META.pending_payment;
                    const nextStates = ADMIN_BOOKING_TRANSITIONS[b.status] || [];

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-semibold text-[#101828]">
                            {b.booking_reference}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {b.pickup_date} &rarr; {b.return_date} ({b.total_days}d)
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#101828]">
                            {b.customer?.full_name || `User #${b.user_id}`}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {b.customer?.email || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#101828]">
                            {b.vehicle?.year} {b.vehicle?.make} {b.vehicle?.model}
                          </p>
                          <p className="font-mono text-xs text-[#64748B]">
                            {b.vehicle?.license_plate}
                          </p>
                        </td>
                        <td className="px-4 py-4 font-semibold text-[#101828]">
                          ${Number(b.total_amount).toFixed(2)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge tone={meta.tone}>
                              {meta.label}
                            </StatusBadge>
                            {nextStates.length > 0 && (
                              <select
                                aria-label={`Update status for ${b.booking_reference}`}
                                value=""
                                disabled={busyId === b.id}
                                onChange={(e) =>
                                  handleTransitionRequest(b, e.target.value)
                                }
                                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-[#101828]"
                              >
                                <option value="">Transition to...</option>
                                {nextStates.map((st) => (
                                  <option key={st} value={st}>
                                    {BOOKING_STATUS_META[st]?.label || st}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            to={`/admin/bookings/${b.id}`}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#101828] hover:bg-slate-50"
                          >
                            Inspect
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
              itemLabel="bookings"
            />
          </Card>
        )}

        {pendingConfirm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-booking-transition-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <h2
                id="confirm-booking-transition-title"
                className="text-lg font-bold text-[#101828]"
              >
                Confirm Booking Status Change
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Update reservation{" "}
                <strong className="font-mono text-[#101828]">
                  {pendingConfirm.booking.booking_reference}
                </strong>{" "}
                from{" "}
                <strong className="text-[#101828]">
                  {BOOKING_STATUS_META[pendingConfirm.booking.status]?.label ||
                    pendingConfirm.booking.status}
                </strong>{" "}
                to{" "}
                <strong className="text-[#101828]">
                  {BOOKING_STATUS_META[pendingConfirm.nextStatus]?.label ||
                    pendingConfirm.nextStatus}
                </strong>
                ?
                {pendingConfirm.nextStatus === "cancelled" &&
                  " Completed simulated payments on this booking will be marked refunded."}
              </p>
              <div className="mt-6 flex justify-end gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setPendingConfirm(null)}
                  disabled={busyId === pendingConfirm.booking.id}
                >
                  Cancel
                </Button>
                <Button
                  variant={
                    pendingConfirm.nextStatus === "cancelled"
                      ? "danger"
                      : "primary"
                  }
                  loading={busyId === pendingConfirm.booking.id}
                  onClick={() =>
                    executeTransition(
                      pendingConfirm.booking.id,
                      pendingConfirm.nextStatus
                    )
                  }
                >
                  Confirm Update
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
