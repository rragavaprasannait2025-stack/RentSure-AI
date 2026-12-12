import { ArrowRight, Car, CheckCircle2, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "../../components/common/Card";
import { StatusBadge } from "../../components/common/StatusBadge";
import { resolveBackendAssetUrl } from "../../services/api";

export function RecommendationCard({ item }) {
  const {
    vehicle,
    deterministic_score: score,
    pricing_estimate: pricing,
    is_price_estimate: isEstimate,
    available_for_dates: available,
    match_reasons: reasons = [],
    mismatch_notes: mismatches = [],
  } = item;

  const imageUrl = resolveBackendAssetUrl(vehicle.primary_image_url);

  return (
    <Card className="overflow-hidden p-0">
      <div className="grid sm:grid-cols-12">
        {/* Image / Visual */}
        <div className="relative h-44 bg-slate-100 sm:col-span-4 sm:h-auto">
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={vehicle.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full min-h-[160px] flex-col items-center justify-center bg-slate-100 text-[#64748B]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101828] text-white">
                <Car className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
              </div>
              <span className="mt-1.5 text-xs capitalize">
                {vehicle.category}
              </span>
            </div>
          )}
          <div className="absolute left-3 top-3">
            <StatusBadge tone="info">App Fit: {score}/100</StatusBadge>
          </div>
        </div>

        {/* Details */}
        <div className="flex flex-col justify-between space-y-3 p-5 sm:col-span-8">
          <div className="space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-[#101828]">
                  {vehicle.name}
                </h3>
                <p className="flex items-center gap-1 text-xs text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  {vehicle.location} · {vehicle.seats} seats ·{" "}
                  <span className="capitalize">{vehicle.transmission}</span> ·{" "}
                  <span className="capitalize">{vehicle.fuel_type}</span>
                </p>
              </div>
              <StatusBadge tone={available ? "success" : "warning"}>
                {available ? "Available" : vehicle.status}
              </StatusBadge>
            </div>

            {/* Explanations */}
            {reasons.length > 0 && (
              <ul className="space-y-1 text-xs text-[#101828]">
                {reasons.slice(0, 3).map((r) => (
                  <li key={r} className="flex items-center gap-1.5">
                    <CheckCircle2
                      className="h-3.5 w-3.5 shrink-0 text-[#16A34A]"
                      aria-hidden="true"
                    />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            )}

            {mismatches.length > 0 && (
              <p className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-[#B45309]">
                Note: {mismatches.join(" · ")}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div>
              <p className="text-xs text-[#64748B]">
                ${Number(vehicle.daily_rate).toFixed(2)}/day ·{" "}
                {isEstimate ? "Est." : "Quote"} ({pricing.total_days}d incl.{" "}
                {pricing.tax_percentage}% tax)
              </p>
              <p className="text-base font-bold text-[#2563EB]">
                {pricing.formatted_total}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                to={`/vehicles/${vehicle.id}`}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50"
              >
                View Vehicle
              </Link>
              <Link
                to={`/booking/${vehicle.id}`}
                className="inline-flex items-center gap-1 rounded-xl bg-[#2563EB] px-3 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                Reserve
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
