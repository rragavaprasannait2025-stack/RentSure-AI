export const INSPECTION_ANGLES = [
  {
    key: "front",
    label: "Front",
    required: true,
    instruction:
      "Stand 2–3 meters ahead of the vehicle centered on the front bumper, grille, headlights, and hood.",
  },
  {
    key: "rear",
    label: "Rear",
    required: true,
    instruction:
      "Capture the full rear bumper, trunk lid, taillights, and rear license area in even lighting.",
  },
  {
    key: "left_side",
    label: "Left Side",
    required: true,
    instruction:
      "Photograph the full driver-side profile including both doors, mirror, rocker panel, and wheels.",
  },
  {
    key: "right_side",
    label: "Right Side",
    required: true,
    instruction:
      "Photograph the full passenger-side profile including doors, mirrors, fenders, and wheels.",
  },
  {
    key: "front_left",
    label: "Front-Left",
    required: true,
    instruction:
      "Capture a 45-degree corner view covering the front bumper corner, left fender, and headlamp.",
  },
  {
    key: "front_right",
    label: "Front-Right",
    required: true,
    instruction:
      "Capture a 45-degree corner view covering the front bumper corner, right fender, and headlamp.",
  },
  {
    key: "dashboard_interior",
    label: "Dashboard / Interior",
    required: false,
    instruction:
      "Optional: capture the odometer cluster, fuel gauge, and front cabin upholstery.",
  },
];

export const INSPECTION_STATUS_META = {
  pending_images: { label: "Draft · Uploading Photos", tone: "warning" },
  submitted: { label: "Submitted", tone: "info" },
  analyzing: { label: "Analyzing", tone: "info" },
  flagged_for_review: { label: "Flagged for Admin Review", tone: "warning" },
  fallback_manual_review: { label: "Manual Review Required", tone: "warning" },
  cleared: { label: "No AI Differences Flagged", tone: "success" },
  admin_reviewed: { label: "Admin Reviewed", tone: "success" },
};

export const REVIEW_STATUS_META = {
  pending_review: { label: "Pending review", tone: "warning" },
  verified_by_admin: { label: "Verified by administrator", tone: "danger" },
  dismissed_by_admin: { label: "Dismissed by administrator", tone: "success" },
  requires_further_evidence: { label: "Requires further evidence", tone: "info" },
};

export const CONFIDENCE_LEVEL_META = {
  high: { label: "High Visual Clarity", tone: "info" },
  medium: { label: "Moderate Visual Clarity", tone: "info" },
  low: { label: "Low Visual Clarity", tone: "warning" },
  insufficient: { label: "Insufficient Evidence", tone: "neutral" },
};

export const AI_SERVICE_STATUS_LABELS = {
  not_run: "Not Run",
  completed: "Gemini Comparison Completed",
  unavailable_fallback: "AI Unavailable — Manual Review Mode",
  timeout_fallback: "AI Timed Out — Manual Review Mode",
  quota_fallback: "AI Quota Fallback — Manual Review Mode",
  error_fallback: "AI Response Fallback — Manual Review Mode",
  insufficient_images: "Insufficient Matched Images",
};
