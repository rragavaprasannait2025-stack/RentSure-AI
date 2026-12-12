import { useState } from "react";
import { Maximize2, X } from "lucide-react";
import { ProtectedImage } from "../../components/common/ProtectedImage";

export function ImagePreview({
  protectedUrl = null,
  localPreviewUrl = null,
  alt = "Inspection photograph",
  caption = "",
  heightClass = "h-48",
}) {
  const [zoomed, setZoomed] = useState(false);
  const hasImage = Boolean(localPreviewUrl || protectedUrl);

  if (!hasImage) {
    return null;
  }

  return (
    <>
      <div
        className={`group relative ${heightClass} w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100`}
      >
        {localPreviewUrl ? (
          <img
            src={localPreviewUrl}
            alt={alt}
            className="h-full w-full object-cover"
          />
        ) : (
          <ProtectedImage
            src={protectedUrl}
            alt={alt}
            className="h-full w-full object-cover"
          />
        )}
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label={`Zoom ${alt}`}
          className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-[#101828]/80 px-2.5 py-1 text-[11px] font-medium text-white opacity-90 transition-opacity hover:bg-[#101828]"
        >
          <Maximize2 className="h-3 w-3" aria-hidden="true" />
          Zoom
        </button>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={alt}
          onClick={() => setZoomed(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-sm font-semibold text-[#101828]">
                {caption || alt}
              </p>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Close full-size image"
                className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#101828]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex max-h-[78vh] items-center justify-center overflow-auto rounded-xl bg-slate-900">
              {localPreviewUrl ? (
                <img
                  src={localPreviewUrl}
                  alt={alt}
                  className="max-h-[75vh] w-auto object-contain"
                />
              ) : (
                <ProtectedImage
                  src={protectedUrl}
                  alt={alt}
                  className="max-h-[75vh] w-auto object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
