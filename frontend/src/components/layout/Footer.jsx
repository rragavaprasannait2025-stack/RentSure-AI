import { useAppMeta } from "../../context/AppContext";

export function Footer() {
  const { appName, tagline } = useAppMeta();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <p>
          <span className="font-semibold text-[#101828]">{appName}</span> — {tagline}
        </p>
        <p>Module 1 Foundation · Human-reviewed AI Vehicle Condition Passport</p>
      </div>
    </footer>
  );
}
