import { Loader2, ShieldAlert } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Card } from "../common/Card";
import { StatusBadge } from "../common/StatusBadge";
import { useAuth } from "../../context/AuthContext";
import { MainLayout } from "../../layouts/MainLayout";

export function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Loader2
            className="h-8 w-8 animate-spin text-[#2563EB]"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm text-[#64748B]">
            Verifying administrator permissions...
          </p>
        </div>
      </MainLayout>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (!isAdmin) {
    return (
      <MainLayout>
        <div className="mx-auto max-w-lg py-8">
          <Card className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#DC2626]">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <StatusBadge tone="danger">403 · Access Restricted</StatusBadge>
            <h1 className="text-xl font-bold text-[#101828]">
              Administrator Access Required
            </h1>
            <p className="text-sm text-[#64748B]">
              You are signed in as{" "}
              <strong className="text-[#101828]">{user?.email}</strong> (
              <span className="capitalize">{user?.role}</span>). This area is
              restricted to RentSure AI administrators.
            </p>
            <div className="pt-2">
              <Link
                to="/vehicles"
                className="inline-flex items-center rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Return to Fleet
              </Link>
            </div>
          </Card>
        </div>
      </MainLayout>
    );
  }

  return children;
}
