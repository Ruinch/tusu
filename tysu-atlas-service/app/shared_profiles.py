"""Cross-instance profile cache for the embedded Vercel deployment.

SQLite remains a fast per-process cache. On Vercel, complete public institution
profiles are also mirrored into Runtime Cache so `/ask`, `/compare` and asset
requests do not depend on landing on the same serverless instance.
"""

from __future__ import annotations

import asyncio
import json
import os
import sqlite3
import time
from typing import Any

from . import db


_TRUE_VALUES = {"1", "true", "yes", "on"}
_MAX_CACHE_BYTES = 1_900_000
_CACHE_IO_TIMEOUT_SECONDS = 2.0
_runtime_cache: Any | None = None
_runtime_cache_checked = False


def _enabled() -> bool:
    return os.getenv("TYSU_ATLAS_RUNTIME_CACHE", "").strip().casefold() in _TRUE_VALUES


def _cache(version: str) -> Any | None:
    global _runtime_cache, _runtime_cache_checked
    if not _enabled():
        return None
    if _runtime_cache_checked:
        return _runtime_cache
    _runtime_cache_checked = True
    try:
        from vercel.functions import AsyncRuntimeCache

        # Versioning prevents a profile created by an older evidence pipeline
        # from being treated as current after a deployment.
        _runtime_cache = AsyncRuntimeCache(namespace=f"tysu-atlas:{version}")
    except (ImportError, RuntimeError, ValueError) as exc:
        print(f"[tysu-atlas] Runtime Cache unavailable: {type(exc).__name__}")
        _runtime_cache = None
    return _runtime_cache


def _key(institution_key: str) -> str:
    return f"profile:{institution_key}"


async def get_profile(institution_key: str, version: str) -> dict[str, Any] | None:
    try:
        local = db.get_profile(institution_key)
    except (OSError, ValueError, sqlite3.Error) as exc:
        print(f"[tysu-atlas] SQLite L1 read failed: {type(exc).__name__}")
        local = None
    if local and local.get("pipeline_version") == version:
        return local
    # An older pipeline may have accepted URLs or licence metadata that the
    # current version deliberately rejects. It is not a safe fallback.
    local = None

    cache = _cache(version)
    if cache is None:
        return local
    try:
        stored = await asyncio.wait_for(
            cache.get(_key(institution_key)),
            timeout=_CACHE_IO_TIMEOUT_SECONDS,
        )
    except TimeoutError:
        print("[tysu-atlas] Runtime Cache read timed out")
        return local
    except Exception as exc:  # Cache failure must never take Atlas down.
        print(f"[tysu-atlas] Runtime Cache read failed: {type(exc).__name__}")
        return local
    if not isinstance(stored, dict):
        return local
    payload = stored.get("profile")
    record = stored.get("institution_record")
    stored_at = stored.get("stored_at")
    if (
        not isinstance(payload, dict)
        or payload.get("pipeline_version") != version
        or not isinstance(record, dict)
    ):
        return local

    # Hydrate this instance's SQLite L1 so detailed asset reads stay cheap.
    try:
        db.save_profile(
            payload,
            record,
            int(stored_at) if isinstance(stored_at, (int, float)) else None,
        )
    except (OSError, ValueError, sqlite3.Error):
        pass
    result = dict(payload)
    if isinstance(stored_at, (int, float)):
        result["cache_age_seconds"] = max(0, int(time.time() - stored_at))
    return result


async def save_profile(
    profile: dict[str, Any],
    institution_record: dict[str, Any],
) -> None:
    try:
        db.save_profile(profile, institution_record)
    except (OSError, ValueError, sqlite3.Error) as exc:
        print(f"[tysu-atlas] SQLite L1 write failed: {type(exc).__name__}")
    version = str(profile.get("pipeline_version") or "unknown")
    cache = _cache(version)
    if cache is None:
        return
    value = {
        "profile": profile,
        "institution_record": institution_record,
        "stored_at": int(time.time()),
    }
    encoded_size = len(json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))
    if encoded_size > _MAX_CACHE_BYTES:
        print(f"[tysu-atlas] Profile {profile.get('institution', {}).get('institution_id', '')} is too large for Runtime Cache")
        return
    ttl = max(300, int(os.getenv("CACHE_TTL_SECONDS", "86400")))
    institution = profile.get("institution", {})
    institution_key = str(institution.get("ror_id") or institution.get("institution_id") or "")
    if not institution_key:
        return
    try:
        await asyncio.wait_for(
            cache.set(
                _key(institution_key),
                value,
                {
                    "ttl": ttl,
                    "tags": [f"tysu-atlas:{institution_key}"],
                    "name": "TYSU Atlas institution profile",
                },
            ),
            timeout=_CACHE_IO_TIMEOUT_SECONDS,
        )
    except TimeoutError:
        print("[tysu-atlas] Runtime Cache write timed out")
    except Exception as exc:  # A cache miss can always be rebuilt from sources.
        print(f"[tysu-atlas] Runtime Cache write failed: {type(exc).__name__}")
