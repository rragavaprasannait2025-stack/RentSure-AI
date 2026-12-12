import { useState } from "react";
import { Button } from "../../components/common/Button";
import { FormField, INPUT_BASE_CLASS } from "../../components/common/FormField";
import { REVIEW_STATUS_META } from "./inspectionConstants";

export function AdminReviewPanel({
  observation,
  onSubmitReview,
  busy = false,
}) {
  const [reviewStatus, setReviewStatus] = useState(
    observation.review_status || "pending_review"
  );
  const [adminNotes, setAdminNotes] = useState(observation.admin_notes || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmitReview(observation.id, {
      review_status: reviewStatus,
      admin_notes: adminNotes.trim() || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField
          id={`rev-status-${observation.id}`}
          label="Human Review Decision"
        >
          <select
            id={`rev-status-${observation.id}`}
            value={reviewStatus}
            onChange={(e) => setReviewStatus(e.target.value)}
            className={INPUT_BASE_CLASS}
          >
            {Object.entries(REVIEW_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id={`rev-notes-${observation.id}`}
          label="Administrator Review Notes"
          className="sm:col-span-2"
        >
          <input
            id={`rev-notes-${observation.id}`}
            type="text"
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="Record human verification findings or evidence request..."
            className={INPUT_BASE_CLASS}
          />
        </FormField>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="sm" loading={busy}>
          Save Human Review Decision
        </Button>
      </div>
    </form>
  );
}
