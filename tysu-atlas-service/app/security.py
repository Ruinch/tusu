"""Small, dependency-free HTTP safety helpers for the public Atlas API.

The rate limiter is intentionally process-local: it protects upstream public
services and paid/free AI quotas without making SQLite a write bottleneck on
every request.  State is fixed-size, so a flood of unique addresses cannot
grow memory without bound.
"""

from __future__ import annotations

import asyncio
import hashlib
import hmac
import ipaddress
import math
import os
import re
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from typing import Iterable

from fastapi import HTTPException, Request


def _env_int(name: str, default: int, *, minimum: int = 1, maximum: int = 1_000_000) -> int:
    try:
        value = int(os.getenv(name, str(default)))
    except ValueError:
        return default
    return min(max(value, minimum), maximum)


def _enabled(name: str, default: bool = True) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().casefold() not in {"0", "false", "no", "off"}


def _trusted_proxy_networks(raw: str | None = None) -> tuple[ipaddress.IPv4Network | ipaddress.IPv6Network, ...]:
    """Parse exact IPs/CIDRs; invalid entries are ignored rather than trusted."""
    value = raw if raw is not None else os.getenv(
        "TYSU_ATLAS_TRUSTED_PROXIES", "127.0.0.1/32,::1/128"
    )
    networks: list[ipaddress.IPv4Network | ipaddress.IPv6Network] = []
    for item in value.split(","):
        item = item.strip()
        if not item:
            continue
        try:
            networks.append(ipaddress.ip_network(item, strict=False))
        except ValueError:
            continue
    return tuple(networks)


TRUSTED_PROXY_NETWORKS = _trusted_proxy_networks()


def _parse_ip(value: str) -> ipaddress.IPv4Address | ipaddress.IPv6Address | None:
    value = value.strip()
    # Some local reverse proxies include brackets around an IPv6 literal.
    if value.startswith("[") and value.endswith("]"):
        value = value[1:-1]
    try:
        address = ipaddress.ip_address(value)
        if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped is not None:
            return address.ipv4_mapped
        return address
    except ValueError:
        return None


def _is_trusted_proxy(
    address: ipaddress.IPv4Address | ipaddress.IPv6Address,
    networks: Iterable[ipaddress.IPv4Network | ipaddress.IPv6Network] = TRUSTED_PROXY_NETWORKS,
) -> bool:
    return any(address.version == network.version and address in network for network in networks)


def client_ip(
    request: Request,
    networks: Iterable[ipaddress.IPv4Network | ipaddress.IPv6Network] = TRUSTED_PROXY_NETWORKS,
) -> str:
    """Return a canonical client address without blindly trusting proxy headers.

    ``X-Forwarded-For`` is read only if the direct peer is in the configured
    trusted proxy set.  The chain is then walked from right to left until the
    first untrusted hop, which prevents a client-supplied leftmost value from
    bypassing limits when a conforming proxy appends its own address.
    """
    peer_text = request.client.host if request.client else "unknown"
    peer = _parse_ip(peer_text)
    if peer is None:
        return f"peer:{peer_text[:64]}"
    if not _is_trusted_proxy(peer, networks):
        return peer.compressed

    forwarded = request.headers.get("x-forwarded-for", "")
    if not forwarded:
        real_ip = _parse_ip(request.headers.get("x-real-ip", ""))
        return real_ip.compressed if real_ip is not None else peer.compressed

    chain = [_parse_ip(part) for part in forwarded.split(",")]
    # A malformed chain is ambiguous and therefore not trusted.
    if not chain or any(item is None for item in chain):
        return peer.compressed

    selected = peer
    for hop in reversed(chain):
        if not _is_trusted_proxy(selected, networks):
            break
        assert hop is not None
        selected = hop
    return selected.compressed


@dataclass(frozen=True)
class Limit:
    requests: int
    seconds: int


@dataclass
class _Window:
    started: float
    count: int = 0


@dataclass
class _ClientState:
    windows: dict[int, _Window] = field(default_factory=dict)


class InMemoryRateLimiter:
    """Fixed-window limiter with an LRU cap on client/scope buckets."""

    def __init__(self, max_clients: int = 5_000) -> None:
        self.max_clients = max(100, max_clients)
        self._clients: OrderedDict[str, _ClientState] = OrderedDict()
        self._lock = asyncio.Lock()

    async def hit(self, key: str, limits: tuple[Limit, ...]) -> int | None:
        """Register one request, or return the number of seconds until retry."""
        now = time.monotonic()
        async with self._lock:
            state = self._clients.get(key)
            if state is None:
                state = _ClientState()
                self._clients[key] = state
            else:
                self._clients.move_to_end(key)

            retry_after = 0
            for limit in limits:
                window = state.windows.get(limit.seconds)
                if window is None or now - window.started >= limit.seconds:
                    state.windows[limit.seconds] = _Window(started=now)
                    continue
                if window.count >= limit.requests:
                    retry_after = max(retry_after, math.ceil(limit.seconds - (now - window.started)))

            if retry_after:
                return max(1, retry_after)

            for limit in limits:
                state.windows[limit.seconds].count += 1

            while len(self._clients) > self.max_clients:
                self._clients.popitem(last=False)
            return None


RATE_LIMITER = InMemoryRateLimiter(
    _env_int("TYSU_ATLAS_RATE_LIMIT_MAX_CLIENTS", 5_000, minimum=100, maximum=100_000)
)
AI_LIMITS = (
    Limit(_env_int("TYSU_ATLAS_AI_RATE_PER_MINUTE", 8), 60),
    Limit(_env_int("TYSU_ATLAS_AI_RATE_PER_DAY", 100), 86_400),
)
RESEARCH_LIMITS = (
    Limit(_env_int("TYSU_ATLAS_RESEARCH_RATE_PER_MINUTE", 15), 60),
    Limit(_env_int("TYSU_ATLAS_RESEARCH_RATE_PER_DAY", 200), 86_400),
)
INTERNAL_SEARCH_LIMITS = (
    Limit(_env_int("TYSU_ATLAS_INTERNAL_SEARCH_RATE_PER_MINUTE", 24), 60),
    Limit(_env_int("TYSU_ATLAS_INTERNAL_SEARCH_RATE_PER_DAY", 300), 86_400),
)
RATE_LIMIT_MESSAGES = {
    "ru": "Слишком много запросов. Повторите попытку позже.",
    "kk": "Сұраулар тым көп. Кейінірек қайталап көріңіз.",
    "en": "Too many requests. Please try again later.",
}


async def enforce_rate_limit(
    request: Request,
    scope: str,
    limits: tuple[Limit, ...],
    message: str = RATE_LIMIT_MESSAGES["en"],
    identity: str | None = None,
) -> None:
    if not _enabled("TYSU_ATLAS_RATE_LIMIT_ENABLED"):
        return
    retry_after = await RATE_LIMITER.hit(
        f"{scope}:{identity or client_ip(request)}",
        limits,
    )
    if retry_after is not None:
        raise HTTPException(
            status_code=429,
            detail=message,
            headers={"Retry-After": str(retry_after)},
        )


async def limit_ai(request: Request) -> None:
    language = request.query_params.get("lang", "en")
    await enforce_rate_limit(
        request,
        "ai",
        AI_LIMITS,
        RATE_LIMIT_MESSAGES.get(language, RATE_LIMIT_MESSAGES["en"]),
    )


async def limit_research(request: Request) -> None:
    await enforce_rate_limit(request, "research", RESEARCH_LIMITS)


_INTERNAL_HEADER = re.compile(r"^v1:(\d{10}):([a-f0-9]{32}):([a-f0-9]{64})$")


def verified_internal_bucket(request: Request) -> str | None:
    """Verify a short-lived user bucket signed by the Chach server function."""
    value = request.headers.get("x-tysu-atlas-internal", "")
    match = _INTERNAL_HEADER.fullmatch(value)
    if not match:
        return None
    timestamp_text, bucket, signature = match.groups()
    if abs(int(time.time()) - int(timestamp_text)) > 90:
        return None
    secret = (
        os.getenv("TYSU_ATLAS_INTERNAL_TOKEN", "").strip()
        or os.getenv("OPENAI_API_KEY", "").strip()
    )
    if not secret:
        return None
    payload = f"v1:{timestamp_text}:{bucket}".encode()
    expected = hmac.new(secret.encode(), payload, hashlib.sha256).hexdigest()
    return bucket if hmac.compare_digest(signature, expected) else None


async def limit_search(request: Request) -> None:
    bucket = verified_internal_bucket(request)
    if bucket:
        await enforce_rate_limit(
            request,
            "internal-search",
            INTERNAL_SEARCH_LIMITS,
            identity=f"user:{bucket}",
        )
        return
    await limit_research(request)
