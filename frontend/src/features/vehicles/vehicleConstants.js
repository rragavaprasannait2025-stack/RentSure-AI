export const VEHICLE_CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "sedan", label: "Sedan" },
  { value: "suv", label: "SUV" },
  { value: "electric", label: "Electric" },
  { value: "hybrid", label: "Hybrid" },
  { value: "hatchback", label: "Hatchback" },
  { value: "luxury", label: "Luxury" },
  { value: "van", label: "Van" },
  { value: "truck", label: "Truck" },
];

export const VEHICLE_FORM_CATEGORIES = VEHICLE_CATEGORIES.filter(
  (c) => c.value !== "all"
);

export const VEHICLE_STATUS_META = {
  available: { label: "Available", tone: "success" },
  rented: { label: "Rented", tone: "warning" },
  maintenance: { label: "Maintenance", tone: "danger" },
  retired: { label: "Retired", tone: "neutral" },
};

export const TRANSMISSION_OPTIONS = [
  { value: "automatic", label: "Automatic" },
  { value: "manual", label: "Manual" },
];

export const FUEL_TYPE_OPTIONS = [
  { value: "petrol", label: "Petrol" },
  { value: "hybrid", label: "Hybrid" },
  { value: "electric", label: "Electric" },
  { value: "diesel", label: "Diesel" },
];

export const SORT_OPTIONS = [
  { value: "created_at:desc", label: "Newest Added" },
  { value: "daily_rate:asc", label: "Price: Low to High" },
  { value: "daily_rate:desc", label: "Price: High to Low" },
  { value: "year:desc", label: "Model Year: Newest" },
  { value: "seats:desc", label: "Seating: Most Seats" },
];
