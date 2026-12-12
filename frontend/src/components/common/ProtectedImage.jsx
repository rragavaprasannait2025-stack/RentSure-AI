import { useEffect, useState } from "react";
import { ImageOff, Loader2 } from "lucide-react";
import { apiClient } from "../../services/api";

export function ProtectedImage({
  src,
  alt,
  className = "h-full w-full object-cover",
}) {
  const [objectUrl, setObjectUrl] = useState(null);
  const [loading, setLoading] = useState(Boolean(src));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!src) {
      setObjectUrl(null);
      setLoading(false);
      return;
    }

    let revoked = false;
    let createdUrl = null;
    setLoading(true);
    setFailed(false);

    const relativeApiPath = src.startsWith("/api/")
      ? src.replace(/^\/api/, "")
      : src;

    apiClient
      .get(relativeApiPath, { responseType: "blob" })
      .then((res) => {
        if (revoked) return;
        createdUrl = URL.createObjectURL(res.data);
        setObjectUrl(createdUrl);
      })
      .catch(() => {
        if (!revoked) setFailed(true);
      })
      .finally(() => {
        if (!revoked) setLoading(false);
      });

    return () => {
      revoked = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [src]);

  if (loading) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-[#64748B]">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
      </div>
    );
  }

  if (failed || !objectUrl) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-slate-100 text-[#64748B]">
        <ImageOff className="h-5 w-5" aria-hidden="true" />
        <span className="mt-1 text-[11px]">Image unavailable</span>
      </div>
    );
  }

  return <img src={objectUrl} alt={alt} className={className} />;
}
