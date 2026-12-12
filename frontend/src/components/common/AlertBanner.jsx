import { AlertCircle, CheckCircle2, Info, TriangleAlert } from "lucide-react";

const TONE_STYLES = {
  info: {
    wrapper: "border-blue-200 bg-blue-50/70 text-[#101828]",
    icon: "text-[#2563EB]",
    Icon: Info,
  },
  success: {
    wrapper: "border-emerald-200 bg-emerald-50/70 text-[#101828]",
    icon: "text-[#16A34A]",
    Icon: CheckCircle2,
  },
  warning: {
    wrapper: "border-amber-200 bg-amber-50/80 text-[#101828]",
    icon: "text-[#F59E0B]",
    Icon: TriangleAlert,
  },
  danger: {
    wrapper: "border-red-200 bg-red-50/80 text-[#101828]",
    icon: "text-[#DC2626]",
    Icon: AlertCircle,
  },
};

export function AlertBanner({ tone = "info", title, children, className = "" }) {
  const style = TONE_STYLES[tone] || TONE_STYLES.info;
  const Icon = style.Icon;

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${style.wrapper} ${className}`}
      role={tone === "danger" ? "alert" : "status"}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`} aria-hidden="true" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold text-[#101828]">{title}</p>}
        <div className="text-xs leading-relaxed text-[#64748B] sm:text-sm">
          {children}
        </div>
      </div>
    </div>
  );
}
