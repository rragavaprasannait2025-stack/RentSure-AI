import { ArrowLeft, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/common/EmptyState";
import { MainLayout } from "../layouts/MainLayout";

export function NotFoundPage() {
  return (
    <MainLayout>
      <div className="mx-auto max-w-xl py-8">
        <EmptyState
          icon={Compass}
          title="Page not found"
          description="The route you requested does not exist in the RentSure AI frontend. Return to the overview or browse the fleet UI."
          action={
            <Link
              to="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Overview
            </Link>
          }
        />
      </div>
    </MainLayout>
  );
}
