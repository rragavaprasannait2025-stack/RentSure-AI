import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, FileText, RefreshCw, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../../components/common/FormField";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { AdminReviewPanel } from "../../features/inspections/AdminReviewPanel";
import { BeforeAfterComparison } from "../../features/inspections/BeforeAfterComparison";
import { DamageObservationCard } from "../../features/inspections/DamageObservationCard";
import { InspectionStatusBadge } from "../../features/inspections/InspectionStatusBadge";
import { InspectionTimeline } from "../../features/inspections/InspectionTimeline";
import { AI_SERVICE_STATUS_LABELS } from "../../features/inspections/inspectionConstants";
import { AdminLayout } from "../../layouts/AdminLayout";
import {
  analyzeInspection,
  fetchAdminInspectionById,
  reviewDamageReport,
  saveAdminInspectionNotes,
} from "../../services/inspectionService";
import { extractApiError } from "../../services/vehicleService";

export function AdminInspectionDetailPage() {
  const { id } = useParams();
  const [inspection, setInspection] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [manualNote, setManualNote] = useState("");
  const [manualStatus, setManualStatus] = useState("");

  const loadInspection = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminInspectionById(id);
      setInspection(data);
    } catch (err) {
      setError(extractApiError(err, "Unable to load inspection."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInspection();
  }, [loadInspection]);

  const handleReviewSubmit = async (reportId, payload) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await reviewDamageReport(reportId, payload);
      setInspection(resp.data.inspection);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to save observation review."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!manualNote.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await saveAdminInspectionNotes(id, {
        admin_notes: manualNote.trim(),
        overall_status: manualStatus || undefined,
      });
      setInspection(resp.data.inspection);
      setManualNote("");
      setManualStatus("");
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to save administrator notes."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyze = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await analyzeInspection(id);
      setInspection(resp.data.inspection);
      setFeedback({
        tone:
          resp.data.inspection.ai_service_status === "completed"
            ? "success"
            : "warning",
        message: resp.message,
      });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to run AI comparison."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/admin/inspections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to All Inspections
          </Link>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading inspection review workspace...
          </Card>
        ) : error ? (
          <AlertBanner tone="danger" title="Inspection Unavailable">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <Button size="sm" variant="outline" onClick={loadInspection}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          </AlertBanner>
        ) : inspection ? (
          <>
            <SectionHeader
              badge={<InspectionStatusBadge status={inspection.overall_status} />}
              title={`Admin Review · ${inspection.booking_reference}`}
              description={`${inspection.vehicle?.year} ${inspection.vehicle?.make} ${inspection.vehicle?.model} · Customer: ${inspection.customer?.full_name || "—"} (${inspection.customer?.email || "—"})`}
              rightSlot={
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/inspections/${inspection.id}/report`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#101828] hover:bg-slate-50"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Printable Report
                  </Link>
                  {inspection.can_analyze && (
                    <Button loading={busy} onClick={handleAnalyze}>
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      Run AI Comparison
                    </Button>
                  )}
                </div>
              }
            />

            <AlertBanner tone="warning" title="Human Oversight & Fairness Policy">
              AI findings are preliminary visual observations only. Approving
              or dismissing an observation updates the audit record and never
              automatically charges the customer or mutates payments.
            </AlertBanner>

            {feedback && (
              <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner>
            )}

            <Card className="grid gap-4 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Stage</p>
                <p className="mt-0.5 font-bold text-[#101828]">
                  {inspection.inspection_stage}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">
                  AI Service Status
                </p>
                <p className="mt-0.5 font-bold text-[#101828]">
                  {AI_SERVICE_STATUS_LABELS[inspection.ai_service_status] ||
                    inspection.ai_service_status}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#64748B]">
                  Odometer / Fuel
                </p>
                <p className="mt-0.5 font-bold text-[#101828]">
                  {inspection.odometer_reading ?? "—"} mi ·{" "}
                  {inspection.fuel_level || "—"}
                </p>
              </div>
            </Card>

            <BeforeAfterComparison
              pairedComparison={inspection.paired_comparison}
            />

            {/* Observations with AdminReviewPanel */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#101828]">
                  AI Observations ({inspection.damage_reports?.length || 0})
                </h2>
                <StatusBadge tone="neutral">Audit Trail Enabled</StatusBadge>
              </div>

              {inspection.damage_reports &&
              inspection.damage_reports.length > 0 ? (
                inspection.damage_reports.map((obs) => (
                  <DamageObservationCard key={obs.id} observation={obs}>
                    <AdminReviewPanel
                      observation={obs}
                      onSubmitReview={handleReviewSubmit}
                      busy={busy}
                    />
                  </DamageObservationCard>
                ))
              ) : (
                <Card className="p-5 text-sm text-[#64748B]">
                  No AI observations were generated for this inspection. Use the
                  manual administrator notes form below to record your human
                  inspection outcome.
                </Card>
              )}
            </div>

            {/* Manual Admin Notes & Resolution */}
            <Card className="space-y-4">
              <h2 className="text-base font-semibold text-[#101828]">
                Administrator Inspection Notes
              </h2>
              {inspection.admin_notes && (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs whitespace-pre-line text-[#101828]">
                  {inspection.admin_notes}
                </div>
              )}
              <form onSubmit={handleSaveNotes} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-3">
                  <FormField
                    id="adm-insp-note"
                    label="Add Administrator Note"
                    className="sm:col-span-2"
                    required
                  >
                    <input
                      id="adm-insp-note"
                      type="text"
                      value={manualNote}
                      onChange={(e) => setManualNote(e.target.value)}
                      placeholder="Record manual inspection verification or follow-up request..."
                      className={INPUT_BASE_CLASS}
                    />
                  </FormField>

                  <FormField
                    id="adm-insp-status"
                    label="Manual Resolution (Optional)"
                  >
                    <select
                      id="adm-insp-status"
                      value={manualStatus}
                      onChange={(e) => setManualStatus(e.target.value)}
                      className={INPUT_BASE_CLASS}
                    >
                      <option value="">Keep Current Status</option>
                      <option value="cleared">Cleared (No Damage)</option>
                      <option value="admin_reviewed">Admin Reviewed</option>
                      <option value="flagged_for_review">Flagged for Review</option>
                    </select>
                  </FormField>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={busy}>
                    Save Administrator Notes
                  </Button>
                </div>
              </form>
            </Card>

            <InspectionTimeline inspection={inspection} />
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
