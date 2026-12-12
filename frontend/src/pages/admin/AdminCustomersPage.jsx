import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, Users, X } from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { BOOKING_STATUS_META } from "../../features/bookings/bookingConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import {
  fetchAdminCustomerDetail,
  fetchAdminCustomers,
} from "../../services/adminService";
import { extractApiError } from "../../services/vehicleService";

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedDetail, setSelectedDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminCustomers({
        search: search.trim(),
        status: statusFilter,
        sort_by: sortBy,
        sort_order: sortBy === "full_name" ? "asc" : "desc",
        page,
        per_page: 12,
      });
      setCustomers(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(extractApiError(err, "Unable to load customer directory."));
    } finally {
      setLoading(false);
    }
  }, [page, search, sortBy, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleOpenDetail = async (customerId) => {
    setDetailLoading(true);
    setDetailError(null);
    try {
      const data = await fetchAdminCustomerDetail(customerId);
      setSelectedDetail(data);
    } catch (err) {
      setDetailError(extractApiError(err, "Unable to load customer booking history."));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<StatusBadge tone="info">Customer Operations Directory</StatusBadge>}
          title="Registered Customers"
          description="View registered customer accounts, active status, booking counts, and reservation history. Password credentials and tokens are never exposed."
        />

        {error && (
          <AlertBanner tone="danger" title="Unable to load customers">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadCustomers}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {detailError && (
          <AlertBanner tone="danger" title="Customer Details Unavailable">
            {detailError}
          </AlertBanner>
        )}

        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-4">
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
                placeholder="Search by customer name, email, or phone..."
                className={`${INPUT_BASE_CLASS} pl-10`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter customers by account status"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Account Statuses</option>
              <option value="active">Active Accounts</option>
              <option value="inactive">Inactive Accounts</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              aria-label="Sort customers"
              className={INPUT_BASE_CLASS}
            >
              <option value="created_at">Newest Registered</option>
              <option value="booking_count">Most Bookings</option>
              <option value="full_name">Name (A–Z)</option>
            </select>
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading registered customers...
          </Card>
        ) : customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customer accounts found"
            description="Registered customer profiles matching your filters will appear here."
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Phone</th>
                    <th className="px-4 py-3.5">Account Status</th>
                    <th className="px-4 py-3.5">Bookings</th>
                    <th className="px-4 py-3.5">Simulated Demo Total</th>
                    <th className="px-5 py-3.5 text-right">History</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {customers.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#101828]">
                          {c.full_name}
                        </p>
                        <p className="text-xs text-[#64748B]">{c.email}</p>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#64748B]">
                        {c.phone || "Not provided"}
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone={c.is_active ? "success" : "neutral"}>
                          {c.is_active ? "Active" : "Inactive"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-4 font-semibold text-[#101828]">
                        {c.booking_count}
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-[#101828]">
                        ${Number(c.simulated_booking_total || 0).toFixed(2)}{" "}
                        <span className="font-normal text-[#64748B]">demo</span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          loading={detailLoading && selectedDetail?.customer?.id === c.id}
                          onClick={() => handleOpenDetail(c.id)}
                        >
                          View Bookings
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
              itemLabel="customers"
            />
          </Card>
        )}

        {/* Customer Booking History Drawer/Modal */}
        {selectedDetail && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-history-title"
          >
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <StatusBadge tone="info">Customer Profile Summary</StatusBadge>
                  <h2
                    id="customer-history-title"
                    className="mt-2 text-lg font-bold text-[#101828]"
                  >
                    {selectedDetail.customer.full_name}
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {selectedDetail.customer.email} ·{" "}
                    {selectedDetail.customer.phone || "No phone"} ·{" "}
                    {selectedDetail.customer.booking_count} booking(s) ·{" "}
                    {selectedDetail.customer.inspections_count} inspection(s)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDetail(null)}
                  aria-label="Close customer details"
                  className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#101828]"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  Reservation History
                </h3>
                {selectedDetail.bookings.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-[#64748B]">
                    This customer has not created any reservations yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedDetail.bookings.map((b) => {
                      const meta =
                        BOOKING_STATUS_META[b.status] ||
                        BOOKING_STATUS_META.pending_payment;
                      return (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-xs"
                        >
                          <div>
                            <Link
                              to={`/admin/bookings/${b.id}`}
                              onClick={() => setSelectedDetail(null)}
                              className="font-mono font-semibold text-[#2563EB] hover:underline"
                            >
                              {b.booking_reference}
                            </Link>
                            <p className="text-[#101828]">
                              {b.vehicle?.year} {b.vehicle?.make} {b.vehicle?.model}
                            </p>
                            <p className="text-[#64748B]">
                              {b.pickup_date} &rarr; {b.return_date} ({b.total_days}d)
                            </p>
                          </div>
                          <div className="text-right">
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
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
