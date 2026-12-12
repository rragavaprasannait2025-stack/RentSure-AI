import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Car,
  CheckCircle2,
  Fuel,
  Gauge,
  MapPin,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { VEHICLE_STATUS_META } from "../features/vehicles/vehicleConstants";
import { MainLayout } from "../layouts/MainLayout";
import { resolveBackendAssetUrl } from "../services/api";
import { extractApiError, fetchVehicleById } from "../services/vehicleService";

export function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [vehicle, setVehicle] = useState(null);
  const [activeImageUrl, setActiveImageUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchVehicleById(id);
      setVehicle(data);
      const firstImg =
        data.primary_image_url || data.images?.[0]?.image_url || null;
      setActiveImageUrl(firstImg);
    } catch (err) {
      setError(extractApiError(err, "Unable to load vehicle details."));
      setVehicle(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const statusMeta = vehicle
    ? VEHICLE_STATUS_META[vehicle.status] || VEHICLE_STATUS_META.available
    : null;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/vehicles"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Fleet Discovery
          </Link>
        </div>

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-5 animate-pulse">
            <div className="h-80 rounded-2xl bg-slate-200 lg:col-span-3" />
            <div className="h-80 rounded-2xl bg-slate-200 lg:col-span-2" />
          </div>
        ) : error ? (
          <AlertBanner tone="danger" title="Vehicle details unavailable">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadDetail}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        ) : vehicle ? (
          <div className="grid gap-6 lg:grid-cols-5">
            {/* Gallery & Description */}
            <div className="space-y-6 lg:col-span-3">
              <Card className="overflow-hidden p-0">
                <div className="relative h-72 w-full bg-slate-100 sm:h-96">
                  {activeImageUrl ? (
                    <img
                      src={resolveBackendAssetUrl(activeImageUrl)}
                      alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center text-[#64748B]">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#101828] text-white">
                        <Car
                          className="h-8 w-8 text-[#06B6D4]"
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-3 text-sm font-medium text-[#101828]">
                        {vehicle.year} {vehicle.make} {vehicle.model}
                      </p>
                      <p className="text-xs text-[#64748B]">
                        No gallery images uploaded yet
                      </p>
                    </div>
                  )}
                </div>

                {vehicle.images && vehicle.images.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto border-t border-slate-100 bg-white p-3">
                    {vehicle.images.map((img) => {
                      const selected = img.image_url === activeImageUrl;
                      return (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setActiveImageUrl(img.image_url)}
                          className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                            selected
                              ? "border-[#2563EB]"
                              : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={resolveBackendAssetUrl(img.image_url)}
                            alt="Vehicle gallery thumbnail"
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card className="space-y-4">
                <h2 className="text-lg font-semibold text-[#101828]">
                  Vehicle Overview &amp; Included Features
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {vehicle.description ||
                    "Standard RentSure AI fleet vehicle covered by pre-rental and post-rental Condition Passport documentation."}
                </p>

                {vehicle.features && vehicle.features.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {vehicle.features.map((feat) => (
                      <span
                        key={feat}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-[#F8FAFC] px-3 py-1 text-xs font-medium text-[#101828]"
                      >
                        <CheckCircle2
                          className="h-3.5 w-3.5 text-[#16A34A]"
                          aria-hidden="true"
                        />
                        {feat}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            {/* Specs & Rental Summary */}
            <div className="space-y-6 lg:col-span-2">
              <Card className="space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                      {vehicle.category} · {vehicle.year}
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-[#101828]">
                      {vehicle.make} {vehicle.model}
                    </h1>
                  </div>
                  <StatusBadge tone={statusMeta.tone}>
                    {statusMeta.label}
                  </StatusBadge>
                </div>

                <div className="flex items-baseline justify-between rounded-xl bg-[#F8FAFC] p-4">
                  <span className="text-sm font-medium text-[#64748B]">
                    Daily Rental Rate
                  </span>
                  <div>
                    <span className="text-2xl font-bold text-[#101828]">
                      ${Number(vehicle.daily_rate).toFixed(2)}
                    </span>
                    <span className="text-xs text-[#64748B]"> / day</span>
                  </div>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Location
                    </dt>
                    <dd className="mt-1 font-semibold text-[#101828]">
                      {vehicle.location}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Users className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Capacity
                    </dt>
                    <dd className="mt-1 font-semibold text-[#101828]">
                      {vehicle.seats} seats
                    </dd>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Settings2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Transmission
                    </dt>
                    <dd className="mt-1 font-semibold capitalize text-[#101828]">
                      {vehicle.transmission}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Fuel className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Fuel Type
                    </dt>
                    <dd className="mt-1 font-semibold capitalize text-[#101828]">
                      {vehicle.fuel_type}
                    </dd>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="flex items-center gap-1.5 text-xs text-[#64748B]">
                      <Gauge className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      Mileage
                    </dt>
                    <dd className="mt-1 font-semibold text-[#101828]">
                      {Number(vehicle.mileage).toLocaleString()} mi
                    </dd>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-3">
                    <dt className="text-xs text-[#64748B]">Registration</dt>
                    <dd className="mt-1 font-mono text-xs font-semibold text-[#101828]">
                      {vehicle.license_plate}
                    </dd>
                  </div>
                </dl>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs text-[#101828]">
                  <div className="flex items-center gap-2 font-semibold text-[#16A34A]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    AI Vehicle Condition Passport Protected
                  </div>
                  <p className="mt-1 text-[#64748B]">
                    Pre-rental and post-rental photos are documented separately;
                    any potential observations require human admin verification.
                  </p>
                </div>

                {vehicle.status === "maintenance" || vehicle.status === "retired" ? (
                  <Button
                    disabled
                    className="w-full"
                    title="Vehicle is unavailable while in maintenance or retired"
                  >
                    Currently {statusMeta.label}
                  </Button>
                ) : isAdmin ? (
                  <Link
                    to={`/admin/vehicles/${vehicle.id}/edit`}
                    className="inline-flex w-full items-center justify-center rounded-xl bg-[#101828] px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Edit Vehicle in Admin
                  </Link>
                ) : (
                  <Button
                    className="w-full"
                    onClick={() => navigate(`/booking/${vehicle.id}`)}
                  >
                    Check Dates &amp; Reserve Vehicle
                  </Button>
                )}
              </Card>
            </div>
          </div>
        ) : null}
      </div>
    </MainLayout>
  );
}
