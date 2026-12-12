import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppMeta } from "../../context/AppContext";

export function Footer() {
  const { appName, tagline } = useAppMeta();

  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101828] text-white">
                <ShieldCheck className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
              </div>
              <span className="text-sm font-bold text-[#101828]">{appName}</span>
            </div>
            <p className="text-xs leading-relaxed text-[#64748B]">
              {tagline} Built around transparent pricing and human-reviewed
              before-and-after vehicle condition records.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#101828]">
              Platform
            </p>
            <ul className="space-y-1.5 text-xs text-[#64748B]">
              <li>
                <Link to="/" className="hover:text-[#2563EB]">
                  System Overview &amp; Health
                </Link>
              </li>
              <li>
                <Link to="/vehicles" className="hover:text-[#2563EB]">
                  Live Fleet Discovery
                </Link>
              </li>
              <li>
                <Link to="/admin/vehicles" className="hover:text-[#2563EB]">
                  Admin Fleet Management
                </Link>
              </li>
              <li>
                <Link to="/condition-passport" className="hover:text-[#2563EB]">
                  Condition Passport Guide
                </Link>
              </li>
              <li>
                <Link to="/inspections" className="hover:text-[#2563EB]">
                  My Inspections
                </Link>
              </li>
              <li>
                <Link to="/admin/inspections" className="hover:text-[#2563EB]">
                  Admin Inspection Reviews
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-[#2563EB]">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-[#2563EB]">
                  Account Profile
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#101828]">
              Account &amp; Assistance
            </p>
            <ul className="space-y-1.5 text-xs text-[#64748B]">
              <li>
                <Link to="/assistant" className="hover:text-[#2563EB]">
                  AI Rental Assistant
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#2563EB]">
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#2563EB]">
                  Create Customer Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-5 text-xs text-[#64748B] sm:flex-row sm:items-center">
          <p>{appName} — Module 2 Customer Frontend &amp; UI Architecture</p>
          <p>AI observations always require administrator verification.</p>
        </div>
      </div>
    </footer>
  );
}
