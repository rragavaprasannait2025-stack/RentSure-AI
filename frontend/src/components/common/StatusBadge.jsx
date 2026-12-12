const TONE_CLASSES = {
  success: "bg-emerald-50 text-[#16A34A] border-emerald-200",
  warning: "bg-amber-50 text-[#B45309] border-amber-200",
  danger: "bg-red-50 text-[#DC2626] border-red-200",
  info: "bg-blue-50 text-[#2563EB] border-blue-200",
  neutral: "bg-slate-100 text-[#64748B] border-slate-200",
};

export function StatusBadge({ tone = "neutral", children }) {
  const classes = TONE_CLASSES[tone] || TONE_CLASSES.neutral;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${classes}`}
    >
      {children}
    </span>
  );
}
