"""Vehicle and VehicleImage database models."""

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimestampMixin, utc_now
from app.models.db import db

if TYPE_CHECKING:
    from app.models.booking import Booking
    from app.models.inspection import DamageReport, Inspection


class Vehicle(TimestampMixin, db.Model):
    """Rentable vehicle inventory record."""

    __tablename__ = "vehicles"

    id: Mapped[int] = mapped_column(primary_key=True)
    make: Mapped[str] = mapped_column(String(80), nullable=False)
    model: Mapped[str] = mapped_column(String(80), nullable=False)
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    license_plate: Mapped[str] = mapped_column(String(32), unique=True, nullable=False)
    vin: Mapped[str | None] = mapped_column(String(64), unique=True, nullable=True)
    category: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    transmission: Mapped[str] = mapped_column(String(32), default="automatic", nullable=False)
    fuel_type: Mapped[str] = mapped_column(String(32), default="petrol", nullable=False)
    seats: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    daily_rate: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    mileage: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    location: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    status: Mapped[str] = mapped_column(
        String(32), default="available", index=True, nullable=False
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    features_json: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)

    # Relationships
    images: Mapped[list["VehicleImage"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
        order_by="VehicleImage.display_order",
    )
    bookings: Mapped[list["Booking"]] = relationship(back_populates="vehicle")
    inspections: Mapped[list["Inspection"]] = relationship(back_populates="vehicle")
    damage_reports: Mapped[list["DamageReport"]] = relationship(back_populates="vehicle")

    def __repr__(self) -> str:
        return f"<Vehicle id={self.id} {self.year} {self.make} {self.model}>"


class VehicleImage(db.Model):
    """Gallery image associated with a vehicle."""

    __tablename__ = "vehicle_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="CASCADE"), index=True, nullable=False
    )
    image_url: Mapped[str] = mapped_column(String(512), nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    vehicle: Mapped["Vehicle"] = relationship(back_populates="images")

    def __repr__(self) -> str:
        return f"<VehicleImage id={self.id} vehicle_id={self.vehicle_id}>"
