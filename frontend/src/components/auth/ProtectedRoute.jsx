import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { MainLayout } from "../../layouts/MainLayout";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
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
            Verifying your RentSure AI session...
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

  return children;
}
