"""Isolated Google Gemini AI integration boundary for RentSure AI.

All external AI calls stay server-side. When GEMINI_API_KEY is absent or the AI
service is unreachable, callers receive structured graceful fallback responses.
"""

from flask import current_app


def get_ai_service_status() -> dict[str, object]:
    """Return safe configuration metadata without exposing secrets."""
    api_key = (current_app.config.get("GEMINI_API_KEY") or "").strip()
    model = current_app.config.get("GEMINI_MODEL", "gemini-2.5-flash")
    return {
        "configured": bool(api_key),
        "model": model,
        "mode": "ready" if api_key else "fallback_mode",
    }


def graceful_fallback_response(feature: str) -> dict[str, object]:
    """Return a structured fallback payload when AI services are unavailable."""
    return {
        "available": False,
        "is_fallback": True,
        "feature": feature,
        "message": (
            "AI service is currently unavailable or not configured. "
            "Human review and standard rental workflows remain fully operational."
        ),
    }
