import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileText,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { useHealth } from "../context/HealthContext";
import { BeforeAfterComparison } from "../features/inspections/BeforeAfterComparison";
import { DamageObservationCard } from "../features/inspections/DamageObservationCard";
import { InspectionAngleSelector } from "../features/inspections/InspectionAngleSelector";
import { InspectionPhotoUploader } from "../features/inspections/InspectionPhotoUploader";
import { InspectionStatusBadge } from "../features/inspections/InspectionStatusBadge";
import { InspectionStepper } from "../features/inspections/InspectionStepper";
import { InspectionTimeline } from "../features/inspections/InspectionTimeline";
import { AI_SERVICE_STATUS_LABELS } from "../features/inspections/inspectionConstants";
import { MainLayout } from "../layouts/MainLayout";
import {
  analyzeInspection,
  deleteInspectionImage,
  fetchInspectionById,
  submitInspection,
  uploadInspectionImage,
} from "../services/inspectionService";
import { extractApiError } from "../services/vehicleService";

export function InspectionDetailPage() {
  const { id } = useParams();
  const { healthData } = useHealth();

  const [inspection, setInspection] = useState(null);
  const [selectedAngle, setSelectedAngle] = useState("front");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const loadInspection = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInspectionById(id);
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

  const handleUploadAngle = async (angleKey, file, onProgress) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await uploadInspectionImage(id, angleKey, file, onProgress);
      setInspection(resp.data.inspection);
      setFeedback({ tone: "success", message: resp.message });
      return true;
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to upload photograph."),
      });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await deleteInspectionImage(id, imageId);
      setInspection(resp.data.inspection);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to remove photograph."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmSubmit = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const resp = await submitInspection(id);
      setInspection(resp.data.inspection);
      setConfirmSubmitOpen(false);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setConfirmSubmitOpen(false);
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to submit inspection."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleAnalyze = async () => {
    setAnalyzing(true);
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
        message: extractApiError(err, "AI comparison could not run."),
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const uploadedByAngle = new Map(
    (inspection?.images || []).map((img) => [img.angle_label, img])
  );
  const uploadedAnglesSet = new Set(uploadedByAngle.keys());
  const aiConfigured = Boolean(healthData?.ai_service?.configured);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/inspections"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to My Inspections
          </Link>
        </div>

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading Condition Passport workspace...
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
              title={`${
                inspection.inspection_stage === "pre_rental"
                  ? "Pre-Rental (Before)"
                  : "Post-Rental (After)"
              } Passport · ${inspection.booking_reference}`}
              description={`${inspection.vehicle?.year} ${inspection.vehicle?.make} ${inspection.vehicle?.model} (${inspection.vehicle?.license_plate})`}
              rightSlot={
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to={`/inspections/${inspection.id}/report`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-[#101828] hover:bg-slate-50"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Condition Report
                  </Link>

                  {inspection.is_editable && (
                    <Button
                      disabled={!inspection.can_submit || busy}
                      onClick={() => setConfirmSubmitOpen(true)}
                      title={
                        inspection.can_submit
                          ? "Lock and submit inspection"
                          : "Upload all 6 required angles to submit"
                      }
                    >
                      <Send className="h-4 w-4" aria-hidden="true" />
                      Submit Inspection
                    </Button>
                  )}

                  {inspection.can_analyze && (
                    <Button
                      variant="navy"
                      loading={analyzing}
                      onClick={handleAnalyze}
                    >
                      <Sparkles className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                      Run AI Comparison
                    </Button>
                  )}
                </div>
              }
            />

            <InspectionStepper inspection={inspection} />

            {feedback && (
              <AlertBanner tone={feedback.tone}>{feedback.message}</AlertBanner>
            )}

            {/* AI Availability Banner */}
            {inspection.inspection_stage === "post_rental" && (
              <AlertBanner
                tone={aiConfigured ? "info" : "warning"}
                title={
                  aiConfigured
                    ? "Gemini AI Comparison Ready (Human Verification Required)"
                    : "AI Service in Fallback Mode (Manual Review)"
                }
              >
                {AI_SERVICE_STATUS_LABELS[inspection.ai_service_status] ||
                  inspection.ai_service_status}
                {inspection.ai_summary ? ` — ${inspection.ai_summary}` : ""}
              </AlertBanner>
            )}

            {/* Angle Capture Section */}
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">
                    Vehicle Angle Capture ({uploadedAnglesSet.size} uploaded)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    {inspection.missing_required_angles.length === 0
                      ? "All 6 required angles uploaded."
                      : `${inspection.missing_required_angles.length} required angle(s) remaining before submission.`}
                  </p>
                </div>
                {inspection.inspection_stage === "pre_rental" &&
                  !inspection.is_editable && (
                    <Link
                      to={`/bookings/${inspection.booking_id}/inspection/after`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Start Post-Rental Inspection
                    </Link>
                  )}
              </div>

              <InspectionAngleSelector
                selectedAngle={selectedAngle}
                onSelectAngle={setSelectedAngle}
                uploadedAngles={uploadedAnglesSet}
              />

              <InspectionPhotoUploader
                angleKey={selectedAngle}
                existingImage={uploadedByAngle.get(selectedAngle) || null}
                editable={inspection.is_editable}
                onUpload={handleUploadAngle}
                onDelete={handleDeleteImage}
                busy={busy}
              />
            </Card>

            {/* Side-by-Side Comparison (Post-Rental) */}
            {inspection.inspection_stage === "post_rental" && (
              <BeforeAfterComparison
                pairedComparison={inspection.paired_comparison}
              />
            )}

            {/* AI Observations */}
            {inspection.damage_reports && inspection.damage_reports.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#101828]">
                    AI Observations &amp; Human Review Status
                  </h2>
                  <StatusBadge tone="warning">
                    Preliminary Only — Admin Review Required
                  </StatusBadge>
                </div>
                {inspection.damage_reports.map((obs) => (
                  <DamageObservationCard key={obs.id} observation={obs} />
                ))}
              </div>
            )}

            <InspectionTimeline inspection={inspection} />

            {/* Irreversible Submission Confirmation */}
            {confirmSubmitOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
                role="dialog"
                aria-modal="true"
                aria-labelledby="confirm-insp-submit"
              >
                <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
                  <h2
                    id="confirm-insp-submit"
                    className="text-lg font-bold text-[#101828]"
                  >
                    Submit &amp; Lock Inspection?
                  </h2>
                  <p className="mt-2 text-sm text-[#64748B]">
                    Once submitted, uploaded photographs cannot be added,
                    replaced, or deleted. Confirm that all 6 required angles are
                    clear and accurate.
                  </p>
                  <div className="mt-6 flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setConfirmSubmitOpen(false)}
                      disabled={busy}
                    >
                      Review Photos
                    </Button>
                    <Button loading={busy} onClick={handleConfirmSubmit}>
                      Confirm Submission
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : null}
      </div>
    </MainLayout>
  );
}
