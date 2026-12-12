"""Server-side Decimal-safe rental pricing engine for RentSure AI."""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from flask import current_app

PENNY = Decimal("0.01")


def get_tax_rate() -> Decimal:
    """Read configured rental tax rate from Flask config (default 10%)."""
    raw = current_app.config.get("RENTAL_TAX_RATE", "0.10")
    try:
        rate = Decimal(str(raw))
    except (InvalidOperation, TypeError, ValueError):
        rate = Decimal("0.10")
    if rate < Decimal("0") or rate > Decimal("0.50"):
        return Decimal("0.10")
    return rate


def get_currency() -> str:
    """Return configured ISO currency code."""
    return str(current_app.config.get("RENTAL_CURRENCY", "USD")).upper()


def calculate_rental_pricing(
    daily_rate: Decimal | float | str, total_days: int
) -> dict:
    """Calculate transparent rental pricing using ROUND_HALF_UP currency math.

    Formula:
      subtotal       = round_half_up(daily_rate * total_days, 0.01)
      taxes_and_fees = round_half_up(subtotal * tax_rate, 0.01)
      total_amount   = round_half_up(subtotal + taxes_and_fees, 0.01)
    """
    if total_days < 1:
        raise ValueError("total_days must be at least 1.")

    rate_dec = Decimal(str(daily_rate)).quantize(PENNY, rounding=ROUND_HALF_UP)
    tax_rate = get_tax_rate()
    currency = get_currency()

    subtotal = (rate_dec * Decimal(total_days)).quantize(PENNY, rounding=ROUND_HALF_UP)
    taxes_and_fees = (subtotal * tax_rate).quantize(PENNY, rounding=ROUND_HALF_UP)
    total_amount = (subtotal + taxes_and_fees).quantize(PENNY, rounding=ROUND_HALF_UP)

    return {
        "currency": currency,
        "daily_rate_snapshot": rate_dec,
        "total_days": total_days,
        "subtotal": subtotal,
        "tax_rate": float(tax_rate),
        "taxes_and_fees": taxes_and_fees,
        "total_amount": total_amount,
        "breakdown": {
            "currency": currency,
            "daily_rate": float(rate_dec),
            "total_days": total_days,
            "subtotal": float(subtotal),
            "tax_rate": float(tax_rate),
            "tax_percentage": round(float(tax_rate) * 100, 2),
            "taxes_and_fees": float(taxes_and_fees),
            "total_amount": float(total_amount),
            "formatted_total": f"${total_amount:,.2f} {currency}",
        },
    }
