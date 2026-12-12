import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ImagePlus, Star, Trash2, Upload } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { SectionHeader } from "../../components/common/SectionHeader";
import { StatusBadge } from "../../components/common/StatusBadge";
import { VehicleForm } from "../../features/vehicles/VehicleForm";
import { AdminLayout } from "../../layouts/AdminLayout";
import { resolveBackendAssetUrl } from "../../services/api";
import {
  createVehicle,
  deleteVehicleImage,
  extractApiError,
  fetchVehicleById,
  updateVehicle,
  uploadVehicleImage,
} from "../../services/vehicleService";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function AdminVehicleFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [vehicle, setVehicle] = useState(null);
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [makePrimary, setMakePrimary] = useState(true);
  const [feedback, setFeedback] = useState(null);

  const loadVehicle = useCallback(async () => {
    if (!isEdit) return;
    setLoading(true);
    try {
      const data = await fetchVehicleById(id);
      setVehicle(data);
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Unable to load vehicle for editing."),
      });
    } finally {
      setLoading(false);
    }
  }, [id, isEdit]);

  useEffect(() => {
    loadVehicle();
  }, [loadVehicle]);

  const handleSaveVehicle = async (payload) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      if (isEdit) {
        const resp = await updateVehicle(id, payload);
        setVehicle(resp.data.vehicle);
        setFeedback({ tone: "success", message: resp.message });
      } else {
        const resp = await createVehicle(payload);
        const created = resp.data.vehicle;
        navigate(`/admin/vehicles/${created.id}/edit`, {
          replace: true,
          state: { justCreated: true },
        });
      }
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to save vehicle."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setFeedback({
        tone: "danger",
        message: "Select a valid JPEG, PNG, or WebP image file.",
      });
      e.target.value = "";
      return;
    }
    if (file.size > MAX_BYTES) {
      setFeedback({
        tone: "danger",
        message: "Image exceeds the 5 MB per-file size limit.",
      });
      e.target.value = "";
      return;
    }
    setFeedback(null);
    setSelectedFile(file);
  };

  const handleUploadImage = async (e) => {
    e.preventDefault();
    if (!selectedFile || !vehicle) return;
    setUploading(true);
    setFeedback(null);
    try {
      const resp = await uploadVehicleImage(
        vehicle.id,
        selectedFile,
        makePrimary
      );
      setVehicle(resp.data.vehicle);
      setSelectedFile(null);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to upload vehicle image."),
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (imageId) => {
    if (!vehicle) return;
    setUploading(true);
    setFeedback(null);
    try {
      const resp = await deleteVehicleImage(vehicle.id, imageId);
      setVehicle(resp.data.vehicle);
      setFeedback({ tone: "success", message: resp.message });
    } catch (err) {
      setFeedback({
        tone: "danger",
        message: extractApiError(err, "Failed to remove vehicle image."),
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <Link
            to="/admin/vehicles"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Fleet Inventory
          </Link>
        </div>

        <SectionHeader
          badge={
            <StatusBadge tone="info">
              {isEdit ? "Edit Vehicle" : "New Vehicle"}
            </StatusBadge>
          }
          title={
            isEdit
              ? vehicle
                ? `Edit ${vehicle.year} ${vehicle.make} ${vehicle.model}`
                : "Edit Vehicle"
              : "Add Vehicle to Fleet"
          }
          description={
            isEdit
              ? "Update vehicle attributes, pricing, operational status, and gallery photos."
              : "Create a persistent vehicle record first, then upload gallery photos."
          }
        />

        {feedback && (
          <AlertBanner
            tone={feedback.tone}
            title={feedback.tone === "success" ? "Saved" : "Action Failed"}
          >
            {feedback.message}
          </AlertBanner>
        )}

        <Card>
          {loading ? (
            <p className="py-8 text-center text-sm text-[#64748B]">
              Loading vehicle record...
            </p>
          ) : (
            <VehicleForm
              key={vehicle?.id || "new"}
              initialData={vehicle}
              onSubmit={handleSaveVehicle}
              submitting={submitting}
              submitLabel={isEdit ? "Save Changes" : "Create Vehicle"}
              onCancel={() => navigate("/admin/vehicles")}
            />
          )}
        </Card>

        {/* Image Management Panel (Edit Mode) */}
        {isEdit && vehicle && (
          <Card className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ImagePlus className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-semibold text-[#101828]">
                    Vehicle Gallery Images
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Accepts JPEG, PNG, or WebP files up to 5 MB.
                  </p>
                </div>
              </div>
              <StatusBadge tone="neutral">
                {vehicle.images?.length || 0} uploaded
              </StatusBadge>
            </div>

            <form
              onSubmit={handleUploadImage}
              className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={handleFilePick}
                  aria-label="Choose vehicle image file"
                  className="text-xs text-[#64748B] file:mr-3 file:rounded-lg file:border-0 file:bg-[#101828] file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-slate-800"
                />
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#101828]">
                  <input
                    type="checkbox"
                    checked={makePrimary}
                    onChange={(e) => setMakePrimary(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                  />
                  Set as primary image
                </label>
              </div>
              <Button
                type="submit"
                size="sm"
                loading={uploading}
                disabled={!selectedFile}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Upload Image
              </Button>
            </form>

            {vehicle.images && vehicle.images.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
                {vehicle.images.map((img) => (
                  <div
                    key={img.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="relative h-36 bg-slate-100">
                      <img
                        src={resolveBackendAssetUrl(img.image_url)}
                        alt="Uploaded vehicle photo"
                        className="h-full w-full object-cover"
                      />
                      {img.is_primary && (
                        <div className="absolute left-2 top-2">
                          <StatusBadge tone="success">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Primary
                          </StatusBadge>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-xs text-[#64748B]">
                        Image #{img.id}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={uploading}
                        onClick={() => handleDeleteImage(img.id)}
                        className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B]">
                No images uploaded yet for this vehicle.
              </p>
            )}
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
