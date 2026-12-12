import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck2,
  Camera,
  Car,
  CreditCard,
  Filter,
  RefreshCw,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { AdminCharts } from "../../features/admin/AdminCharts";
import { BOOKING_STATUS_META } from "../../features/bookings/bookingConstants";
import { InspectionStatusBadge } from "../../features/inspections/InspectionStatusBadge";
import { AdminLayout } from "../../layouts/AdminLayout";
import { fetchAdminDashboard } from "../../services/adminService";
import { extractApiError } from "../../services/vehicleService";

export function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [appliedDates, setAppliedDates] = useState({ start: "", end: "" });
  const [activityPage, setActivityPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminDashboard({
        start_date: appliedDates.start || undefined,
        end_date: appliedDates.end || undefined,
        activity_page: activityPage,
        activity_per_page: 5,
      });
      setDashboard(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load administrator dashboard."));
    } finally {
      setLoading(false);
    }
  }, [appliedDates.end, appliedDates.start, activityPage]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleApplyFilter = (e) => {
    e.preventDefault();
    setActivityPage(1);
    setAppliedDates({ start: startDate, end: endDate });
  };

  const handleClearFilter = () => {
    setStartDate("");
    setEndDate("");
    setActivityPage(1);
    setAppliedDates({ start: "", end: "" });
  };

  const metrics = dashboard?.metrics;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<StatusBadge tone="info">Unified Operations Control Center</StatusBadge>}
          title="Administrator Overview"
          description="Live database metrics across fleet inventory, customer bookings, simulated payment transactions, and AI Condition Passport human reviews."
          rightSlot={
            <Button variant="outline" size="sm" onClick={loadDashboard} loading={loading}>
              {!loading && <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
              Refresh Metrics
            </Button>
          }
        />

        {/* Date-Range Filter */}
        <Card className="p-4">
          <form
            onSubmit={handleApplyFilter}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="min-w-[150px] flex-1">
              <label
                htmlFor="dash-start-date"
                className="mb-1 block text-xs font-medium text-[#64748B]"
              >
                Activity From Date
              </label>
              <input
                id="dash-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
            <div className="min-w-[150px] flex-1">
              <label
                htmlFor="dash-end-date"
                className="mb-1 block text-xs font-medium text-[#64748B]"
              >
                Activity To Date
              </label>
              <input
                id="dash-end-date"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={INPUT_BASE_CLASS}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Apply Date Filter
              </Button>
              {(appliedDates.start || appliedDates.end || startDate || endDate) && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleClearFilter}
                >
                  Clear
                </Button>
              )}
            </div>
          </form>
        </Card>

        {error && (
          <AlertBanner tone="danger" title="Dashboard Unavailable">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadDashboard}>
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {loading && !dashboard ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Card key={i} className="h-28 animate-pulse bg-slate-100" />
            ))}
          </div>
        ) : metrics ? (
          <>
            {/* KPI Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Customers
                  </p>
                  <Users className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#101828]">
                  {metrics.customers.total}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {metrics.customers.active} active accounts
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Fleet Status
                  </p>
                  <Car className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#16A34A]">
                  {metrics.vehicles.active_available}{" "}
                  <span className="text-sm font-medium text-[#64748B]">
                    / {metrics.vehicles.total} active
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {metrics.vehicles.unavailable} unavailable ({metrics.vehicles.maintenance} maint.)
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Bookings
                  </p>
                  <CalendarCheck2 className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#101828]">
                  {metrics.bookings.total}
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {metrics.bookings.pending_payment} pending · {metrics.bookings.confirmed} conf. ·{" "}
                  {metrics.bookings.active} active
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Simulated Payments
                  </p>
                  <CreditCard className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#101828]">
                  {metrics.payments.total_transactions}{" "}
                  <span className="text-xs font-normal text-[#64748B]">txns</span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  ${Number(metrics.payments.completed_simulated_total || 0).toFixed(2)} demo ·{" "}
                  {metrics.payments.failed_count} failed · {metrics.payments.refunded_count} refunded
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Passport Reviews
                  </p>
                  <Camera className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                </div>
                <p className="mt-2 text-2xl font-bold text-[#F59E0B]">
                  {metrics.inspections.pending_reviews}{" "}
                  <span className="text-xs font-normal text-[#64748B]">pending</span>
                </p>
                <p className="mt-1 text-xs text-[#64748B]">
                  {metrics.inspections.observations_verified} verified ·{" "}
                  {metrics.inspections.observations_dismissed} dismissed
                </p>
              </Card>
            </div>

            {/* Secondary Lifecycle & Fairness Note */}
            <AlertBanner tone="info" title="Simulated Totals & AI Oversight Reminder">
              Payment figures reflect simulated hackathon demo transactions only (not
              real revenue). Condition Passport observations never charge customers
              or mutate financial records automatically.
            </AlertBanner>

            {/* Charts */}
            <AdminCharts charts={dashboard.charts} />

            {/* Paginated Recent Activity */}
            <div className="grid gap-6 xl:grid-cols-2">
              <Card className="overflow-hidden p-0">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#101828]">
                      Recent Booking Activity
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Latest reservations and payment states.
                    </p>
                  </div>
                  <Link
                    to="/admin/bookings"
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Manage All
                  </Link>
                </div>

                {dashboard.recent_bookings.items.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#64748B]">
                    No bookings recorded in this view.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {dashboard.recent_bookings.items.map((b) => {
                      const meta =
                        BOOKING_STATUS_META[b.status] ||
                        BOOKING_STATUS_META.pending_payment;
                      return (
                        <div
                          key={b.id}
                          className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-slate-50/70"
                        >
                          <div className="min-w-0">
                            <Link
                              to={`/admin/bookings/${b.id}`}
                              className="font-mono font-semibold text-[#2563EB] hover:underline"
                            >
                              {b.booking_reference}
                            </Link>
                            <p className="truncate text-[#101828]">
                              {b.customer?.full_name || `User #${b.user_id}`} ·{" "}
                              {b.vehicle?.make} {b.vehicle?.model}
                            </p>
                            <p className="text-[#64748B]">
                              {b.pickup_date} &rarr; {b.return_date}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                            <p className="mt-1 font-semibold text-[#101828]">
                              ${Number(b.total_amount).toFixed(2)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <PaginationControls
                  pagination={dashboard.recent_bookings.pagination}
                  onPageChange={setActivityPage}
                  itemLabel="bookings"
                />
              </Card>

              <Card className="overflow-hidden p-0">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-[#101828]">
                      Recent Condition Passport Activity
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Latest pre- and post-rental inspections.
                    </p>
                  </div>
                  <Link
                    to="/admin/inspections"
                    className="text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    Open Queue
                  </Link>
                </div>

                {dashboard.recent_inspections.items.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#64748B]">
                    No Condition Passport inspections recorded in this view.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {dashboard.recent_inspections.items.map((insp) => (
                      <div
                        key={insp.id}
                        className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs hover:bg-slate-50/70"
                      >
                        <div className="min-w-0">
                          <Link
                            to={`/admin/inspections/${insp.id}`}
                            className="font-mono font-semibold text-[#2563EB] hover:underline"
                          >
                            {insp.booking_reference}
                          </Link>
                          <p className="truncate text-[#101828]">
                            {insp.customer?.full_name || "Customer"} ·{" "}
                            {insp.vehicle?.make} {insp.vehicle?.model}
                          </p>
                          <p className="capitalize text-[#64748B]">
                            {insp.inspection_stage.replace("_", "-")} ·{" "}
                            {insp.damage_reports?.length || 0} observation(s)
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <InspectionStatusBadge status={insp.overall_status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <PaginationControls
                  pagination={dashboard.recent_inspections.pagination}
                  onPageChange={setActivityPage}
                  itemLabel="inspections"
                />
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
