"""Single, low-cost text-model path for TYSU Atlas.

All generated text goes through the OpenAI Responses API and the fixed
``gpt-6-luna`` model with reasoning disabled. There are deliberately no model
or provider environment
overrides: deployment configuration can enable the feature with a server-side
``OPENAI_API_KEY``, but cannot silently switch Atlas to another model.
"""

from __future__ import annotations

import os
from typing import Any

import httpx
from .processing_policy import processing_allowed, require_processing_allowed

MODEL = "gpt-6-luna"
RESPONSES_URL = "https://api.openai.com/v1/responses"


def configured() -> bool:
    return processing_allowed() and bool(os.getenv("OPENAI_API_KEY", "").strip())


class LimitReached(Exception):
    def __init__(self, daily: bool = False):
        super().__init__("daily" if daily else "rate")
        self.daily = daily


def _output_text(body: dict[str, Any]) -> str:
    """Extract text from both compact and canonical Responses API shapes."""
    compact = body.get("output_text")
    if isinstance(compact, str) and compact.strip():
        return compact

    chunks: list[str] = []
    for item in body.get("output") or []:
        if not isinstance(item, dict):
            continue
        for part in item.get("content") or []:
            if not isinstance(part, dict) or part.get("type") != "output_text":
                continue
            value = part.get("text")
            if isinstance(value, str):
                chunks.append(value)
    return "".join(chunks)


async def chat(
    messages: list[dict[str, Any]],
    *,
    json_mode: bool = True,
    max_tokens: int = 700,
    timeout: float = 20,
) -> tuple[str, str]:
    """Return ``(content, provider:model)`` from the OpenAI Responses API."""
    payload: dict[str, Any] = {
        "model": MODEL,
        "input": messages,
        "reasoning": {"effort": "none"},
        "max_output_tokens": max_tokens,
        "text": {"verbosity": "low"},
        "store": False,
    }
    if json_mode:
        payload["text"]["format"] = {"type": "json_object"}
    body = await _response(payload, timeout=timeout)
    content = _output_text(body).strip()
    if not content:
        reason = body.get("incomplete_details") or "missing output_text"
        raise ValueError(f"OpenAI Responses API returned no text: {reason}")
    return content, f"openai:{MODEL}"


async def web_search(prompt: str, *, max_tokens: int = 220, timeout: float = 48) -> dict[str, Any]:
    """Run Luna's web-search tool and return metadata for citation extraction."""
    payload: dict[str, Any] = {
        "model": MODEL,
        "input": prompt,
        "reasoning": {"effort": "none"},
        "tools": [{"type": "web_search", "search_context_size": "low"}],
        "tool_choice": "required",
        "include": ["web_search_call.action.sources"],
        "max_output_tokens": max_tokens,
        "text": {"verbosity": "low"},
        "store": False,
    }
    return await _response(payload, timeout=timeout)


async def _response(payload: dict[str, Any], *, timeout: float) -> dict[str, Any]:
    require_processing_allowed()
    key = os.getenv("OPENAI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("OPENAI_API_KEY is not configured")

    async with httpx.AsyncClient(timeout=timeout) as client:
        response = await client.post(
            RESPONSES_URL,
            json=payload,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )

    if response.status_code in (413, 429):
        detail = response.text.casefold()
        raise LimitReached("per day" in detail or "daily" in detail or "tpd" in detail)
    response.raise_for_status()

    body = response.json()
    if not isinstance(body, dict):
        raise ValueError("OpenAI Responses API returned an invalid payload")
    return body
