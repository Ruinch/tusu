"""Server-side AI processing gate, without reading or logging user content.

The confirmation is an operator attestation after provider settings/contracts
are checked. It does not configure a provider, execute a DPA or promise ZDR.
"""

from __future__ import annotations

import os


def processing_allowed() -> bool:
    production = any(
        os.getenv(name, "").strip().casefold() == "production"
        for name in ("NODE_ENV", "VERCEL_ENV")
    )
    return not production or os.getenv("TYSU_AI_NO_TRAINING_CONFIRMED", "").strip().casefold() == "true"


class ProcessingNotConfirmed(RuntimeError):
    """No provider request may be made while this production gate is closed."""


def require_processing_allowed() -> None:
    if not processing_allowed():
        raise ProcessingNotConfirmed("AI processing is unavailable pending operator confirmation")
