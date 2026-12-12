"""AI Rental Assistant and Smart Vehicle Recommendations REST endpoints."""

from flask import Blueprint, g, request

from app.ai import get_ai_service_status
from app.services.assistant_service import (
    delete_conversation,
    enforce_rate_limit,
    get_conversation_messages,
    list_user_conversations,
    process_chat_message,
    recommend_vehicles,
)
from app.services.vehicle_service import ValidationError
from app.utils import error_response, success_response
from app.utils.auth import auth_required

assistant_bp = Blueprint("assistant", __name__)


@assistant_bp.post("/assistant/chat")
@auth_required
def post_assistant_chat():
    """Send a customer message to the grounded RentSure AI assistant."""
    try:
        enforce_rate_limit(f"chat:user:{g.current_user.id}")
        payload = request.get_json(silent=True)
        result = process_chat_message(g.current_user, payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result,
        message=(
            "Assistant response generated via deterministic fallback."
            if result["is_fallback"]
            else "Assistant response generated."
        ),
    )


@assistant_bp.get("/assistant/conversations")
@auth_required
def get_conversations():
    """List paginated conversation threads for the authenticated customer."""
    try:
        result = list_user_conversations(g.current_user, request.args)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result, message="Conversations retrieved successfully."
    )


@assistant_bp.get("/assistant/conversations/<conversation_id>")
@auth_required
def get_conversation_detail(conversation_id: str):
    """Retrieve paginated message history for an owned conversation."""
    try:
        result = get_conversation_messages(
            g.current_user, conversation_id, request.args
        )
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data=result, message="Conversation messages retrieved successfully."
    )


@assistant_bp.delete("/assistant/conversations/<conversation_id>")
@auth_required
def delete_conversation_route(conversation_id: str):
    """Delete an owned conversation thread."""
    try:
        deleted = delete_conversation(g.current_user, conversation_id)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    return success_response(
        data={"conversation_id": conversation_id, "deleted_messages": deleted},
        message="Conversation deleted successfully.",
    )


@assistant_bp.post("/assistant/recommendations")
def post_recommendations():
    """Recommend eligible vehicles using live DB inventory, availability, and pricing."""
    client_key = request.remote_addr or "anonymous"
    try:
        enforce_rate_limit(f"rec:ip:{client_key}")
        payload = request.get_json(silent=True) or {}
        result = recommend_vehicles(payload)
    except ValidationError as exc:
        return error_response(exc.message, exc.status_code, exc.details or None)

    result["ai_service"] = get_ai_service_status()
    return success_response(
        data=result,
        message=result["summary"],
    )
