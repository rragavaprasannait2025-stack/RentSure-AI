"""Inspection, InspectionImage, and DamageReport database models."""

from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING
from sqlalchemy import DateTime, Float, ForeignKey, Integer, JSON, Numeric, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimestampMixin, utc_now
from app.models.db import db

if TYPE_CHECKING:
    from app.models.booking import Booking
    from app.models.user import User
    from app.models.vehicle import Vehicle


class Inspection(TimestampMixin, db.Model):
    """Vehicle Condition Passport inspection session linked to a booking."""

    __tablename__ = "inspections"
    __table_args__ = (
        UniqueConstraint(
            "booking_id", "inspection_stage", name="uq_inspections_booking_stage"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False
    )
    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    inspector_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    inspection_stage: Mapped[str] = mapped_column(
        String(32), nullable=False
    )  # pre_rental | post_rental
    odometer_reading: Mapped[int | None] = mapped_column(Integer, nullable=True)
    fuel_level: Mapped[str | None] = mapped_column(String(32), nullable=True)
    overall_status: Mapped[str] = mapped_column(
        String(40), default="pending_images", index=True, nullable=False
    )
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_service_status: Mapped[str] = mapped_column(
        String(40), default="not_run", nullable=False
    )
    ai_metadata_json: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    admin_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    inspected_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    booking: Mapped["Booking"] = relationship(back_populates="inspections")
    vehicle: Mapped["Vehicle"] = relationship(back_populates="inspections")
    inspector: Mapped["User | None"] = relationship(
        back_populates="inspections_conducted", foreign_keys=[inspector_user_id]
    )
    images: Mapped[list["InspectionImage"]] = relationship(
        back_populates="inspection", cascade="all, delete-orphan"
    )
    damage_reports: Mapped[list["DamageReport"]] = relationship(
        back_populates="inspection", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return (
            f"<Inspection id={self.id} booking_id={self.booking_id} "
            f"stage={self.inspection_stage!r}>"
        )


class InspectionImage(db.Model):
    """Before-and-after inspection photographs stored separately by stage."""

    __tablename__ = "inspection_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id", ondelete="CASCADE"), index=True, nullable=False
    )
    image_stage: Mapped[str] = mapped_column(
        String(16), index=True, nullable=False
    )  # before | after
    angle_label: Mapped[str] = mapped_column(
        String(32), default="other", nullable=False
    )  # front | rear | left_side | right_side | interior | dashboard | other
    file_path: Mapped[str] = mapped_column(String(512), nullable=False)
    mime_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    file_size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    uploaded_by_user_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, nullable=False
    )

    inspection: Mapped["Inspection"] = relationship(back_populates="images")
    uploaded_by: Mapped["User | None"] = relationship(
        back_populates="uploaded_inspection_images",
        foreign_keys=[uploaded_by_user_id],
    )

    def __repr__(self) -> str:
        return (
            f"<InspectionImage id={self.id} inspection_id={self.inspection_id} "
            f"stage={self.image_stage!r}>"
        )


class DamageReport(TimestampMixin, db.Model):
    """Potential AI damage observation requiring mandatory human admin review."""

    __tablename__ = "damage_reports"

    id: Mapped[int] = mapped_column(primary_key=True)
    inspection_id: Mapped[int] = mapped_column(
        ForeignKey("inspections.id", ondelete="CASCADE"), index=True, nullable=False
    )
    booking_id: Mapped[int] = mapped_column(
        ForeignKey("bookings.id", ondelete="CASCADE"), index=True, nullable=False
    )
    vehicle_id: Mapped[int] = mapped_column(
        ForeignKey("vehicles.id", ondelete="RESTRICT"), index=True, nullable=False
    )
    before_image_id: Mapped[int | None] = mapped_column(
        ForeignKey("inspection_images.id", ondelete="SET NULL"), nullable=True
    )
    after_image_id: Mapped[int | None] = mapped_column(
        ForeignKey("inspection_images.id", ondelete="SET NULL"), nullable=True
    )
    damage_type: Mapped[str] = mapped_column(String(80), nullable=False)
    vehicle_zone: Mapped[str] = mapped_column(String(80), nullable=False)
    severity: Mapped[str] = mapped_column(String(24), default="minor", nullable=False)
    ai_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    ai_observation_label: Mapped[str] = mapped_column(
        String(120),
        default="Potential damage observation - requires human verification",
        nullable=False,
    )
    ai_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    bounding_box_json: Mapped[dict | list | None] = mapped_column(JSON, nullable=True)

    # Human-in-the-loop review fields
    review_status: Mapped[str] = mapped_column(
        String(32), default="pending_review", index=True, nullable=False
    )
    reviewed_by_admin_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    admin_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    estimated_repair_cost: Mapped[Decimal | None] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    inspection: Mapped["Inspection"] = relationship(back_populates="damage_reports")
    booking: Mapped["Booking"] = relationship(back_populates="damage_reports")
    vehicle: Mapped["Vehicle"] = relationship(back_populates="damage_reports")
    before_image: Mapped["InspectionImage | None"] = relationship(
        foreign_keys=[before_image_id]
    )
    after_image: Mapped["InspectionImage | None"] = relationship(
        foreign_keys=[after_image_id]
    )
    reviewed_by_admin: Mapped["User | None"] = relationship(
        back_populates="reviewed_damage_reports",
        foreign_keys=[reviewed_by_admin_id],
    )

    def __repr__(self) -> str:
        return (
            f"<DamageReport id={self.id} type={self.damage_type!r} "
            f"review_status={self.review_status!r}>"
        )
