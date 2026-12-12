export function FormField({
  id,
  label,
  error,
  hint,
  required = false,
  children,
  className = "",
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-[#101828]"
        >
          {label}
          {required && <span className="ml-1 text-[#DC2626]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-[#DC2626]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

export const INPUT_BASE_CLASS =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#101828] placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 disabled:cursor-not-allowed disabled:bg-slate-50";
