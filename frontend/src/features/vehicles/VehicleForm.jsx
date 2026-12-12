import { useState } from "react";
import { Button } from "../../components/common/Button";
import { FormField, INPUT_BASE_CLASS } from "../../components/common/FormField";
import {
  FUEL_TYPE_OPTIONS,
  TRANSMISSION_OPTIONS,
  VEHICLE_FORM_CATEGORIES,
  VEHICLE_STATUS_META,
} from "./vehicleConstants";

const DEFAULT_VALUES = {
  make: "",
  model: "",
  year: new Date().getFullYear(),
  license_plate: "",
  vin: "",
  category: "sedan",
  transmission: "automatic",
  fuel_type: "petrol",
  seats: 5,
  daily_rate: "",
  mileage: 0,
  location: "",
  status: "available",
  description: "",
  featuresText: "",
};

export function VehicleForm({
  initialData = null,
  onSubmit,
  submitting = false,
  submitLabel = "Save Vehicle",
  onCancel,
}) {
  const [values, setValues] = useState(() => {
    if (!initialData) return DEFAULT_VALUES;
    return {
      make: initialData.make || "",
      model: initialData.model || "",
      year: initialData.year || new Date().getFullYear(),
      license_plate: initialData.license_plate || "",
      vin: initialData.vin || "",
      category: initialData.category || "sedan",
      transmission: initialData.transmission || "automatic",
      fuel_type: initialData.fuel_type || "petrol",
      seats: initialData.seats ?? 5,
      daily_rate: initialData.daily_rate ?? "",
      mileage: initialData.mileage ?? 0,
      location: initialData.location || "",
      status: initialData.status || "available",
      description: initialData.description || "",
      featuresText: Array.isArray(initialData.features)
        ? initialData.features.join(", ")
        : "",
    };
  });

  const [errors, setErrors] = useState({});

  const updateField = (key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errors[key]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    const maxYear = new Date().getFullYear() + 2;

    if (!values.make.trim()) nextErrors.make = "Brand / make is required.";
    if (!values.model.trim()) nextErrors.model = "Model name is required.";
    if (!values.license_plate.trim()) {
      nextErrors.license_plate = "Registration / license plate is required.";
    }
    if (!values.location.trim()) nextErrors.location = "Location is required.";

    const yearNum = Number(values.year);
    if (!Number.isInteger(yearNum) || yearNum < 1990 || yearNum > maxYear) {
      nextErrors.year = `Year must be an integer between 1990 and ${maxYear}.`;
    }

    const rateNum = Number(values.daily_rate);
    if (Number.isNaN(rateNum) || rateNum <= 0 || rateNum > 10000) {
      nextErrors.daily_rate = "Daily rate must be between 0.01 and 10000.";
    }

    const seatsNum = Number(values.seats);
    if (!Number.isInteger(seatsNum) || seatsNum < 1 || seatsNum > 15) {
      nextErrors.seats = "Seats must be between 1 and 15.";
    }

    const mileageNum = Number(values.mileage);
    if (!Number.isInteger(mileageNum) || mileageNum < 0) {
      nextErrors.mileage = "Mileage must be 0 or greater.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const features = values.featuresText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    onSubmit({
      make: values.make.trim(),
      model: values.model.trim(),
      year: yearNum,
      license_plate: values.license_plate.trim().toUpperCase(),
      vin: values.vin.trim() ? values.vin.trim().toUpperCase() : null,
      category: values.category,
      transmission: values.transmission,
      fuel_type: values.fuel_type,
      seats: seatsNum,
      daily_rate: rateNum,
      mileage: mileageNum,
      location: values.location.trim(),
      status: values.status,
      description: values.description.trim() || null,
      features,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <FormField id="veh-make" label="Brand / Make" required error={errors.make}>
          <input
            id="veh-make"
            type="text"
            value={values.make}
            onChange={(e) => updateField("make", e.target.value)}
            placeholder="e.g. Toyota"
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-model" label="Model" required error={errors.model}>
          <input
            id="veh-model"
            type="text"
            value={values.model}
            onChange={(e) => updateField("model", e.target.value)}
            placeholder="e.g. Corolla Hybrid"
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-year" label="Manufacturing Year" required error={errors.year}>
          <input
            id="veh-year"
            type="number"
            value={values.year}
            onChange={(e) => updateField("year", e.target.value)}
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField
          id="veh-plate"
          label="License Plate"
          required
          error={errors.license_plate}
        >
          <input
            id="veh-plate"
            type="text"
            value={values.license_plate}
            onChange={(e) => updateField("license_plate", e.target.value)}
            placeholder="e.g. RS-2026-EV"
            className={`${INPUT_BASE_CLASS} uppercase`}
          />
        </FormField>

        <FormField id="veh-vin" label="VIN (Optional)" error={errors.vin}>
          <input
            id="veh-vin"
            type="text"
            value={values.vin}
            onChange={(e) => updateField("vin", e.target.value)}
            placeholder="17-character VIN"
            className={`${INPUT_BASE_CLASS} uppercase`}
          />
        </FormField>

        <FormField id="veh-location" label="Pickup Location" required error={errors.location}>
          <input
            id="veh-location"
            type="text"
            value={values.location}
            onChange={(e) => updateField("location", e.target.value)}
            placeholder="e.g. Downtown Hub"
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-category" label="Category" required>
          <select
            id="veh-category"
            value={values.category}
            onChange={(e) => updateField("category", e.target.value)}
            className={INPUT_BASE_CLASS}
          >
            {VEHICLE_FORM_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="veh-transmission" label="Transmission" required>
          <select
            id="veh-transmission"
            value={values.transmission}
            onChange={(e) => updateField("transmission", e.target.value)}
            className={INPUT_BASE_CLASS}
          >
            {TRANSMISSION_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="veh-fuel" label="Fuel Type" required>
          <select
            id="veh-fuel"
            value={values.fuel_type}
            onChange={(e) => updateField("fuel_type", e.target.value)}
            className={INPUT_BASE_CLASS}
          >
            {FUEL_TYPE_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="veh-rate"
          label="Daily Rate (USD)"
          required
          error={errors.daily_rate}
        >
          <input
            id="veh-rate"
            type="number"
            step="0.01"
            min="0.01"
            value={values.daily_rate}
            onChange={(e) => updateField("daily_rate", e.target.value)}
            placeholder="e.g. 65.00"
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-seats" label="Seating Capacity" required error={errors.seats}>
          <input
            id="veh-seats"
            type="number"
            min="1"
            max="15"
            value={values.seats}
            onChange={(e) => updateField("seats", e.target.value)}
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-mileage" label="Mileage" error={errors.mileage}>
          <input
            id="veh-mileage"
            type="number"
            min="0"
            value={values.mileage}
            onChange={(e) => updateField("mileage", e.target.value)}
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <FormField id="veh-status" label="Operational Status" required>
          <select
            id="veh-status"
            value={values.status}
            onChange={(e) => updateField("status", e.target.value)}
            className={INPUT_BASE_CLASS}
          >
            {Object.entries(VEHICLE_STATUS_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </FormField>
      </div>

      <FormField
        id="veh-features"
        label="Features"
        hint="Comma-separated list (e.g. Apple CarPlay, Backup Camera, AWD)."
      >
        <input
          id="veh-features"
          type="text"
          value={values.featuresText}
          onChange={(e) => updateField("featuresText", e.target.value)}
          placeholder="Apple CarPlay, Lane Keep Assist, Backup Camera"
          className={INPUT_BASE_CLASS}
        />
      </FormField>

      <FormField id="veh-description" label="Description">
        <textarea
          id="veh-description"
          rows={3}
          value={values.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Highlight suitability, comfort, and condition notes..."
          className={INPUT_BASE_CLASS}
        />
      </FormField>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
