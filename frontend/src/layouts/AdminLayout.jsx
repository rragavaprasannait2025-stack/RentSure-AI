import {
  CalendarCheck2,
  Camera,
  Car,
  CreditCard,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { Footer } from "../components/layout/Footer";
import { Navbar } from "../components/layout/Navbar";
import { useAuth } from "../context/AuthContext";
import { useHealth } from "../context/HealthContext";

export const ADMIN_SIDEBAR_LINKS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/vehicles", label: "Vehicles", icon: Car },
  { to: "/admin/bookings", label: "Bookings", icon: CalendarCheck2 },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/inspections", label: "Condition Passport", icon: Camera },
  { to: "/admin/customers", label: "Customers", icon: Users },
];

export function AdminLayout({ children }) {
  const { status } = useHealth();
  const { user } = useAuth();

  const sidebarLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
      isActive
        ? "bg-[#101828] text-white shadow-xs"
        : "text-[#64748B] hover:bg-slate-100 hover:text-[#101828]"
    }`;

  const pillLinkClass = ({ isActive }) =>
    `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
      isActive
        ? "bg-[#101828] text-white"
        : "border border-slate-200 bg-white text-[#64748B] hover:bg-slate-50 hover:text-[#101828]"
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#101828]">
      <Navbar apiStatus={status} />

      <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {/* Mobile & Tablet Admin Navigation Strip */}
        <div className="mb-5 lg:hidden">
          <nav
            aria-label="Administrator navigation"
            className="flex flex-wrap gap-2"
          >
            {ADMIN_SIDEBAR_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={pillLinkClass}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:col-span-3 lg:block xl:col-span-2">
            <div className="sticky top-20 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    className="h-4 w-4 text-[#2563EB]"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#101828]">
                    Admin Portal
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-[#64748B]">
                  {user?.full_name || "Administrator"}
                </p>
              </div>

              <nav
                aria-label="Administrator sidebar navigation"
                className="space-y-1"
              >
                {ADMIN_SIDEBAR_LINKS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={sidebarLinkClass}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>

              <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3 text-[11px] leading-relaxed text-[#64748B]">
                Payments shown are <strong className="text-[#101828]">simulated</strong>.
                AI findings require human review.
              </div>
            </div>
          </aside>

          {/* Main Admin Workspace */}
          <main className="min-w-0 lg:col-span-9 xl:col-span-10">
            {children}
          </main>
        </div>
      </div>

      <Footer />
    </div>
  );
}
