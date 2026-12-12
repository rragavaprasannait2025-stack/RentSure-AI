import { useCallback, useEffect, useState } from "react";
import { CreditCard, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { PAYMENT_STATUS_META } from "../../features/bookings/bookingConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import { fetchAllPaymentsAdmin } from "../../services/paymentService";
import { extractApiError } from "../../services/vehicleService";
import { formatTimestamp } from "../../utils/formatters";

export function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllPaymentsAdmin({
        search: search.trim(),
        status: statusFilter,
        page,
        per_page: 15,
      });
      setPayments(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(extractApiError(err, "Unable to load simulated payment records."));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={<StatusBadge tone="warning">Demo Payment Ledger</StatusBadge>}
          title="Simulated Payment Records"
          description="Audit all simulated payment attempts, refunds, and transaction references. No real money or card credentials are processed."
        />

        {error && (
          <AlertBanner tone="danger" title="Unable to load payments">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadPayments}>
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
                placeholder="Search by transaction ref, booking ref, or customer..."
                className={`${INPUT_BASE_CLASS} pl-10`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter payments by status"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Payment Statuses</option>
              <option value="completed">Completed (Demo)</option>
              <option value="failed">Failed (Demo)</option>
              <option value="refunded">Refunded (Demo)</option>
            </select>
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading simulated payment ledger...
          </Card>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No simulated payment records found"
            description="Simulated checkout transactions will appear here once customers submit payments."
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Transaction Ref</th>
                    <th className="px-4 py-3.5">Booking</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => {
                    const meta =
                      PAYMENT_STATUS_META[p.status] ||
                      PAYMENT_STATUS_META.pending;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-semibold text-[#101828]">
                            {p.transaction_reference}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            Simulated: {p.is_simulated ? "Yes" : "No"} ·{" "}
                            {formatTimestamp(p.paid_at || p.created_at)}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <Link
                            to={`/admin/bookings/${p.booking_id}`}
                            className="font-mono text-xs font-semibold text-[#2563EB] hover:underline"
                          >
                            {p.booking_reference}
                          </Link>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#101828]">
                            {p.customer?.full_name || `User #${p.user_id}`}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {p.customer?.email || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4 capitalize text-xs text-[#64748B]">
                          {p.payment_method.replace("_", " ")}
                        </td>
                        <td className="px-4 py-4 font-semibold text-[#101828]">
                          ${Number(p.amount).toFixed(2)} {p.currency}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge tone={meta.tone}>
                            {meta.label}
                          </StatusBadge>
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
              itemLabel="simulated transactions"
            />
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
