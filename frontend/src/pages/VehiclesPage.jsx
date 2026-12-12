import { useCallback, useEffect, useState } from "react";
import {
  Car,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { EmptyState } from "../components/common/EmptyState";
import { INPUT_BASE_CLASS } from "../components/common/FormField";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { VehicleCard } from "../features/vehicles/VehicleCard";
import {
  FUEL_TYPE_OPTIONS,
  SORT_OPTIONS,
  TRANSMISSION_OPTIONS,
  VEHICLE_CATEGORIES,
} from "../features/vehicles/vehicleConstants";
import { MainLayout } from "../layouts/MainLayout";
import { extractApiError, fetchVehicles } from "../services/vehicleService";

function VehicleGridSkeleton() {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading vehicles">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs animate-pulse"
        >
          <div className="h-44 w-full bg-slate-200/80" />
          <div className="space-y-3 p-5">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-3 w-32 rounded bg-slate-200" />
            <div className="h-9 w-full rounded-xl bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function VehiclesPage() {
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [category, setCategory] = useState("all");
  const [transmission, setTransmission] = useState("all");
  const [fuelType, setFuelType] = useState("all");
  const [minSeats, setMinSeats] = useState("all");
  const [maxPrice, setMaxPrice] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOption, setSortOption] = useState("created_at:desc");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [page, setPage] = useState(1);

  const [vehicles, setVehicles] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 9,
    total_items: 0,
    total_pages: 1,
    has_next: false,
    has_prev: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Debounce search input slightly for smooth typing
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [sortBy, sortOrder] = sortOption.split(":");
    try {
      const data = await fetchVehicles({
        search: searchTerm,
        category,
        transmission,
        fuel_type: fuelType,
        min_seats: minSeats,
        max_price: maxPrice,
        status: statusFilter,
        sort_by: sortBy,
        sort_order: sortOrder,
        page,
        per_page: 9,
      });
      setVehicles(data.items || []);
      setPagination(
        data.pagination || {
          page: 1,
          per_page: 9,
          total_items: 0,
          total_pages: 1,
          has_next: false,
          has_prev: false,
        }
      );
    } catch (err) {
      setError(extractApiError(err, "Unable to load vehicle inventory."));
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [
    searchTerm,
    category,
    transmission,
    fuelType,
    minSeats,
    maxPrice,
    statusFilter,
    sortOption,
    page,
  ]);

  useEffect(() => {
    loadVehicles();
  }, [loadVehicles]);

  const resetFilters = () => {
    setSearchInput("");
    setSearchTerm("");
    setCategory("all");
    setTransmission("all");
    setFuelType("all");
    setMinSeats("all");
    setMaxPrice("all");
    setStatusFilter("all");
    setSortOption("created_at:desc");
    setPage(1);
  };

  const hasActiveFilters =
    searchTerm !== "" ||
    category !== "all" ||
    transmission !== "all" ||
    fuelType !== "all" ||
    minSeats !== "all" ||
    maxPrice !== "all" ||
    statusFilter !== "all";

  return (
    <MainLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="success">
              Live Fleet Inventory · SQLite Database
            </StatusBadge>
          }
          title="Vehicle Fleet Discovery"
          description="Explore live vehicles stored in the RentSure AI database. Filter by category, drivetrain, seating, and daily rate."
          rightSlot={
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              {showAdvanced ? "Hide Filters" : "More Filters"}
            </Button>
          }
        />

        {/* Search, Primary Filters, and Sorting */}
        <Card className="space-y-4 p-5">
          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label
                htmlFor="vehicle-search"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
              >
                Search brand, model, or location
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                  aria-hidden="true"
                />
                <input
                  id="vehicle-search"
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="e.g. Corolla, Airport, Electric..."
                  className={`${INPUT_BASE_CLASS} pl-10`}
                />
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="rate-filter"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
              >
                Max Daily Rate
              </label>
              <select
                id="rate-filter"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  setPage(1);
                }}
                className={INPUT_BASE_CLASS}
              >
                <option value="all">Any Price</option>
                <option value="60">Up to $60 / day</option>
                <option value="85">Up to $85 / day</option>
                <option value="120">Up to $120 / day</option>
                <option value="200">Up to $200 / day</option>
              </select>
            </div>

            <div className="md:col-span-4">
              <label
                htmlFor="sort-vehicles"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
              >
                Sort Results
              </label>
              <select
                id="sort-vehicles"
                value={sortOption}
                onChange={(e) => {
                  setSortOption(e.target.value);
                  setPage(1);
                }}
                className={INPUT_BASE_CLASS}
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {showAdvanced && (
            <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="transmission-filter"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
                >
                  Transmission
                </label>
                <select
                  id="transmission-filter"
                  value={transmission}
                  onChange={(e) => {
                    setTransmission(e.target.value);
                    setPage(1);
                  }}
                  className={INPUT_BASE_CLASS}
                >
                  <option value="all">All Transmissions</option>
                  {TRANSMISSION_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fuel-filter"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
                >
                  Fuel Type
                </label>
                <select
                  id="fuel-filter"
                  value={fuelType}
                  onChange={(e) => {
                    setFuelType(e.target.value);
                    setPage(1);
                  }}
                  className={INPUT_BASE_CLASS}
                >
                  <option value="all">All Fuel Types</option>
                  {FUEL_TYPE_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="seats-filter"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
                >
                  Minimum Seats
                </label>
                <select
                  id="seats-filter"
                  value={minSeats}
                  onChange={(e) => {
                    setMinSeats(e.target.value);
                    setPage(1);
                  }}
                  className={INPUT_BASE_CLASS}
                >
                  <option value="all">Any Capacity</option>
                  <option value="4">4+ Seats</option>
                  <option value="5">5+ Seats</option>
                  <option value="7">7+ Seats</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="status-filter"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#64748B]"
                >
                  Availability
                </label>
                <select
                  id="status-filter"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className={INPUT_BASE_CLASS}
                >
                  <option value="all">All Active Fleet</option>
                  <option value="available">Available Now</option>
                  <option value="rented">Currently Rented</option>
                  <option value="maintenance">In Maintenance</option>
                </select>
              </div>
            </div>
          )}

          {/* Category Chips & Summary */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Vehicle category filter"
            >
              {VEHICLE_CATEGORIES.map((cat) => {
                const active = category === cat.value;
                return (
                  <button
                    key={cat.value}
                    type="button"
                    onClick={() => {
                      setCategory(cat.value);
                      setPage(1);
                    }}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#101828] text-white"
                        : "bg-slate-100 text-[#64748B] hover:bg-slate-200 hover:text-[#101828]"
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Clear filters
                </button>
              )}
              <span className="text-xs font-medium text-[#64748B]">
                {loading
                  ? "Loading..."
                  : `${pagination.total_items} vehicle${
                      pagination.total_items === 1 ? "" : "s"
                    } found`}
              </span>
            </div>
          </div>
        </Card>

        {/* Error State (No Fake Fallback) */}
        {error && (
          <AlertBanner tone="danger" title="Failed to load vehicles from backend">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadVehicles}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {/* Loading / Empty / Results */}
        {loading ? (
          <VehicleGridSkeleton />
        ) : !error && vehicles.length === 0 ? (
          <EmptyState
            icon={Car}
            title="No vehicles match your search criteria"
            description="Adjust your search keywords, category selection, or price ceiling to view available RentSure AI vehicles."
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={resetFilters}>
                  Reset All Filters
                </Button>
              ) : null
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vehicles.map((vehicle) => (
                <VehicleCard key={vehicle.id} vehicle={vehicle} />
              ))}
            </div>

            {/* Pagination Controls */}
            {pagination.total_pages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
                <span className="text-xs font-medium text-[#64748B]">
                  Page {pagination.page} of {pagination.total_pages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.has_prev}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!pagination.has_next}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </MainLayout>
  );
}
