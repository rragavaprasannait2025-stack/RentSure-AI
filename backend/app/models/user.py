"""User database model."""

from typing import TYPE_CHECKING
from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import TimestampMixin
from app.models.db import db

if TYPE_CHECKING:
    from app.models.booking import Booking, Payment
    from app.models.communication import ChatMessage, Notification
    from app.models.inspection import DamageReport, Inspection, InspectionImage


class User(TimestampMixin, db.Model):
    """Platform user account (customer or administrator)."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    role: Mapped[str] = mapped_column(String(32), default="customer", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Relationships
    bookings: Mapped[list["Booking"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    payments: Mapped[list["Payment"]] = relationship(back_populates="user")
    inspections_conducted: Mapped[list["Inspection"]] = relationship(
        back_populates="inspector", foreign_keys="Inspection.inspector_user_id"
    )
    uploaded_inspection_images: Mapped[list["InspectionImage"]] = relationship(
        back_populates="uploaded_by", foreign_keys="InspectionImage.uploaded_by_user_id"
    )
    reviewed_damage_reports: Mapped[list["DamageReport"]] = relationship(
        back_populates="reviewed_by_admin",
        foreign_keys="DamageReport.reviewed_by_admin_id",
    )
    chat_messages: Mapped[list["ChatMessage"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email!r} role={self.role!r}>"
