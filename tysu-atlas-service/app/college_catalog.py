"""Official Kazakhstan TVET institution catalogue used by Atlas.

The public Talap map renders its complete catalogue into the page as the
``collegeNames`` JSON array.  There is no documented JSON API, so this module
parses that published payload, keeps a bounded cache and exposes only the
fields Atlas needs.  Talap numeric IDs are never exposed as our primary key:
the public Atlas ID is a namespaced deterministic hash.
"""

from __future__ import annotations

import asyncio
import hashlib
import html
import json
import os
import re
import time
from collections.abc import Awaitable, Callable
from difflib import SequenceMatcher
from typing import Any
from urllib.parse import quote, urlparse

import httpx

from . import db
from .integrations import USER_AGENT


TALAP_MAP_URL = "https://map.talap.edu.kz/map/"
CATALOG_CACHE_KEY = "talap-colleges:v4"
COLLEGE_ID_RE = re.compile(r"^kz-tvet:[0-9a-f]{16}$")
_CATALOG_TTL_SECONDS = max(900, int(os.getenv("TALAP_CATALOG_TTL_SECONDS", "21600")))
_memory_cache: tuple[float, list[dict[str, Any]]] | None = None
_lock = asyncio.Lock()

_COLLEGE_NAMES_RE = re.compile(
    r"var\s+collegeNames\s*=\s*JSON\.parse\((\"(?:\\.|[^\"\\])*\")\)\s*;",
    re.S,
)
_COORDS_RE = re.compile(r"\bcoords\s*=\s*(\[\[.*?\]\])\s*[,;]", re.S)
_OPTION_RE = re.compile(
    r"(<option\b[^>]*\bdata-id=\"\d+\"[^>]*>)(.*?)</option>",
    re.I | re.S,
)
_SPECIALTY_RE = re.compile(
    # Kazakhstan TVET codes in the source use levels 01–10. Constraining the
    # prefix prevents an unformatted +7 mobile number from becoming a fake
    # specialty when Talap omits the dash before a legitimate title.
    r"(?:^|[;,])\s*((?:0[1-9]|10)\d{6})\s*(?:[-–]\s*)?[«\"]?([^;»\"]+)"
)
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_RE = re.compile(r"(?<!\d)(?:\+?7|8)\s*\(?\d{3,4}\)?[\d\s-]{4,}")
_SITE_RE = re.compile(
    r"(?<![@\w])(?:https?://)?(?:www\.)?[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?"
    r"\.[A-Za-z]{2,}(?:/[^\s,;]*)?",
    re.I,
)
_LEGAL_PREFIX_RE = re.compile(
    r"^(?:ГККП|КГКП|КГУ|КГКП|ГКП|РГУ|НАО|ТОО|ЧУ|Учреждение|Частное\s+учреждение)\s+",
    re.I,
)
_REGIONS = (
    "Акмолинская область", "Актюбинская область", "Алматинская область",
    "Атырауская область", "Восточно-Казахстанская область", "Жамбылская область",
    "Западно-Казахстанская область", "Карагандинская область", "Костанайская область",
    "Кызылординская область", "Мангистауская область", "Павлодарская область",
    "Северо-Казахстанская область", "Туркестанская область", "Область Абай",
    "Область Жетісу", "Область Ұлытау", "г.Алматы", "г.Астана", "г.Шымкент",
)


class TalapCatalogError(RuntimeError):
    pass


def _normalise(value: str) -> str:
    return " ".join(re.sub(r"[^\w]+", " ", value.casefold()).split())


def _college_id(source_identity: str) -> str:
    digest = hashlib.sha256(f"talap:{source_identity}".encode()).hexdigest()[:16]
    return f"kz-tvet:{digest}"


def _json_parse_literal(page: str) -> list[str]:
    match = _COLLEGE_NAMES_RE.search(page)
    if not match:
        raise TalapCatalogError("Talap page does not contain collegeNames")
    try:
        embedded_json = json.loads(match.group(1))
        rows = json.loads(embedded_json)
    except (json.JSONDecodeError, TypeError) as exc:
        raise TalapCatalogError("Talap collegeNames is malformed") from exc
    if not isinstance(rows, list) or not all(isinstance(row, str) for row in rows):
        raise TalapCatalogError("Talap collegeNames has an unexpected shape")
    return rows


def _options(page: str) -> list[tuple[str, str]]:
    result: list[tuple[str, str]] = []
    for tag, body in _OPTION_RE.findall(page):
        id_match = re.search(r'\bdata-id="(\d+)"', tag, re.I)
        if not id_match:
            continue
        label = html.unescape(re.sub(r"<[^>]+>", " ", body))
        label = re.sub(r"\s+", " ", label).strip()
        if label:
            result.append((id_match.group(1), label))
    return result


def _coordinates(page: str) -> list[list[float]]:
    match = _COORDS_RE.search(page)
    if not match:
        return []
    try:
        values = json.loads(match.group(1))
    except json.JSONDecodeError:
        return []
    return values if isinstance(values, list) else []


def _row_name(row: str, option_names: list[str]) -> str:
    """Extract the institution name from a Talap map record.

    The HTML select is alphabetic while ``collegeNames`` follows map-point
    order, so the two arrays must not be zipped. Most rows begin with the exact
    select label. The quoted-name fallback covers records which are present on
    the map but temporarily absent or spelled differently in the select.
    """
    exact = [name for name in option_names if row.casefold().startswith(name.casefold())]
    if exact:
        return max(exact, key=len)

    stops = [
        match.start()
        for pattern in (_PHONE_RE, _EMAIL_RE, _SITE_RE, _SPECIALTY_RE)
        if (match := pattern.search(row)) is not None
    ]
    contact_start = min(stops, default=len(row))
    head = row[:contact_start]
    quote_end = head.rfind("»")
    if quote_end >= 0:
        end = quote_end + 1
        # A few official names carry the supervising ministry in parentheses
        # immediately after the closing quote; it is part of the select label.
        suffix = head[end:]
        parenthetical = re.match(r"\s*(\([^)]{2,200}\))", suffix)
        if parenthetical:
            end += parenthetical.end()
        return row[:end].strip(" ,")
    return head.split(",", 1)[0].strip(" ,")


def _option_ids(options: list[tuple[str, str]]) -> dict[str, list[str]]:
    result: dict[str, list[str]] = {}
    for talap_id, name in options:
        result.setdefault(_normalise(name), []).append(talap_id)
    return result


def _website(row: str) -> tuple[str | None, str | None]:
    email_domains = {email.rsplit("@", 1)[-1].casefold() for email in _EMAIL_RE.findall(row)}
    for candidate in _SITE_RE.findall(row):
        raw = candidate.rstrip("./")
        host_candidate = re.sub(r"^https?://", "", raw, flags=re.I).split("/", 1)[0].casefold()
        if host_candidate in email_domains:
            continue
        url = raw if raw.lower().startswith(("http://", "https://")) else "https://" + raw
        parsed = urlparse(url)
        if parsed.hostname:
            # Atlas only emits HTTPS links. The image pipeline still treats the
            # site as an identity hint, not as permission to copy its photos.
            return parsed._replace(scheme="https").geturl(), parsed.hostname.casefold()
    return None, None


def _contact_fingerprint(row: str) -> tuple[tuple[str, ...], str, str | None]:
    """Language-independent identity hints used to verify RU/KK row order."""
    emails = tuple(sorted(value.casefold() for value in _EMAIL_RE.findall(row)))
    phone_match = _PHONE_RE.search(row)
    phone = re.sub(r"\D", "", phone_match.group(0)) if phone_match else ""
    return emails, phone, _website(row)[1]


def _address(row: str, name: str) -> str | None:
    """Return Talap's address segment without guessing missing components.

    The embedded record starts with the display name and then publishes the
    administrative area/address before phone, email, website and specialties.
    We retain that official free-text segment as-is instead of trying to turn
    it into a potentially incorrect structured postal address.
    """
    tail = row.strip()
    if tail.casefold().startswith(name.casefold()):
        tail = tail[len(name):]
    else:
        position = tail.casefold().find(name.casefold())
        if position >= 0:
            tail = tail[position + len(name):]
        else:
            return None
    stops = [
        match.start()
        for pattern in (_PHONE_RE, _EMAIL_RE, _SITE_RE, _SPECIALTY_RE)
        if (match := pattern.search(tail)) is not None
    ]
    if stops:
        tail = tail[:min(stops)]
    address = re.sub(r"\s+", " ", tail).strip(" ,;.")
    return address or None


def _region_and_city(row: str) -> tuple[str | None, str | None]:
    region = next((value for value in _REGIONS if value.casefold() in row.casefold()), None)
    tail = row
    if region:
        start = row.casefold().find(region.casefold()) + len(region)
        tail = row[start:start + 350]
    city_match = re.search(r"(?:\bг\.|\bгород\s+)([^,;]{2,80})", tail, re.I)
    city = city_match.group(1).strip(" .«»\"") if city_match else None
    if not city and region and region.startswith("г."):
        city = region.removeprefix("г.")
    return region, city


def _simple_alias(name: str) -> str | None:
    alias = _LEGAL_PREFIX_RE.sub("", name).strip(" «»\"")
    return alias if alias and _normalise(alias) != _normalise(name) else None


def parse_talap_catalog(page: str, kazakh_page: str | None = None) -> list[dict[str, Any]]:
    """Parse the server-rendered Talap catalogue without executing scripts."""
    rows = _json_parse_literal(page)
    options = _options(page)
    coords = _coordinates(page)
    if not options:
        raise TalapCatalogError("Talap page does not contain college options")

    option_names = [name for _, name in options]
    ids_by_name = _option_ids(options)
    used_ids: set[str] = set()
    kk_names: list[str | None] = []
    if kazakh_page:
        kk_rows = _json_parse_literal(kazakh_page)
        kk_options = _options(kazakh_page)
        kk_option_names = [name for _, name in kk_options]
        # Talap currently publishes both languages in the same map-point order.
        # Verify that invariant before pairing translated names by index; equal
        # lengths alone would silently attach the wrong alias after a reorder.
        kk_coords = _coordinates(kazakh_page)
        same_order = (
            len(kk_rows) == len(rows)
            and bool(coords)
            and kk_coords == coords
            and all(
                _contact_fingerprint(ru_row) == _contact_fingerprint(kk_row)
                for ru_row, kk_row in zip(rows, kk_rows, strict=True)
            )
        )
        if same_order:
            kk_names = [_row_name(row, kk_option_names) for row in kk_rows]

    result: list[dict[str, Any]] = []
    for index, row in enumerate(rows):
        name = _row_name(row, option_names)
        available_ids = [value for value in ids_by_name.get(_normalise(name), []) if value not in used_ids]
        talap_id = available_ids[0] if available_ids else None
        if talap_id:
            used_ids.add(talap_id)
        specialties = [
            {"code": code, "title": re.sub(r"\s+", " ", title).strip()}
            for code, title in _SPECIALTY_RE.findall(row)
        ]
        specialties = list({item["code"]: item for item in specialties}.values())
        website, domain = _website(row)
        region, city = _region_and_city(row)
        # ``college`` is the map's real GET filter. ``collegeId`` alone is
        # ignored by Talap, so do not advertise it as a record deep-link.
        registry_url = f"{TALAP_MAP_URL}?college={quote(name, safe='')}"
        kk_name = kk_names[index] if index < len(kk_names) else None
        # Media identity checks consume ``aliases`` directly. Keep the
        # canonical RU registry name in that set as well as its shorter and KZ
        # variants, otherwise an exact official-name photo can be discarded.
        aliases = [value for value in (name, _simple_alias(name), kk_name) if value]
        coordinates = coords[index] if index < len(coords) else None
        campus_coordinates = None
        if (
            isinstance(coordinates, list) and len(coordinates) == 2
            and all(isinstance(value, (int, float)) for value in coordinates)
            and -90 <= coordinates[0] <= 90 and -180 <= coordinates[1] <= 180
        ):
            campus_coordinates = {
                "lat": coordinates[0], "lon": coordinates[1],
                "source": registry_url, "source_label": "Карта организаций ТиПО Talap",
                "precision": "official_registry_point",
            }
        fallback_identity = _normalise(name)
        if isinstance(coordinates, list) and len(coordinates) == 2:
            fallback_identity += f":{coordinates[0]}:{coordinates[1]}"
        source_identity = f"id:{talap_id}" if talap_id else f"map:{fallback_identity}"
        institution_id = _college_id(source_identity)
        result.append({
            "institution_id": institution_id,
            "institution_type": "college",
            "name": name,
            "aliases": list(dict.fromkeys(aliases)),
            "city": city,
            "region": region,
            "address": _address(row, name),
            "country": "Kazakhstan",
            "country_code": "KZ",
            "official_website": website,
            "official_domain": domain,
            "wikidata_id": None,
            "types": ["education", "college", "tvet"],
            "registry_source": "talap",
            "registry_id": talap_id or source_identity,
            "registry_url": registry_url,
            "specialties": specialties,
            "specialty_codes": [item["code"] for item in specialties],
            "campus_coordinates": campus_coordinates,
            "catalogue_url": TALAP_MAP_URL,
        })
    return result


async def catalogue(
    before_live_fetch: Callable[[], Awaitable[None]] | None = None,
) -> list[dict[str, Any]]:
    global _memory_cache
    now = time.monotonic()
    if _memory_cache and now - _memory_cache[0] < _CATALOG_TTL_SECONDS:
        return _memory_cache[1]
    try:
        cached = db.get_cached(CATALOG_CACHE_KEY)
    except Exception:
        cached = None
    if isinstance(cached, list) and cached:
        _memory_cache = (now, cached)
        return cached

    async with _lock:
        now = time.monotonic()
        if _memory_cache and now - _memory_cache[0] < _CATALOG_TTL_SECONDS:
            return _memory_cache[1]
        if before_live_fetch is not None:
            await before_live_fetch()
        try:
            async with httpx.AsyncClient(
                timeout=httpx.Timeout(15), follow_redirects=True,
                headers={"User-Agent": USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
            ) as client:
                ru_response, kk_response = await asyncio.gather(
                    client.get(TALAP_MAP_URL),
                    client.get(TALAP_MAP_URL, params={"lang": "kz"}),
                )
                ru_response.raise_for_status()
                kk_response.raise_for_status()
            parsed = parse_talap_catalog(ru_response.text, kk_response.text)
        except (httpx.HTTPError, TalapCatalogError) as exc:
            raise TalapCatalogError(type(exc).__name__) from exc
        _memory_cache = (time.monotonic(), parsed)
        try:
            db.set_cached(CATALOG_CACHE_KEY, parsed, _CATALOG_TTL_SECONDS)
        except Exception:
            pass
        return parsed


def _score(query: str, item: dict[str, Any]) -> float:
    if not query.strip():
        return 1.0
    wanted = _normalise(query)
    names = [
        str(item.get("name") or ""),
        *(str(v) for v in item.get("aliases") or []),
        *(str(v) for v in item.get("specialty_codes") or []),
        *(str(v.get("title") or "") for v in item.get("specialties") or [] if isinstance(v, dict)),
    ]
    best = 0.0
    for name in names:
        candidate = _normalise(name)
        if wanted == candidate:
            best = max(best, 100.0)
        elif candidate.startswith(wanted):
            best = max(best, 88.0)
        elif wanted in candidate:
            best = max(best, 74.0)
        else:
            overlap = len(set(wanted.split()) & set(candidate.split()))
            if overlap:
                best = max(best, 45.0 + 8.0 * overlap)
            best = max(best, 60.0 * SequenceMatcher(None, wanted, candidate).ratio())
    place = _normalise(" ".join(str(item.get(key) or "") for key in ("city", "region", "address")))
    if wanted and wanted in place:
        best = max(best, 65.0)
    return best


async def suggest_colleges(
    query: str,
    *,
    specialty: str | None = None,
    page: int = 1,
    before_live_fetch: Callable[[], Awaitable[None]] | None = None,
) -> dict[str, Any]:
    items = await catalogue(before_live_fetch)
    specialty_value = re.sub(r"\D", "", specialty or "")[:8]
    ranked: list[tuple[float, dict[str, Any]]] = []
    for item in items:
        if specialty_value and not any(
            str(code).startswith(specialty_value) for code in item.get("specialty_codes") or []
        ):
            continue
        relevance = _score(query, item)
        if query.strip() and relevance < 38:
            continue
        ranked.append((relevance, item))
    ranked.sort(key=lambda pair: (
        -pair[0], str(pair[1].get("city") or ""), str(pair[1].get("name") or "")
    ))
    page_size = 20
    start = (max(1, page) - 1) * page_size
    selected = ranked[start:start + page_size]
    query_digits = re.sub(r"\D", "", query) or specialty_value
    results = []
    for relevance, item in selected:
        specialty_match = bool(query_digits) and any(
            str(code).startswith(query_digits) or query_digits.startswith(str(code))
            for code in item.get("specialty_codes") or []
        )
        results.append({
            **item,
            "match": (
                "совпадение специальности" if specialty_match else
                "точное совпадение" if relevance >= 100 else "совпадение названия"
            ),
            "match_kind": (
                "specialty" if specialty_match else
                "exact" if relevance >= 100 else "name" if relevance >= 70 else "similar"
            ),
        })
    return {
        "query": query,
        "kind": "college",
        "country": "KZ",
        "specialty": specialty_value or None,
        "results": results,
        "ambiguous": len(results) > 1,
        "source": "Официальная карта организаций ТиПО Talap",
        "registry_url": TALAP_MAP_URL,
        "page": max(1, page),
        "total": len(ranked),
        "has_more": start + page_size < len(ranked),
        "warning": None,
    }


async def get_college(institution_id: str) -> dict[str, Any] | None:
    if not COLLEGE_ID_RE.fullmatch(institution_id):
        return None
    return next((item for item in await catalogue() if item["institution_id"] == institution_id), None)
