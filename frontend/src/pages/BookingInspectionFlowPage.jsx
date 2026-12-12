import { useEffect, useState } from "react";
import { ArrowLeft, Camera } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertBanner } from "../components/common/AlertBanner";
import { Button } from "../components/common/Button";
import { Card } from "../components/common/Card";
import { FormField, INPUT_BASE_CLASS } from "../components/common/FormField";
import { SectionHeader } from "../components/common/SectionHeader";
import { StatusBadge } from "../components/common/StatusBadge";
import { MainLayout } from "../layouts/MainLayout";
import { fetchBookingById } from "../services/bookingService";
import {
  createInspection,
  fetchMyInspections,
} from "../services/inspectionService";
import { extractApiError } from "../services/vehicleService";

export function BookingInspectionFlowPage({ stage }) {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const stageLabel =
    stage === "pre_rental" ? "Pre-Rental (Before)" : "Post-Rental (After)";

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [odometer, setOdometer] = useState("");
  const [fuelLevel, setFuelLevel] = useState("Full");
  const [notes, setNotes] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError(null);
      try {
        const [bookingData, existingList] = await Promise.all([
          fetchBookingById(bookingId),
          fetchMyInspections({ booking_id: bookingId, inspection_stage: stage }),
        ]);
        if (!active) return;
        if (existingList.length > 0) {
          navigate(`/inspections/${existingList[0].id}`, { replace: true });
          return;
        }
        setBooking(bookingData);
      } catch (err) {
        if (active) {
          setError(extractApiError(err, "Unable to initialize inspection."));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [bookingId, stage, navigate]);

  const handleStart = async (e) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    try {
      const resp = await createInspection({
        booking_id: Number(bookingId),
        inspection_stage: stage,
        odometer_reading: odometer ? Number(odometer) : null,
        fuel_level: fuelLevel,
        notes: notes.trim() || null,
      });
      navigate(`/inspections/${resp.data.inspection.id}`, { replace: true });
    } catch (err) {
      const existingId =
        err?.response?.data?.error?.details?.existing_inspection_id;
      if (existingId) {
        navigate(`/inspections/${existingId}`, { replace: true });
        return;
      }
      setError(extractApiError(err, "Unable to start inspection."));
    } finally {
      setCreating(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <Link
            to={`/bookings/${bookingId}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#64748B] hover:text-[#101828]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Booking Details
          </Link>
        </div>

        <SectionHeader
          badge={<StatusBadge tone="info">{stageLabel}</StatusBadge>}
          title={`Start ${stageLabel} Condition Passport`}
          description="Record initial odometer and fuel level, then photograph all required vehicle angles."
        />

        {loading ? (
          <Card className="p-8 text-center text-sm text-[#64748B]">
            Checking existing inspection status...
          </Card>
        ) : (
          <Card>
            {error && (
              <AlertBanner tone="danger" title="Cannot Initialize Inspection" className="mb-4">
                {error}
              </AlertBanner>
            )}

            {booking && (
              <div className="mb-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-sm">
                <p className="font-mono text-xs font-semibold text-[#64748B]">
                  {booking.booking_reference}
                </p>
                <p className="font-bold text-[#101828]">
                  {booking.vehicle?.year} {booking.vehicle?.make}{" "}
                  {booking.vehicle?.model} ({booking.vehicle?.license_plate})
                </p>
                <p className="text-xs text-[#64748B]">
                  {booking.pickup_date} &rarr; {booking.return_date}
                </p>
              </div>
            )}

            <form onSubmit={handleStart} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="insp-odo"
                  label="Odometer Reading (miles)"
                  hint="Optional"
                >
                  <input
                    id="insp-odo"
                    type="number"
                    min="0"
                    value={odometer}
                    onChange={(e) => setOdometer(e.target.value)}
                    placeholder="e.g. 12450"
                    className={INPUT_BASE_CLASS}
                  />
                </FormField>

                <FormField id="insp-fuel" label="Fuel / Charge Level">
                  <select
                    id="insp-fuel"
                    value={fuelLevel}
                    onChange={(e) => setFuelLevel(e.target.value)}
                    className={INPUT_BASE_CLASS}
                  >
                    <option value="Full">Full (100%)</option>
                    <option value="3/4">3/4 (75%)</option>
                    <option value="1/2">1/2 (50%)</option>
                    <option value="1/4">1/4 (25%)</option>
                    <option value="Low">Low</option>
                  </select>
                </FormField>
              </div>

              <FormField id="insp-notes" label="Condition Notes (Optional)">
                <textarea
                  id="insp-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Note lighting conditions, weather, or existing marks..."
                  className={INPUT_BASE_CLASS}
                />
              </FormField>

              <Button type="submit" loading={creating} className="w-full">
                <Camera className="h-4 w-4" aria-hidden="true" />
                Initialize {stageLabel} Inspection
              </Button>
            </form>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}
