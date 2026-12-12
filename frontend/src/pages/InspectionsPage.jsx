import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Camera, FileText, RefreshCw, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { EmptyState } from "../components/common/EmptyState";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { InspectionStatusBadge } from "../features/inspections/InspectionStatusBadge";
import { MainLayout } from "../layouts/MainLayout";
import { fetchMyBookings } from "../services/bookingService";
import { fetchMyInspections } from "../services/inspectionService";
import { extractApiError } from "../services/vehicleService";

export function InspectionsPage() {
  const [inspections, setInspections] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [inspItems, bookingItems] = await Promise.all([
        fetchMyInspections(),
        fetchMyBookings("all"),
      ]);
      setInspections(inspItems);
      setBookings(bookingItems);
    } catch (err) {
      setError(extractApiError(err, "Unable to load your Condition Passports."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const eligibleBookings = bookings.filter((b) =>
    ["confirmed", "active", "completed"].includes(b.status)
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        <SectionHeader
          badge={
            <StatusBadge tone="info">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              AI Vehicle Condition Passport
            </StatusBadge>
          }
          title="My Vehicle Inspections"
          description="Document pre-rental and post-rental vehicle condition with angle-matched photographs, AI visual observations, and human-verified reports."
          rightSlot={
            <Link
              to="/bookings"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#101828] hover:bg-slate-50"
            >
              View Bookings
            </Link>
          }
        />

        {error && (
          <AlertBanner tone="danger" title="Failed to load inspections">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadData}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        )}

        {/* Quick Start from Eligible Bookings */}
        {eligibleBookings.length > 0 && (
          <Card className="space-y-4">
            <h2 className="text-base font-semibold text-[#101828]">
              Confirmed &amp; Active Bookings Ready for Passport
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {eligibleBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="font-mono text-xs font-semibold text-[#64748B]">
                      {b.booking_reference}
                    </p>
                    <p className="text-sm font-bold text-[#101828]">
                      {b.vehicle?.year} {b.vehicle?.make} {b.vehicle?.model}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {b.pickup_date} &rarr; {b.return_date}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/bookings/${b.id}/inspection/before`}
                      className="rounded-lg bg-[#101828] px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                    >
                      Before (Pre-Rental)
                    </Link>
                    <Link
                      to={`/bookings/${b.id}/inspection/after`}
                      className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      After (Post-Rental)
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Inspection Sessions */}
        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading Condition Passport sessions...
          </Card>
        ) : inspections.length === 0 ? (
          <EmptyState
            icon={Camera}
            title="No vehicle inspections recorded yet"
            description="Confirm a booking first, then start a pre-rental ('before') inspection at pickup and a post-rental ('after') inspection at return."
            action={
              <Link
                to="/bookings"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Go to My Bookings
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {inspections.map((insp) => (
              <Card key={insp.id} className="p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#64748B]">
                        {insp.booking_reference}
                      </span>
                      <StatusBadge tone="neutral">
                        {insp.inspection_stage === "pre_rental"
                          ? "Pre-Rental (Before)"
                          : "Post-Rental (After)"}
                      </StatusBadge>
                      <InspectionStatusBadge status={insp.overall_status} />
                    </div>
                    <h3 className="text-base font-bold text-[#101828]">
                      {insp.vehicle?.year} {insp.vehicle?.make}{" "}
                      {insp.vehicle?.model}
                    </h3>
                    <p className="text-xs text-[#64748B]">
                      {insp.images?.length || 0} photograph(s) uploaded ·{" "}
                      {insp.damage_reports?.length || 0} AI observation(s)
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/inspections/${insp.id}/report`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Report
                    </Link>
                    <Link
                      to={`/inspections/${insp.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </MainLayout>
  );
}
