export function Card({ children, className = "" }) {
  const hasCustomBg = /\bbg-/.test(className);
  const hasCustomBorder = /\bborder-(?!t-|b-|l-|r-|x-|y-)/.test(className);

  return (
    <div
      className={`rounded-2xl ${hasCustomBorder ? "" : "border border-slate-200"} ${
        hasCustomBg ? "" : "bg-white"
      } p-6 shadow-[0_1px_3px_0_rgb(16_24_40/0.06)] transition-shadow duration-200 hover:shadow-[0_6px_18px_-4px_rgb(16_24_40/0.08)] ${className}`}
    >
      {children}
    </div>
  );
}
