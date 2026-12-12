export const BOOKING_STATUS_META = {
  pending_payment: { label: "Pending Payment", tone: "warning" },
  confirmed: { label: "Confirmed", tone: "success" },
  active: { label: "Active Rental", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  payment_failed: { label: "Payment Failed", tone: "danger" },
};

export const PAYMENT_STATUS_META = {
  pending: { label: "Pending", tone: "neutral" },
  completed: { label: "Completed (Demo)", tone: "success" },
  failed: { label: "Failed (Demo)", tone: "danger" },
  refunded: { label: "Refunded (Demo)", tone: "info" },
};

export const ADMIN_BOOKING_TRANSITIONS = {
  pending_payment: ["confirmed", "cancelled", "payment_failed"],
  payment_failed: ["pending_payment", "cancelled"],
  confirmed: ["active", "cancelled"],
  active: ["completed"],
  completed: [],
  cancelled: [],
};

export const SIMULATED_METHODS = [
  {
    value: "simulated_card",
    label: "Simulated Card (Demo)",
    hint: "No real card numbers accepted or stored.",
  },
  {
    value: "simulated_wallet",
    label: "Simulated Digital Wallet (Demo)",
    hint: "Instant demo wallet authorization.",
  },
  {
    value: "simulated_bank",
    label: "Simulated Bank Transfer (Demo)",
    hint: "Instant demo bank confirmation.",
  },
];
