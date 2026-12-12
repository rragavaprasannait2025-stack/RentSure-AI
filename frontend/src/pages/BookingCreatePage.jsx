import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Car,
  CheckCircle2,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../components/common/FormField";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { MainLayout } from "../layouts/MainLayout";
import { checkAvailability, createBooking } from "../services/bookingService";
import { extractApiError, fetchVehicleById } from "../services/vehicleService";

function defaultDates() {
  const today = new Date();
  const pickup = new Date(today);
  pickup.setDate(today.getDate() + 1);
  const ret = new Date(pickup);
  ret.setDate(pickup.getDate() + 3);
  return {
    todayIso: today.toISOString().slice(0, 10),
    pickupIso: pickup.toISOString().slice(0, 10),
    returnIso: ret.toISOString().slice(0, 10),
  };
}

export function BookingCreatePage() {
  const { vehicleId } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const datesInit = defaultDates();

  const [vehicle, setVehicle] = useState(null);
  const [loadingVehicle, setLoadingVehicle] = useState(true);
  const [pickupDate, setPickupDate] = useState(datesInit.pickupIso);
  const [returnDate, setReturnDate] = useState(datesInit.returnIso);
  const [pickupLocation, setPickupLocation] = useState("");
  const [returnLocation, setReturnLocation] = useState("");
  const [notes, setNotes] = useState("");

  const [availability, setAvailability] = useState(null);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [availError, setAvailError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingVehicle(true);
      try {
        const data = await fetchVehicleById(vehicleId);
        if (!active) return;
        setVehicle(data);
        setPickupLocation(data.location || "");
        setReturnLocation(data.location || "");
      } catch (err) {
        if (active) {
          setAvailError(extractApiError(err, "Unable to load vehicle."));
        }
      } finally {
        if (active) setLoadingVehicle(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [vehicleId]);

  const runAvailabilityCheck = useCallback(async () => {
    if (!vehicleId || !pickupDate || !returnDate) return;
    setCheckingAvail(true);
    setAvailError(null);
    try {
      const data = await checkAvailability({
        vehicle_id: vehicleId,
        pickup_date: pickupDate,
        return_date: returnDate,
      });
      setAvailability(data);
    } catch (err) {
      setAvailability(null);
      setAvailError(extractApiError(err, "Invalid dates or availability error."));
    } finally {
      setCheckingAvail(false);
    }
  }, [vehicleId, pickupDate, returnDate]);

  useEffect(() => {
    if (vehicle) {
      runAvailabilityCheck();
    }
  }, [vehicle, runAvailabilityCheck]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    try {
      const resp = await createBooking({
        vehicle_id: Number(vehicleId),
        pickup_date: pickupDate,
        return_date: returnDate,
        pickup_location: pickupLocation.trim(),
        return_location: returnLocation.trim(),
        notes: notes.trim() || null,
      });
      const createdBooking = resp.data.booking;
      navigate(`/checkout/${createdBooking.id}`);
    } catch (err) {
      setSubmitError(extractApiError(err, "Unable to create reservation."));
    } finally {
      setSubmitting(false);
    }
  };

  const pricing = availability?.pricing || null;
  const canProceed =
    Boolean(vehicle) &&
    Boolean(availability?.available) &&
    !checkingAvail &&
    !availError &&
    !isAdmin;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <Link
            to={`/vehicles/${vehicleId}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Vehicle Details
          </Link>
        </div>

        <SectionHeader
          badge={<StatusBadge tone="info">Step 1 of 2 · Reservation</StatusBadge>}
          title="Select Rental Dates & Review Quote"
          description="Availability and final pricing are calculated on the Flask backend before proceeding to simulated payment."
        />

        {isAdmin && (
          <AlertBanner tone="warning" title="Administrator Account Active">
            Only customer accounts can place rental bookings. Sign in with a
            customer account to reserve a vehicle.
          </AlertBanner>
        )}

        {loadingVehicle ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Loading vehicle reservation details...
          </Card>
        ) : !vehicle ? (
          <AlertBanner tone="danger" title="Vehicle unavailable">
            {availError || "The requested vehicle could not be loaded."}
          </AlertBanner>
        ) : (
          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#101828] text-white">
                    <Car className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#101828]">
                      {vehicle.year} {vehicle.make} {vehicle.model}
                    </h2>
                    <p className="text-xs text-[#64748B]">
                      Base rate: ${Number(vehicle.daily_rate).toFixed(2)} / day ·{" "}
                      {vehicle.location}
                    </p>
                  </div>
                </div>

                {submitError && (
                  <AlertBanner tone="danger" title="Reservation Failed">
                    {submitError}
                  </AlertBanner>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="bk-pickup" label="Pickup Date" required>
                    <input
                      id="bk-pickup"
                      type="date"
                      min={datesInit.todayIso}
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className={INPUT_BASE_CLASS}
                    />
                  </FormField>

                  <FormField id="bk-return" label="Return Date" required>
                    <input
                      id="bk-return"
                      type="date"
                      min={pickupDate || datesInit.todayIso}
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className={INPUT_BASE_CLASS}
                    />
                  </FormField>

                  <FormField id="bk-pickup-loc" label="Pickup Location" required>
                    <input
                      id="bk-pickup-loc"
                      type="text"
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      className={INPUT_BASE_CLASS}
                    />
                  </FormField>

                  <FormField id="bk-return-loc" label="Return Location" required>
                    <input
                      id="bk-return-loc"
                      type="text"
                      value={returnLocation}
                      onChange={(e) => setReturnLocation(e.target.value)}
                      className={INPUT_BASE_CLASS}
                    />
                  </FormField>
                </div>

                <FormField
                  id="bk-notes"
                  label="Trip Notes (Optional)"
                  hint="Add pickup timing notes or driver preferences."
                >
                  <textarea
                    id="bk-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Morning pickup at 9:30 AM"
                    className={INPUT_BASE_CLASS}
                  />
                </FormField>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={runAvailabilityCheck}
                    loading={checkingAvail}
                  >
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    Re-check Availability
                  </Button>

                  <Button
                    type="submit"
                    disabled={!canProceed}
                    loading={submitting}
                  >
                    Proceed to Simulated Checkout
                  </Button>
                </div>
              </form>
            </Card>

            {/* Availability & Pricing Summary */}
            <div className="space-y-5 lg:col-span-2">
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#101828]">
                    Server Price Breakdown
                  </h2>
                  {checkingAvail ? (
                    <StatusBadge tone="info">Checking...</StatusBadge>
                  ) : availability?.available ? (
                    <StatusBadge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Available
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="danger">Unavailable</StatusBadge>
                  )}
                </div>

                {availError && (
                  <AlertBanner tone="danger">{availError}</AlertBanner>
                )}

                {availability && !availability.available && (
                  <AlertBanner tone="warning" title="Dates Unavailable">
                    {availability.reason}
                  </AlertBanner>
                )}

                {pricing && (
                  <dl className="space-y-2.5 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Daily Rate (DB)</dt>
                      <dd className="font-medium text-[#101828]">
                        ${pricing.daily_rate.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Duration</dt>
                      <dd className="font-medium text-[#101828]">
                        {pricing.total_days} day{pricing.total_days === 1 ? "" : "s"}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">Base Subtotal</dt>
                      <dd className="font-medium text-[#101828]">
                        ${pricing.subtotal.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#64748B]">
                        Taxes &amp; Fees ({pricing.tax_percentage}%)
                      </dt>
                      <dd className="font-medium text-[#101828]">
                        ${pricing.taxes_and_fees.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-[#101828]">
                      <dt>Total Amount</dt>
                      <dd className="text-[#2563EB]">
                        {pricing.formatted_total}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className="rounded-xl bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                  <div className="flex items-center gap-1.5 font-semibold text-[#101828]">
                    <MapPin className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Hub Route
                  </div>
                  <p className="mt-1">
                    {pickupLocation || vehicle.location} &rarr;{" "}
                    {returnLocation || pickupLocation || vehicle.location}
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#16A34A]">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Pricing is enforced server-side with Decimal rounding.
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
}
