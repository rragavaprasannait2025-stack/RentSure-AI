import { useState } from "react";
import { LogOut, Menu, ShieldCheck, User, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAppMeta } from "../../context/AppContext";
import { useAuth } from "../../context/AuthContext";
import { useHealth } from "../../context/HealthContext";
import { StatusBadge } from "../common/StatusBadge";

const CUSTOMER_NAV_ITEMS = [
  { to: "/", label: "Overview", end: true },
  { to: "/vehicles", label: "Fleet" },
  { to: "/condition-passport", label: "Passport" },
  { to: "/inspections", label: "Inspections" },
  { to: "/bookings", label: "Bookings" },
  { to: "/assistant", label: "Assistant" },
];

const ADMIN_NAV_ITEMS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/vehicles", label: "Vehicles" },
  { to: "/admin/bookings", label: "Bookings" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/inspections", label: "Condition Passport" },
  { to: "/admin/customers", label: "Customers" },
];

export function Navbar({ apiStatus: propApiStatus }) {
  const { appName } = useAppMeta();
  const { status: contextApiStatus } = useHealth();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const apiStatus = propApiStatus || contextApiStatus;

  const statusBadgeProps =
    apiStatus === "healthy"
      ? { tone: "success", label: "API Connected" }
      : apiStatus === "checking"
        ? { tone: "info", label: "Checking API" }
        : { tone: "danger", label: "API Offline" };

  const navLinkClass = ({ isActive }) =>
    `shrink-0 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-medium transition-colors xl:text-sm ${
      isActive
        ? "bg-blue-50 text-[#2563EB]"
        : "text-[#64748B] hover:bg-slate-100 hover:text-[#101828]"
    }`;

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#101828] text-white shadow-xs">
            <ShieldCheck className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
          </div>
          <span className="whitespace-nowrap text-base font-bold tracking-tight text-[#101828] sm:text-lg">
            {appName}
          </span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-0.5 lg:flex"
        >
          {CUSTOMER_NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={navLinkClass}
            >
              {item.label}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Portal
            </NavLink>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden xl:block">
            <StatusBadge tone={statusBadgeProps.tone}>
              <span
                className={`h-2 w-2 rounded-full ${
                  apiStatus === "healthy"
                    ? "bg-[#16A34A]"
                    : apiStatus === "checking"
                      ? "animate-pulse bg-[#2563EB]"
                      : "bg-[#DC2626]"
                }`}
              />
              {statusBadgeProps.label}
            </StatusBadge>
          </div>

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 md:flex">
              <Link
                to="/profile"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#101828] hover:bg-slate-100"
              >
                <User className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                <span className="max-w-[120px] truncate">{user.full_name}</span>
                <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#64748B]">
                  {user.role}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#101828]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <Link
                to="/login"
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[#101828] transition-colors hover:bg-slate-100"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-xl bg-[#2563EB] px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
              >
                Get Started
              </Link>
            </div>
          )}

          {/* Mobile Drawer Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={
              mobileOpen ? "Close navigation menu" : "Open navigation menu"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#101828] hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {CUSTOMER_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
            {isAdmin && (
              <div className="mt-2 border-t border-slate-100 pt-2">
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  Admin
                </p>
                {ADMIN_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-medium text-[#64748B]">
                Backend Status
              </span>
              <StatusBadge tone={statusBadgeProps.tone}>
                {statusBadgeProps.label}
              </StatusBadge>
            </div>
            {isAuthenticated ? (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-medium text-[#101828] hover:bg-slate-50"
                >
                  Profile ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-xl bg-[#101828] px-3 py-2 text-center text-sm font-medium text-white hover:bg-slate-800"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-medium text-[#101828] hover:bg-slate-50"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-[#2563EB] px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-700"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
