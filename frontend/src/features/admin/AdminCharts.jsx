import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";

const BOOKING_LABELS = {
  pending_payment: { label: "Pending Payment", color: "bg-[#F59E0B]" },
  confirmed: { label: "Confirmed", color: "bg-[#16A34A]" },
  active: { label: "Active Rental", color: "bg-[#2563EB]" },
  completed: { label: "Completed", color: "bg-[#06B6D4]" },
  cancelled: { label: "Cancelled", color: "bg-slate-400" },
  payment_failed: { label: "Payment Failed", color: "bg-[#DC2626]" },
};

const PAYMENT_LABELS = {
  completed: { label: "Completed (Demo)", color: "bg-[#16A34A]" },
  failed: { label: "Failed (Demo)", color: "bg-[#DC2626]" },
  refunded: { label: "Refunded (Demo)", color: "bg-[#06B6D4]" },
  pending: { label: "Pending (Demo)", color: "bg-[#F59E0B]" },
};

const REVIEW_LABELS = {
  pending_review: { label: "Pending Review", color: "bg-[#F59E0B]" },
  verified_by_admin: { label: "Verified by Admin", color: "bg-[#16A34A]" },
  dismissed_by_admin: { label: "Dismissed by Admin", color: "bg-slate-400" },
  requires_further_evidence: { label: "Needs Further Evidence", color: "bg-[#2563EB]" },
};

function DistributionBars({ title, subtitle, badge, rows, labelMap, emptyText, valueFormatter }) {
  const total = rows.reduce((sum, item) => sum + (item.count || 0), 0);

  return (
    <Card className="flex flex-col justify-between space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#101828]">{title}</h3>
          {subtitle && <p className="text-xs text-[#64748B]">{subtitle}</p>}
        </div>
        {badge}
      </div>

      {total === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-6 text-center text-xs text-[#64748B]">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => {
            const key = row.status || row.category;
            const meta = labelMap?.[key] || {
              label: String(key || "Other").replaceAll("_", " "),
              color: "bg-[#2563EB]",
            };
            const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium capitalize text-[#101828]">
                    {meta.label}
                  </span>
                  <span className="text-[#64748B]">
                    {valueFormatter ? valueFormatter(row, pct) : `${row.count} (${pct}%)`}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all ${meta.color}`}
                    style={{ width: `${row.count > 0 ? Math.max(4, pct) : 0}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export function AdminCharts({ charts }) {
  const overTime = charts?.bookings_over_time || [];
  const maxBookings = Math.max(...overTime.map((d) => d.bookings), 1);

  return (
    <div className="space-y-6">
      {/* Row 1: Bookings Over Time + Booking Status */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#101828]">
                Bookings Over Time
              </h3>
              <p className="text-xs text-[#64748B]">
                Daily reservation counts and simulated booking totals from database records.
              </p>
            </div>
            <StatusBadge tone="neutral">{overTime.length} active day(s)</StatusBadge>
          </div>

          {overTime.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center text-xs text-[#64748B]">
              No reservations recorded for the selected date range.
            </div>
          ) : (
            <div className="overflow-x-auto pb-1">
              <div className="flex w-full items-end gap-3 pt-4" style={{ minHeight: "170px" }}>
                {overTime.map((point) => {
                  const heightPct = Math.max(
                    12,
                    Math.round((point.bookings / maxBookings) * 100)
                  );
                  return (
                    <div
                      key={point.date}
                      className="flex flex-1 flex-col items-center gap-1.5"
                    >
                      <span className="text-[11px] font-semibold text-[#101828]">
                        {point.bookings}
                      </span>
                      <div className="flex h-28 w-full max-w-[44px] items-end rounded-lg bg-slate-100 p-1">
                        <div
                          className="w-full rounded-md bg-[#2563EB] transition-all"
                          style={{ height: `${heightPct}%` }}
                          title={`${point.date}: ${point.bookings} booking(s) · $${Number(point.simulated_booking_total || 0).toFixed(2)} simulated`}
                        />
                      </div>
                      <span className="text-[10px] text-[#64748B]">
                        {point.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        <DistributionBars
          title="Booking Status Distribution"
          subtitle="Lifecycle breakdown across reservations."
          rows={charts?.booking_status_distribution || []}
          labelMap={BOOKING_LABELS}
          emptyText="No bookings found in this window."
        />
      </div>

      {/* Row 2: Vehicle Categories + Simulated Payments + Condition Passport Observations */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <DistributionBars
          title="Vehicle Category Distribution"
          subtitle="Active & maintenance fleet by category (excludes retired)."
          rows={charts?.vehicle_category_distribution || []}
          emptyText="No non-retired vehicles in inventory."
        />

        <DistributionBars
          title="Simulated Payment Status"
          subtitle="Demo ledger only — not real financial revenue."
          badge={<StatusBadge tone="warning">Simulated</StatusBadge>}
          rows={charts?.payment_status_distribution || []}
          labelMap={PAYMENT_LABELS}
          emptyText="No simulated payments recorded."
          valueFormatter={(row, pct) =>
            `${row.count} (${pct}%) · $${Number(row.simulated_amount || 0).toFixed(0)} demo`
          }
        />

        <DistributionBars
          title="Condition Passport Observations"
          subtitle="Human-in-the-loop review status across observations."
          badge={<StatusBadge tone="info">Human Review</StatusBadge>}
          rows={charts?.inspection_review_distribution || []}
          labelMap={REVIEW_LABELS}
          emptyText="No AI damage observations recorded yet."
        />
      </div>
    </div>
  );
}
