"""Shared validation, privacy, and formatting helpers for SENTINEL AI."""

from __future__ import annotations

import hashlib
from datetime import datetime, timezone


def validate_text_input(
    text: str | None,
    max_length: int,
    field_name: str = "Input",
) -> tuple[bool, str, str]:
    """Validate and trim a user-provided text string.

    Args:
        text: Raw input string from the user.
        max_length: Maximum allowed character count after stripping.
        field_name: Human-readable field name used in error messages.

    Returns:
        Tuple of ``(is_valid, cleaned_text, error_message)``.
    """
    if text is None or not isinstance(text, str):
        return False, "", f"{field_name} must be a valid text string."

    cleaned = text.strip()
    if not cleaned:
        return False, "", f"{field_name} cannot be empty."

    if len(cleaned) > max_length:
        return (
            False,
            "",
            f"{field_name} exceeds the maximum allowed length of {max_length} characters.",
        )

    return True, cleaned, ""


def hash_input_sha256(value: str) -> str:
    """Return a SHA-256 hex digest for privacy-preserving scan references.

    Storing a one-way cryptographic hash instead of raw URLs or message text
    lets SENTINEL AI track scan counts and duplicates without exposing private
    user content in the local database.
    """
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def short_hash_reference(value: str, length: int = 12) -> str:
    """Return a short prefix of the SHA-256 hash for compact UI display."""
    return hash_input_sha256(value)[:length]


def utc_timestamp_iso() -> str:
    """Return the current UTC timestamp in ISO-8601 format (seconds precision)."""
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()
