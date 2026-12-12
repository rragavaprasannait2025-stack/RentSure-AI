import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export function PaginationControls({ pagination, onPageChange, itemLabel = "items" }) {
  if (!pagination || pagination.total_items <= 0) return null;

  const { page, total_pages, total_items, has_prev, has_next } = pagination;
  if (total_pages <= 1) {
    return (
      <div className="flex items-center justify-between border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
        <span>
          Showing all {total_items} {itemLabel}
        </span>
        <span>Page 1 of 1</span>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs text-[#64748B]">
      <span>
        Page <strong className="text-[#101828]">{page}</strong> of{" "}
        <strong className="text-[#101828]">{total_pages}</strong> ·{" "}
        {total_items} {itemLabel}
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={!has_prev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!has_next}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
