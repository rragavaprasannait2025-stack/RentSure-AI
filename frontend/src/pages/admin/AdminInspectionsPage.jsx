import { useCallback, useEffect, useState } from "react";
import { Camera, RefreshCw, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { InspectionStatusBadge } from "../../features/inspections/InspectionStatusBadge";
import { AI_SERVICE_STATUS_LABELS } from "../../features/inspections/inspectionConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import { fetchAdminInspections } from "../../services/inspectionService";
import { extractApiError } from "../../services/vehicleService";

export function AdminInspectionsPage() {
  const [inspections, setInspections] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadInspections = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminInspections({
        search: search.trim(),
        status: statusFilter,
        stage: stageFilter,
        page,
        per_page: 15,
      });
      setInspections(data.items || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(extractApiError(err, "Unable to load admin inspections."));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, stageFilter]);

  useEffect(() => {
    loadInspections();
  }, [loadInspections]);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="info">Administrator Inspection Review</StatusBadge>
          }
          title="Vehicle Condition Passports"
          description="Inspect customer before/after photographs, review preliminary AI observations, and record human administrator decisions."
        />

        {error && (
          <AlertBanner tone="danger" title="Failed to load inspections">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadInspections}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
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
                placeholder="Search by booking ref, customer, or vehicle..."
                className={`${INPUT_BASE_CLASS} pl-10`}
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by inspection stage"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Stages</option>
              <option value="pre_rental">Pre-Rental (Before)</option>
              <option value="post_rental">Post-Rental (After)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by inspection status"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Statuses</option>
              <option value="flagged_for_review">Flagged for Review</option>
              <option value="fallback_manual_review">Manual Review Required</option>
              <option value="submitted">Submitted</option>
              <option value="cleared">Cleared</option>
              <option value="admin_reviewed">Admin Reviewed</option>
              <option value="pending_images">Draft</option>
            </select>
          </div>
        </Card>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading inspections queue...
          </Card>
        ) : inspections.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="No Condition Passport inspections found"
            description="Customer pre-rental and post-rental inspections will appear here for oversight and human review."
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Booking &amp; Vehicle</th>
                    <th className="px-4 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Stage</th>
                    <th className="px-4 py-3.5">AI &amp; Observations</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {inspections.map((insp) => (
                    <tr key={insp.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <p className="font-mono text-xs font-semibold text-[#101828]">
                          {insp.booking_reference}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {insp.vehicle?.year} {insp.vehicle?.make}{" "}
                          {insp.vehicle?.model}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-[#101828]">
                          {insp.customer?.full_name || "—"}
                        </p>
                        <p className="text-xs text-[#64748B]">
                          {insp.customer?.email || "—"}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge tone="neutral">
                          {insp.inspection_stage === "pre_rental"
                            ? "Pre-Rental"
                            : "Post-Rental"}
                        </StatusBadge>
                      </td>
                      <td className="px-4 py-4 text-xs text-[#64748B]">
                        <p className="font-medium text-[#101828]">
                          {insp.damage_reports?.length || 0} observation(s)
                        </p>
                        <p>
                          {AI_SERVICE_STATUS_LABELS[insp.ai_service_status] ||
                            insp.ai_service_status}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <InspectionStatusBadge status={insp.overall_status} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={`/admin/inspections/${insp.id}`}
                          className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationControls
              pagination={pagination}
              onPageChange={setPage}
              itemLabel="inspections"
            />
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
