import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Printer, RefreshCw, ShieldCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { StatusBadge } from "../components/common/StatusBadge";
import { BeforeAfterComparison } from "../features/inspections/BeforeAfterComparison";
import { DamageObservationCard } from "../features/inspections/DamageObservationCard";
import { InspectionStatusBadge } from "../features/inspections/InspectionStatusBadge";
import { AI_SERVICE_STATUS_LABELS } from "../features/inspections/inspectionConstants";
import { MainLayout } from "../layouts/MainLayout";
import { fetchInspectionReport } from "../services/inspectionService";
import { extractApiError } from "../services/vehicleService";

export function InspectionReportPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInspectionReport(id);
      setReport(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to generate Condition Passport report."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const insp = report?.inspection;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to={`/inspections/${id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Inspection Workspace
          </Link>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print Report
          </Button>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Compiling Condition Passport report...
          </Card>
        ) : error ? (
          <AlertBanner tone="danger" title="Report Unavailable">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadReport}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        ) : report && insp ? (
          <div className="space-y-6">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
                      RentSure AI Vehicle Condition Passport Report
                    </span>
                  </div>
                  <h1 className="mt-1 text-2xl font-bold text-[#101828]">
                    {insp.vehicle?.year} {insp.vehicle?.make}{" "}
                    {insp.vehicle?.model}
                  </h1>
                  <p className="font-mono text-xs text-[#64748B]">
                    Booking: {insp.booking_reference} · Plate:{" "}
                    {insp.vehicle?.license_plate}
                  </p>
                </div>
                <InspectionStatusBadge status={insp.overall_status} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <p className="font-semibold text-[#64748B]">Pre-Rental Phase</p>
                  <p className="mt-1 font-bold text-[#101828]">
                    {report.phases?.pre_rental?.overall_status || "Not recorded"}
                  </p>
                  <p className="text-[#64748B]">
                    {report.phases?.pre_rental?.images_count ?? 0} photo(s)
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <p className="font-semibold text-[#64748B]">Post-Rental Phase</p>
                  <p className="mt-1 font-bold text-[#101828]">
                    {report.phases?.post_rental?.overall_status || "Not recorded"}
                  </p>
                  <p className="text-[#64748B]">
                    {report.phases?.post_rental?.images_count ?? 0} photo(s)
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <p className="font-semibold text-[#64748B]">AI Service Status</p>
                  <p className="mt-1 font-bold text-[#101828]">
                    {AI_SERVICE_STATUS_LABELS[insp.ai_service_status] ||
                      insp.ai_service_status}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] p-3">
                  <p className="font-semibold text-[#64748B]">AI Observations</p>
                  <p className="mt-1 font-bold text-[#101828]">
                    {report.review_summary?.total_observations ?? 0} total
                  </p>
                </div>
              </div>

              {insp.ai_summary && (
                <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    Preliminary AI Assessment Summary
                  </p>
                  <p className="mt-1 text-[#101828]">{insp.ai_summary}</p>
                </div>
              )}

              {insp.comparison_limitations &&
                insp.comparison_limitations.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs text-[#92400E]">
                    <p className="font-semibold">Recorded AI Limitations:</p>
                    <ul className="mt-1 list-disc pl-4 space-y-0.5">
                      {insp.comparison_limitations.map((lim, i) => (
                        <li key={i}>{lim}</li>
                      ))}
                    </ul>
                  </div>
                )}

              {insp.admin_notes && (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-xs">
                  <p className="font-semibold text-[#101828]">
                    Administrator Review Log
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[#64748B]">
                    {insp.admin_notes}
                  </p>
                </div>
              )}
            </Card>

            <AlertBanner tone="warning" title="Fairness & Human Verification Notice">
              {report.disclaimer}
            </AlertBanner>

            <BeforeAfterComparison pairedComparison={insp.paired_comparison} />

            {insp.damage_reports && insp.damage_reports.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#101828]">
                    Observations &amp; Administrator Decisions
                  </h2>
                  <StatusBadge tone="neutral">
                    Human Review Preserved
                  </StatusBadge>
                </div>
                {insp.damage_reports.map((obs) => (
                  <DamageObservationCard key={obs.id} observation={obs} />
                ))}
              </div>
            ) : (
              <Card className="p-5 text-sm text-[#64748B]">
                No AI damage observations are attached to this report.
              </Card>
            )}
          </div>
        ) : null}
      </div>
    </MainLayout>
  );
}
