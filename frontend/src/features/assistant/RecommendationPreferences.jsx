import { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "../../components/common/Button";
import { Card } from "../../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../../components/common/FormField";
import {
  FUEL_TYPE_OPTIONS,
  TRANSMISSION_OPTIONS,
  VEHICLE_CATEGORIES,
} from "../vehicles/vehicleConstants";

export function RecommendationPreferences({ onSearch, loading = false }) {
  const [category, setCategory] = useState("all");
  const [maxBudget, setMaxBudget] = useState("");
  const [passengers, setPassengers] = useState("2");
  const [transmission, setTransmission] = useState("all");
  const [fuelType, setFuelType] = useState("all");
  const [electricOnly, setElectricOnly] = useState(false);
  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [durationDays, setDurationDays] = useState("3");
  const [featuresText, setFeaturesText] = useState("");
  const [dateError, setDateError] = useState("");

  const todayIso = new Date().toISOString().slice(0, 10);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (Boolean(pickupDate) !== Boolean(returnDate)) {
      setDateError("Select both pickup and return dates, or leave both empty.");
      return;
    }
    setDateError("");

    const features = featuresText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    onSearch({
      category,
      max_budget: maxBudget ? Number(maxBudget) : null,
      passengers: Number(passengers),
      transmission,
      fuel_type: fuelType,
      electric_only: electricOnly,
      pickup_date: pickupDate || null,
      return_date: returnDate || null,
      duration_days: Number(durationDays || 1),
      features,
    });
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <Sparkles className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
        <div>
          <h2 className="text-base font-semibold text-[#101828]">
            Smart Vehicle Preferences
          </h2>
          <p className="text-xs text-[#64748B]">
            Filters real inventory, checks date overlaps, and calculates
            server-side rental totals.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField id="rec-category" label="Category">
            <select
              id="rec-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_BASE_CLASS}
            >
              {VEHICLE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="rec-budget" label="Max Daily Budget ($)">
            <input
              id="rec-budget"
              type="number"
              min="1"
              step="1"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              placeholder="Any budget"
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <FormField id="rec-passengers" label="Passengers">
            <select
              id="rec-passengers"
              value={passengers}
              onChange={(e) => setPassengers(e.target.value)}
              className={INPUT_BASE_CLASS}
            >
              <option value="1">1+ Passenger</option>
              <option value="2">2+ Passengers</option>
              <option value="4">4+ Passengers</option>
              <option value="5">5+ Passengers</option>
              <option value="7">7+ Passengers</option>
            </select>
          </FormField>

          <FormField id="rec-transmission" label="Transmission">
            <select
              id="rec-transmission"
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
              className={INPUT_BASE_CLASS}
            >
              <option value="all">Any Transmission</option>
              {TRANSMISSION_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="rec-fuel" label="Fuel Type">
            <select
              id="rec-fuel"
              value={fuelType}
              disabled={electricOnly}
              onChange={(e) => setFuelType(e.target.value)}
              className={INPUT_BASE_CLASS}
            >
              <option value="all">Any Fuel Type</option>
              {FUEL_TYPE_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="rec-duration" label="Estimate Duration (Days)">
            <input
              id="rec-duration"
              type="number"
              min="1"
              max="90"
              disabled={Boolean(pickupDate && returnDate)}
              value={durationDays}
              onChange={(e) => setDurationDays(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <FormField
            id="rec-pickup"
            label="Pickup Date (Optional)"
            error={dateError}
          >
            <input
              id="rec-pickup"
              type="date"
              min={todayIso}
              value={pickupDate}
              onChange={(e) => setPickupDate(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </FormField>

          <FormField id="rec-return" label="Return Date (Optional)">
            <input
              id="rec-return"
              type="date"
              min={pickupDate || todayIso}
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              className={INPUT_BASE_CLASS}
            />
          </FormField>
        </div>

        <FormField
          id="rec-features"
          label="Preferred Features (Optional)"
          hint="Comma-separated (e.g. CarPlay, AWD, Fast Charging)."
        >
          <input
            id="rec-features"
            type="text"
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            placeholder="Apple CarPlay, Backup Camera"
            className={INPUT_BASE_CLASS}
          />
        </FormField>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#101828]">
          <input
            type="checkbox"
            checked={electricOnly}
            onChange={(e) => setElectricOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
          />
          Electric vehicles only (EV)
        </label>

        <Button type="submit" loading={loading} className="w-full">
          Find Matching Vehicles
        </Button>
      </form>
    </Card>
  );
}
