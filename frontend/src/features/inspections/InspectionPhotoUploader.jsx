import { useEffect, useState } from "react";
import { Camera, FolderUp, Trash2, Upload } from "lucide-react";
import { AlertBanner } from "../../components/common/AlertBanner";
import { Button } from "../../components/common/Button";
import { ImagePreview } from "./ImagePreview";
import { INSPECTION_ANGLES } from "./inspectionConstants";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

export function InspectionPhotoUploader({
  angleKey,
  existingImage = null,
  editable = false,
  onUpload,
  onDelete,
  busy = false,
}) {
  const angleMeta =
    INSPECTION_ANGLES.find((a) => a.key === angleKey) || INSPECTION_ANGLES[0];

  const [stagedFile, setStagedFile] = useState(null);
  const [stagedPreviewUrl, setStagedPreviewUrl] = useState(null);
  const [progress, setProgress] = useState(0);
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    setStagedFile(null);
    setStagedPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setLocalError(null);
    setProgress(0);
  }, [angleKey]);

  useEffect(() => {
    return () => {
      if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
    };
  }, [stagedPreviewUrl]);

  const handleSelectFile = (e) => {
    const file = e.target.files?.[0] || null;
    setLocalError(null);
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalError("Please choose a valid JPEG, PNG, or WebP photograph.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_BYTES) {
      setLocalError("Photograph exceeds the 5 MB per-image size limit.");
      e.target.value = "";
      return;
    }

    if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
    setStagedFile(file);
    setStagedPreviewUrl(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleConfirmUpload = async () => {
    if (!stagedFile) return;
    setProgress(10);
    setLocalError(null);
    const ok = await onUpload(angleKey, stagedFile, (pct) => setProgress(pct));
    if (ok) {
      if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
      setStagedFile(null);
      setStagedPreviewUrl(null);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#101828]">
            {angleMeta.label} Angle
          </h3>
          <p className="mt-0.5 text-xs text-[#64748B]">{angleMeta.instruction}</p>
        </div>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#64748B] border border-slate-200">
          {angleMeta.required ? "Required Angle" : "Optional Angle"}
        </span>
      </div>

      {localError && <AlertBanner tone="danger">{localError}</AlertBanner>}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Saved Server Image */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Saved Photograph
          </p>
          {existingImage ? (
            <div className="space-y-2">
              <ImagePreview
                protectedUrl={existingImage.image_url}
                alt={`${angleMeta.label} saved inspection photo`}
                caption={`${angleMeta.label} (${existingImage.image_stage})`}
              />
              <div className="flex items-center justify-between text-xs text-[#64748B]">
                <span>
                  {Math.round((existingImage.file_size_bytes || 0) / 1024)} KB ·{" "}
                  {existingImage.mime_type}
                </span>
                {editable && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={() => onDelete(existingImage.id)}
                    className="text-[#DC2626] hover:bg-red-50 hover:text-[#DC2626]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-4 text-center text-xs text-[#64748B]">
              <Camera className="mb-2 h-6 w-6 text-slate-400" aria-hidden="true" />
              No photograph uploaded for {angleMeta.label} yet.
            </div>
          )}
        </div>

        {/* Staged Preview & Controls */}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {editable ? "Capture or Replace Photo" : "Submission Locked"}
          </p>

          {stagedPreviewUrl ? (
            <div className="space-y-2">
              <ImagePreview
                localPreviewUrl={stagedPreviewUrl}
                alt={`${angleMeta.label} staged preview`}
                caption={`${angleMeta.label} (Preview before upload)`}
              />
              {progress > 0 && (
                <div className="w-full overflow-hidden rounded-full bg-slate-200 h-2">
                  <div
                    className="h-full bg-[#2563EB] transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    if (stagedPreviewUrl) URL.revokeObjectURL(stagedPreviewUrl);
                    setStagedFile(null);
                    setStagedPreviewUrl(null);
                  }}
                >
                  Discard Preview
                </Button>
                <Button
                  size="sm"
                  loading={busy}
                  onClick={handleConfirmUpload}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {existingImage ? "Replace Saved Photo" : "Upload Photograph"}
                </Button>
              </div>
            </div>
          ) : editable ? (
            <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 text-center">
              <p className="text-xs text-[#64748B]">
                JPEG, PNG, or WebP up to 5 MB. Preview before saving.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#101828] px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800">
                  <Camera className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                  Camera Capture
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    onChange={handleSelectFile}
                    className="sr-only"
                  />
                </label>

                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-[#101828] hover:bg-slate-50">
                  <FolderUp className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  Select File
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleSelectFile}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="flex h-48 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-center text-xs text-[#64748B]">
              This inspection is submitted. Uploaded photographs are locked for
              audit integrity.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
