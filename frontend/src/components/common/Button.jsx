import { Loader2 } from "lucide-react";

const VARIANT_CLASSES = {
  primary:
    "bg-[#2563EB] text-white hover:bg-blue-700 focus-visible:ring-[#2563EB] shadow-xs",
  navy: "bg-[#101828] text-white hover:bg-slate-800 focus-visible:ring-[#101828] shadow-xs",
  secondary:
    "bg-slate-100 text-[#101828] hover:bg-slate-200 focus-visible:ring-slate-400",
  outline:
    "border border-slate-300 bg-white text-[#101828] hover:bg-slate-50 focus-visible:ring-[#2563EB]",
  ghost:
    "bg-transparent text-[#64748B] hover:bg-slate-100 hover:text-[#101828] focus-visible:ring-slate-400",
  danger:
    "bg-[#DC2626] text-white hover:bg-red-700 focus-visible:ring-[#DC2626] shadow-xs",
};

const SIZE_CLASSES = {
  sm: "px-3 py-1.5 text-xs rounded-lg",
  md: "px-4 py-2.5 text-sm rounded-xl",
  lg: "px-5 py-3 text-sm rounded-xl",
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  disabled = false,
  className = "",
  ...props
}) {
  const variantCls = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeCls = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ${variantCls} ${sizeCls} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
