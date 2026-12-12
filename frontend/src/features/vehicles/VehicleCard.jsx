import {
  ArrowRight,
  Car,
  Fuel,
  MapPin,
  Settings2,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { resolveBackendAssetUrl } from "../../services/api";
import { VEHICLE_STATUS_META } from "./vehicleConstants";

export function VehicleCard({ vehicle }) {
  const statusMeta =
    VEHICLE_STATUS_META[vehicle.status] || VEHICLE_STATUS_META.available;
  const imageUrl = resolveBackendAssetUrl(vehicle.primary_image_url);

  return (
    <Card className="flex flex-col justify-between overflow-hidden p-0">
      <div>
        {/* Media / Visual Header */}
        <div className="relative h-44 w-full overflow-hidden border-b border-slate-100 bg-[#F8FAFC]">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100/70 text-[#64748B]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#101828] text-white shadow-xs">
                <Car className="h-6 w-6 text-[#06B6D4]" aria-hidden="true" />
              </div>
              <span className="mt-2 text-xs font-medium capitalize">
                {vehicle.category} · {vehicle.year}
              </span>
            </div>
          )}

          <div className="absolute left-3 top-3">
            <StatusBadge tone={statusMeta.tone}>{statusMeta.label}</StatusBadge>
          </div>
          <div className="absolute right-3 top-3 rounded-lg bg-[#101828]/85 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-xs">
            ${Number(vehicle.daily_rate).toFixed(0)}/day
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {vehicle.category} · {vehicle.year}
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-[#101828]">
              {vehicle.make} {vehicle.model}
            </h3>
            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
              <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>{vehicle.location}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F8FAFC] p-2.5 text-xs text-[#64748B]">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 shrink-0 text-[#101828]" aria-hidden="true" />
              <span>{vehicle.seats} seats</span>
            </div>
            <div className="flex items-center gap-1.5 capitalize">
              <Settings2 className="h-3.5 w-3.5 shrink-0 text-[#101828]" aria-hidden="true" />
              <span className="truncate">{vehicle.transmission}</span>
            </div>
            <div className="flex items-center gap-1.5 capitalize">
              <Fuel className="h-3.5 w-3.5 shrink-0 text-[#101828]" aria-hidden="true" />
              <span className="truncate">{vehicle.fuel_type}</span>
            </div>
          </div>

          {Array.isArray(vehicle.features) && vehicle.features.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {vehicle.features.slice(0, 3).map((feat) => (
                <span
                  key={feat}
                  className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#64748B]"
                >
                  {feat}
                </span>
              ))}
              {vehicle.features.length > 3 && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                  +{vehicle.features.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-3.5">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
          <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
          Passport Ready
        </span>
        <Link
          to={`/vehicles/${vehicle.id}`}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
        >
          View Details
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
