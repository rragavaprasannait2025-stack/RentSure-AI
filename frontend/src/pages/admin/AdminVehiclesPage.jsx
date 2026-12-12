import { useCallback, useEffect, useState } from "react";
import {
  Car,
  Edit3,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { EmptyState } from "../../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../../components/common/FormField";
import { PaginationControls } from "../../components/common/PaginationControls";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { VEHICLE_STATUS_META } from "../../features/vehicles/vehicleConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import { resolveBackendAssetUrl } from "../../services/api";
import {
  deleteVehicle,
  extractApiError,
  fetchFleetSummary,
  fetchVehicles,
  updateVehicleStatus,
} from "../../services/vehicleService";

export function AdminVehiclesPage() {
  const { logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [summaryRes, listRes] = await Promise.all([
        fetchFleetSummary(),
        fetchVehicles({
          search: search.trim(),
          status: statusFilter,
          include_retired: "true",
          page,
          per_page: 12,
          sort_by: "created_at",
          sort_order: "desc",
        }),
      ]);
      setSummary(summaryRes);
      setVehicles(listRes.items || []);
      setPagination(listRes.pagination || null);
    } catch (err) {
      setError(extractApiError(err, "Failed to load admin fleet inventory."));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusChange = async (vehicleId, nextStatus) => {
    setBusyId(vehicleId);
    setFeedback(null);
    try {
      const resp = await updateVehicleStatus(vehicleId, nextStatus);
      setFeedback({ tone: "success", message: resp.message });
      await loadData();
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to update vehicle status."),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setBusyId(confirmTarget.id);
    setFeedback(null);
    try {
      const resp = await deleteVehicle(confirmTarget.id);
      setFeedback({ tone: "success", message: resp.message });
      setConfirmTarget(null);
      await loadData();
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to delete or retire vehicle."),
      });
      setConfirmTarget(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="info">
              Administrator Fleet Control
            </StatusBadge>
          }
          title="Fleet Inventory Management"
          description="Add, edit, upload photos, update operational status, and safely retire or delete RentSure AI vehicles."
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={logout}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </Button>
              <Link
                to="/admin/vehicles/new"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Vehicle
              </Link>
            </div>
          }
        />

        {/* Fleet Statistics */}
        {summary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Total Fleet
              </p>
              <p className="mt-1 text-2xl font-bold text-[#101828]">
                {summary.total}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Available
              </p>
              <p className="mt-1 text-2xl font-bold text-[#16A34A]">
                {summary.available}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Rented
              </p>
              <p className="mt-1 text-2xl font-bold text-[#F59E0B]">
                {summary.rented}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Maintenance / Retired
              </p>
              <p className="mt-1 text-2xl font-bold text-[#101828]">
                {summary.maintenance} / {summary.retired}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Avg Daily Rate
              </p>
              <p className="mt-1 text-2xl font-bold text-[#2563EB]">
                ${Number(summary.average_daily_rate || 0).toFixed(2)}
              </p>
            </Card>
          </div>
        )}

        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            title={feedback.tone === "success" ? "Operation Complete" : "Error"}
          >
            {feedback.message}
          </AlertBanner>
        )}

        {error && (
          <AlertBanner tone="danger" title="Unable to load fleet">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {/* Filter Controls */}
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
                placeholder="Search fleet by make, model, or location..."
                className={`${INPUT_BASE_CLASS} pl-10`}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter inventory by status"
              className={INPUT_BASE_CLASS}
            >
              <option value="all">All Statuses</option>
              {Object.entries(VEHICLE_STATUS_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {/* Inventory List */}
        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading fleet inventory...
          </Card>
        ) : vehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No vehicles found in inventory"
            description="Add a new vehicle or adjust your search and status filters."
            action={
              <Link
                to="/admin/vehicles/new"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Vehicle
              </Link>
            }
          />
        ) : (
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-4 py-3.5">Plate &amp; Hub</th>
                    <th className="px-4 py-3.5">Daily Rate</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {vehicles.map((vehicle) => {
                    const imgUrl = resolveBackendAssetUrl(
                      vehicle.primary_image_url
                    );
                    const meta =
                      VEHICLE_STATUS_META[vehicle.status] ||
                      VEHICLE_STATUS_META.available;

                    return (
                      <tr key={vehicle.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={`${vehicle.make} ${vehicle.model}`}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Car
                                  className="h-5 w-5 text-[#64748B]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-[#101828]">
                                {vehicle.year} {vehicle.make} {vehicle.model}
                              </p>
                              <p className="text-xs capitalize text-[#64748B]">
                                {vehicle.category} · {vehicle.transmission} ·{" "}
                                {vehicle.seats} seats
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-mono text-xs font-semibold text-[#101828]">
                            {vehicle.license_plate}
                          </p>
                          <p className="text-xs text-[#64748B]">
                            {vehicle.location}
                          </p>
                        </td>
                        <td className="px-4 py-4 font-semibold text-[#101828]">
                          ${Number(vehicle.daily_rate).toFixed(2)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            <StatusBadge tone={meta.tone}>
                              {meta.label}
                            </StatusBadge>
                            <select
                              aria-label={`Change status for ${vehicle.make} ${vehicle.model}`}
                              value={vehicle.status}
                              disabled={busyId === vehicle.id}
                              onChange={(e) =>
                                handleStatusChange(vehicle.id, e.target.value)
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-[#101828] focus:border-[#2563EB] focus:outline-none"
                            >
                              {Object.entries(VEHICLE_STATUS_META).map(
                                ([key, item]) => (
                                  <option key={key} value={key}>
                                    {item.label}
                                  </option>
                                )
                              )}
                            </select>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              to={`/admin/vehicles/${vehicle.id}/edit`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-[#101828] hover:bg-slate-50"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Link>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busyId === vehicle.id}
                              onClick={() => setConfirmTarget(vehicle)}
                              className="border-red-200 text-[#DC2626] hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </Button>
                          </div>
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
              itemLabel="vehicles"
            />
          </Card>
        )}

        {/* Destructive Confirmation Modal */}
        {confirmTarget && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
              <h2
                id="confirm-delete-title"
                className="text-lg font-bold text-[#101828]"
              >
                Confirm Vehicle Removal
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#64748B]">
                Remove{" "}
                <strong className="text-[#101828]">
                  {confirmTarget.year} {confirmTarget.make}{" "}
                  {confirmTarget.model}
                </strong>{" "}
                (<code>{confirmTarget.license_plate}</code>)? Vehicles with
                linked bookings or Condition Passport inspections are safely
                retired instead of hard-deleted.
              </p>
              <div className="mt-6 flex justify-end gap-2.5">
                <Button
                  variant="outline"
                  onClick={() => setConfirmTarget(null)}
                  disabled={busyId === confirmTarget.id}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  loading={busyId === confirmTarget.id}
                  onClick={handleConfirmDelete}
                >
                  Confirm Delete / Retire
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
