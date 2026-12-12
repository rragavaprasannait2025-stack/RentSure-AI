import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppMeta } from "../../context/AppContext";
import { StatusBadge } from "../common/StatusBadge";

export function Navbar({ apiStatus }) {
  const { appName, tagline } = useAppMeta();

  const statusBadgeProps =
    apiStatus === "healthy"
      ? { tone: "success", label: "API Connected" }
      : apiStatus === "checking"
        ? { tone: "info", label: "Checking API" }
        : { tone: "danger", label: "API Offline" };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 focus:outline-none">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#101828] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-[#101828]">
                {appName}
              </span>
              <span className="hidden rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#64748B] sm:inline-block">
                Foundation v0.1
              </span>
            </div>
            <p className="text-xs text-[#64748B]">{tagline}</p>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          <StatusBadge tone={statusBadgeProps.tone}>
            <span
              className={`h-2 w-2 rounded-full ${
                apiStatus === "healthy"
                  ? "bg-[#16A34A]"
                  : apiStatus === "checking"
                    ? "bg-[#2563EB] animate-pulse"
                    : "bg-[#DC2626]"
              }`}
            />
            {statusBadgeProps.label}
          </StatusBadge>
        </div>
      </div>
    </header>
  );
}
