"""TYSU Atlas API: the research and evidence module of TYSU."""

from __future__ import annotations

import asyncio
import json
import os
import re
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

from fastapi import Depends, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

BASE = Path(__file__).resolve().parents[1]


def load_local_env() -> None:
    """Load only missing local development settings. The file is gitignored."""
    env_file = BASE / ".env"
    if not env_file.exists():
        return
    for raw_line in env_file.read_text().splitlines():
        if "=" not in raw_line or raw_line.lstrip().startswith("#"):
            continue
        key, value = raw_line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip("'\""))


# Middleware and limit objects are constructed at import time, so local
# development configuration must be loaded before those objects are imported.
load_local_env()

from . import ask as ask_module, db, llm, shared_profiles, triage, vision
from .atlas import build_atlas, campus_geocode_crosscheck, isochrone, enrich_osm
from .college_catalog import (
    COLLEGE_ID_RE,
    TalapCatalogError,
    get_college,
    suggest_colleges,
)
from .discovery import suggest, SEEDS
from .integrations import SourceError, Sources, official_youtube_channel
from .pipeline import VERSION as PIPELINE_VERSION, build_profile, build_preview, institution_summary, latest_student_count, norm
from .security import limit_ai, limit_research, limit_search
from .voices import cached_voices, student_voices


ROR_ID = re.compile(r"^[0-9a-z]{9}$")
PREFIXED_ROR_ID = re.compile(r"^ror:([0-9a-z]{9})$")
# The wider multi-source search remains bounded below the route ceiling. It
# covers the whole server-side flow (including ROR) and reserves the last few
# seconds for serialisation and transfer instead of cutting metadata collection
# at the point where the first useful photos are ready.
PROFILE_BUDGET_SECONDS = min(45.0, max(15.0, float(os.getenv("PROFILE_BUDGET_SECONDS", "27"))))
AI_ROUTE_BUDGET_SECONDS = min(
    52.0,
    max(5.0, float(os.getenv("TYSU_ATLAS_AI_ROUTE_TIMEOUT_SECONDS", "48"))),
)
# P1.9: two visitors asking for the same university must not run two identical
# pipelines against Wikimedia. The second one waits for the first result.
_inflight: dict[str, asyncio.Task] = {}


def cors_origins() -> list[str]:
    """Return exact browser origins; wildcard values are never accepted."""
    configured = os.getenv(
        "TYSU_ATLAS_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
    )
    origins: list[str] = []
    for candidate in configured.split(","):
        candidate = candidate.strip().rstrip("/")
        parsed = urlparse(candidate)
        if (
            candidate
            and "*" not in candidate
            and parsed.scheme in {"http", "https"}
            and parsed.netloc
            and not parsed.path
            and not parsed.params
            and not parsed.query
            and not parsed.fragment
        ):
            origins.append(candidate)
    return list(dict.fromkeys(origins))


@asynccontextmanager
async def lifespan(_: FastAPI):
    load_local_env()
    # Refresh the adapter value as well, so process-level overrides applied by
    # the host before startup always win over its import-time default.
    from . import integrations
    integrations.USER_AGENT = os.getenv("TYSU_ATLAS_USER_AGENT", integrations.USER_AGENT)
    db.initialize()
    yield


app = FastAPI(
    title="TYSU Atlas API",
    description="First-party research and evidence service for TYSU.",
    version=PIPELINE_VERSION,
    lifespan=lifespan,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins(),
    allow_methods=["GET", "POST"],
    allow_headers=["Accept", "Content-Type"],
    max_age=600,
)
STATIC_DIR = BASE / "static"
if STATIC_DIR.exists():
    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def valid_ror(ror_id: str) -> str:
    if not ROR_ID.fullmatch(ror_id):
        raise HTTPException(400, "Invalid ROR ID")
    return ror_id


def valid_institution_key(value: str) -> str:
    """Normalise public IDs while preserving every legacy bare ROR URL."""
    candidate = value.strip().casefold()
    if ROR_ID.fullmatch(candidate):
        return candidate
    prefixed = PREFIXED_ROR_ID.fullmatch(candidate)
    if prefixed:
        return prefixed.group(1)
    if COLLEGE_ID_RE.fullmatch(candidate):
        return candidate
    raise HTTPException(400, "Invalid institution ID")


async def institution_record(institution_key: str, sources: Sources) -> dict[str, Any]:
    if institution_key.startswith("kz-tvet:"):
        try:
            record = await get_college(institution_key)
        except TalapCatalogError as exc:
            raise SourceError("talap", str(exc)) from exc
        if not record:
            raise HTTPException(404, "College not found in the Talap registry")
        sources.events.append({"provider": "talap", "outcome": "ok", "elapsed_ms": 0})
        return record
    return await sources.ror_get(institution_key)


@app.get("/")
async def index() -> FileResponse:
    # The page names versioned assets (?v=N); it must itself never be cached,
    # or a visitor keeps yesterday's scripts after a deploy.
    index_file = STATIC_DIR / "index.html"
    if not index_file.exists():
        raise HTTPException(404, "TYSU Atlas is available through the TYSU interface")
    return FileResponse(index_file, headers={"Cache-Control": "no-cache"})


@app.get("/api/health")
async def health() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "TYSU Atlas",
        "product": "TYSU",
        "database": "sqlite",
        "version": app.version,
    }


@app.get("/api/integrations")
async def integrations() -> dict[str, Any]:
    return {
        "required": ["ROR", "Talap TVET map", "Wikidata", "Wikimedia Commons", "SQLite"],
        "keyless_enrichment": ["OpenAlex", "Open-Meteo"],
        "optional_configured": {
            "Nominatim": bool(os.getenv("TYSU_ATLAS_USER_AGENT")) and "your-email@example.com" not in os.getenv("TYSU_ATLAS_USER_AGENT", ""),
            "Flickr": bool(os.getenv("FLICKR_API_KEY")),
            "Brave Search": bool(os.getenv("BRAVE_API_KEY")),
            "YouTube Data API": bool(os.getenv("YOUTUBE_API_KEY")),
            "openrouteservice": bool(os.getenv("OPENROUTESERVICE_API_KEY")),
            "OpenAI AI (gpt-6-luna, none)": llm.configured(),
            "Vision check (OpenAI)": vision.provider() and f"{vision.provider()}:{vision.model_name()}",
            "AI caption triage (text)": triage.configured() and triage.model_name(),
            "Text AI model": llm.MODEL if llm.configured() else False,
            "Student voices search": "tavily" if os.getenv("TAVILY_API_KEY") else ("OpenAI web search (fallback)" if llm.configured() else "reddit archive only"),
            "Openverse client": bool(os.getenv("OPENVERSE_CLIENT_ID")),
            "Europeana": bool(os.getenv("EUROPEANA_API_KEY")),
            "Mapbox": bool(os.getenv("MAPBOX_TOKEN")),
        },
        "basemap": "MapLibre GL + OpenFreeMap (no key required); Mapbox is an optional cross-check only.",
        "note": "Source discovery does not grant permission to republish a photo.",
    }


@app.get("/api/institutions")
async def search_institutions(
    request: Request,
    q: str = Query(default="", max_length=120),
    kind: str = Query(default="university", pattern="^(university|college)$"),
    specialty: str | None = Query(default=None, max_length=40),
    country: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
) -> dict[str, Any]:
    async def before_live_search() -> None:
        await limit_search(request)

    if kind == "college":
        if country and country.upper() != "KZ":
            return {"query": q, "kind": "college", "country": country.upper(),
                    "specialty": specialty, "results": [], "ambiguous": False,
                    "source": "Официальная карта организаций ТиПО Talap", "page": 1,
                    "total": 0, "has_more": False, "warning": None}
        if len(q.strip()) < 2 and not re.sub(r"\D", "", specialty or ""):
            raise HTTPException(422, "Enter a college name or specialty code")
        try:
            return await suggest_colleges(q, specialty=specialty, before_live_fetch=before_live_search)
        except TalapCatalogError as exc:
            raise HTTPException(502, "Talap college catalogue unavailable") from exc
    if len(q.strip()) < 2:
        raise HTTPException(422, "University search requires at least 2 characters")
    return await suggest(q, before_live_search=before_live_search, country_code=country)


@app.get("/api/search/suggest")
async def search_suggestions(
    request: Request,
    q: str = Query(default="", max_length=120),
    page: int = Query(default=1, ge=1, le=500),
    kind: str = Query(default="university", pattern="^(university|college)$"),
    specialty: str | None = Query(default=None, max_length=40),
    country: str | None = Query(default=None, min_length=2, max_length=2, pattern="^[A-Za-z]{2}$"),
) -> dict[str, Any]:
    async def before_live_search() -> None:
        await limit_search(request)

    if kind == "college":
        if country and country.upper() != "KZ":
            return {"query": q, "kind": "college", "country": country.upper(),
                    "specialty": specialty, "results": [], "ambiguous": False,
                    "source": "Официальная карта организаций ТиПО Talap", "page": page,
                    "total": 0, "has_more": False, "warning": None}
        if len(q.strip()) < 2 and not re.sub(r"\D", "", specialty or ""):
            raise HTTPException(422, "Enter a college name or specialty code")
        try:
            return await suggest_colleges(
                q, specialty=specialty, page=page, before_live_fetch=before_live_search,
            )
        except TalapCatalogError as exc:
            raise HTTPException(502, "Talap college catalogue unavailable") from exc
    if len(q.strip()) < 2:
        raise HTTPException(422, "University search requires at least 2 characters")
    return await suggest(q, page, before_live_search=before_live_search, country_code=country)


@app.get("/api/atlas/{institution_id}")
async def atlas(institution_id: str) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    cached = await shared_profiles.get_profile(institution_key, PIPELINE_VERSION)
    if not cached:
        seed = next((item for item in SEEDS if item['ror_id'] == institution_key), None)
        if seed:
            return build_atlas({
                **seed,
                "institution_id": f"ror:{institution_key}",
                "institution_type": "university",
                "registry_source": "ror",
                "registry_url": f"https://ror.org/{institution_key}",
            }, [])
        sources = Sources()
        try:
            record = await institution_record(institution_key, sources)
            return build_atlas(institution_summary(record), [])
        except SourceError as exc:
            raise HTTPException(502, "Geography source unavailable") from exc
        finally:
            await sources.close()
    return await enrich_osm(build_atlas(cached["institution"], cached["assets"]), cached['institution'])


@app.get("/api/atlas/{institution_id}/isochrone", dependencies=[Depends(limit_research)])
async def campus_isochrone(institution_id: str, mode: str = "walking", minutes: int = 15) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    item = await atlas(institution_key)
    if not item["campuses"] or item["campuses"][0]["precision"] == "city_centroid":
        return {"available": False, "reason": "Точная точка кампуса не подтверждена; расчёт от центра города вводил бы в заблуждение."}
    campus = item["campuses"][0]
    return await isochrone(campus["lat"], campus["lon"], mode, minutes)


@app.get("/api/profiles/{institution_id}/preview", dependencies=[Depends(limit_research)])
async def profile_preview(institution_id: str) -> dict[str, Any]:
    """First licensed photographs in a few seconds, while the full build runs."""
    institution_key = valid_institution_key(institution_id)
    cached = await shared_profiles.get_profile(institution_key, PIPELINE_VERSION)
    if cached and cached.get("pipeline_version") == PIPELINE_VERSION:
        return {"institution": cached["institution"], "assets": cached["assets"][:12],
                "elapsed_ms": 0, "preview": True, "from_cache": True}
    started = time.monotonic()
    sources = Sources(priority=True)
    try:
        record = await institution_record(institution_key, sources)
        return await asyncio.wait_for(build_preview(sources, record, started=started), timeout=12)
    except (SourceError, TimeoutError) as exc:
        raise HTTPException(502, "Preview unavailable; the full profile is still being built") from exc
    finally:
        await sources.close()


@app.get("/api/profiles/{institution_id}", dependencies=[Depends(limit_research)])
async def profile(institution_id: str, refresh: bool = False) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    cached = await shared_profiles.get_profile(institution_key, PIPELINE_VERSION)
    ttl = int(os.getenv("CACHE_TTL_SECONDS", "86400"))
    if cached and not refresh and cached.get("pipeline_version") == PIPELINE_VERSION and cached["cache_age_seconds"] < ttl:
        cached = dict(cached)
        cached["from_cache"] = True
        cached["refresh_degraded"] = False
        return cached

    existing = _inflight.get(institution_key)
    if existing is not None and not existing.done():
        return await asyncio.shield(existing)
    task = asyncio.ensure_future(_build(institution_key, cached))
    _inflight[institution_key] = task
    def discard_finished(completed: asyncio.Task) -> None:
        if _inflight.get(institution_key) is completed:
            _inflight.pop(institution_key, None)
    task.add_done_callback(discard_finished)
    try:
        return await asyncio.shield(task)
    finally:
        if _inflight.get(institution_key) is task and task.done():
            _inflight.pop(institution_key, None)


async def _build(institution_key: str, cached: dict[str, Any] | None) -> dict[str, Any]:
    started = time.monotonic()
    deadline = started + PROFILE_BUDGET_SECONDS
    sources = Sources()
    try:
        # The identity lookup is part of the user's wait, so it is inside both
        # the measured elapsed time and the 30-second budget.
        record = await asyncio.wait_for(
            institution_record(institution_key, sources),
            timeout=max(1.0, deadline - time.monotonic()),
        )
        # The builder watches ``deadline`` itself and returns a partial profile;
        # this outer limit is only a backstop against a hung connection.
        result = await asyncio.wait_for(
            build_profile(sources, record, started=started, deadline=deadline),
            timeout=max(1.0, deadline + 3 - time.monotonic()),
        )
        result["refresh_degraded"] = False
        # Do not cache a zero-result profile caused by unavailable providers,
        # so the next visit can retry. A complete, genuinely empty result is
        # still useful and may be cached instead of hammering public sources on
        # every open merely because it carries an informational warning.
        if not result["assets"] and result.get("incomplete_sources"):
            if cached and cached["assets"]:
                cached = dict(cached)
                cached["warnings"] = list(cached.get("warnings") or [])
                cached["from_cache"] = True
                cached["refresh_degraded"] = True
                cached.setdefault("warnings", []).append("Новые источники временно недоступны; показана сохранённая версия")
                return cached
            result["warnings"].append("Профиль не сохранён в кэш: внешние источники временно недоступны")
            result["from_cache"] = False
            return result
        if (cached and cached.get("pipeline_version") == PIPELINE_VERSION and result["profile_status"] == "partial"
                and len(cached.get("assets") or []) >= len(result["assets"])):
            # A refresh that lost a source (rate limit, timeout) must not replace
            # a richer saved profile, whether that profile was complete or also
            # partial for a different optional provider.
            cached = dict(cached)
            cached["warnings"] = list(cached.get("warnings") or [])
            cached["from_cache"] = True
            cached["refresh_degraded"] = True
            cached.setdefault("warnings", []).append(
                "Обновление получилось неполным (" + ", ".join(result["incomplete_sources"]) + "); сохранена предыдущая полная версия")
            return cached
        await shared_profiles.save_profile(result, record)
        result["from_cache"] = False
        result["refresh_degraded"] = False
        return result
    except TimeoutError as exc:
        if cached:
            cached = dict(cached)
            cached["warnings"] = list(cached.get("warnings") or [])
            cached["from_cache"] = True
            cached["refresh_degraded"] = True
            cached.setdefault("warnings", []).append("Обновление превысило лимит времени; показана сохранённая версия")
            return cached
        raise HTTPException(504, "Profile search exceeded its time budget") from exc
    except SourceError as exc:
        if cached:
            cached = dict(cached)
            cached["warnings"] = list(cached.get("warnings") or [])
            cached["from_cache"] = True
            cached["refresh_degraded"] = True
            cached.setdefault("warnings", []).append(f"Источник {exc.provider} недоступен; показана сохранённая версия")
            return cached
        raise HTTPException(502, f"{exc.provider} unavailable: {exc.detail}") from exc
    finally:
        await sources.close()


async def _required_profile(institution_id: str) -> dict[str, Any]:
    """Return a current profile, rebuilding after cache eviction if needed."""
    institution_key = valid_institution_key(institution_id)
    cached = await shared_profiles.get_profile(institution_key, PIPELINE_VERSION)
    ttl = int(os.getenv("CACHE_TTL_SECONDS", "86400"))
    if (
        cached
        and cached.get("pipeline_version") == PIPELINE_VERSION
        and cached.get("cache_age_seconds", ttl) < ttl
    ):
        return cached
    return await profile(institution_key)


@app.get("/api/assets/{asset_id}", dependencies=[Depends(limit_research)])
async def asset(
    asset_id: str,
    institution_id: str | None = None,
    ror_id: str | None = None,
) -> dict[str, Any]:
    # ``ror_id`` is kept for the current web client. New clients send the
    # provider-neutral ``institution_id`` instead.
    requested_id = institution_id or ror_id
    checked_key = valid_institution_key(requested_id) if requested_id else None
    if checked_key:
        profile_data = await _required_profile(checked_key)
        complete = next((item for item in profile_data.get("assets", []) if item.get("id") == asset_id), None)
        if complete:
            return complete
    item = db.get_asset(asset_id, checked_key)
    if not item:
        raise HTTPException(404, "Asset not found")
    return item


@app.get("/api/profiles/{institution_id}/extras", dependencies=[Depends(limit_research)])
async def extras(institution_id: str) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    profile_data = await _required_profile(institution_key)
    institution = profile_data["institution"]
    # P1.6: /extras used to re-hit OpenAlex, Wikidata, Open-Meteo and Nominatim
    # on every profile open. During judging that is a reliable way to earn a 429
    # from a public service that asks us to be polite.
    extras_key = f"extras:v3:{institution_key}"
    remembered = db.get_cached(extras_key)
    if remembered is not None:
        return {**remembered, "from_cache": True}
    sources = Sources()
    result: dict[str, Any] = {"research": None, "students": None, "weather": None, "campus_candidate": None,
                              "videos": [], "official_page_leads": [], "warnings": []}

    async def students() -> None:
        qid = institution.get("wikidata_id")
        if not qid:
            return
        try:
            result["students"] = latest_student_count(await sources.wikidata_student_claims(qid), qid)
        except SourceError as exc:
            result["warnings"].append(f"Wikidata students: {exc.detail}")

    async def research() -> None:
        ror_id = institution.get("ror_id")
        if not ror_id:
            return
        try:
            data = await sources.openalex(ror_id)
            years = sorted((x for x in data.get("counts_by_year", [])
                            if isinstance(x.get("year"), int) and 2016 <= x["year"] <= 2025),
                           key=lambda x: x["year"])
            result["research"] = {
                "label": "Публикации, связанные с университетом", "source": data.get("id"),
                "works_count": data.get("works_count"), "years": years,
                "warning": "Публикации не равны числу студентов или качеству обучения.",
            }
        except SourceError as exc:
            result["warnings"].append(f"OpenAlex: {exc.detail}")

    async def climate() -> None:
        coord = institution.get("city_coordinates")
        if not coord:
            return
        try:
            data = await sources.weather(coord["lat"], coord["lon"])
            result["weather"] = {"city": institution.get("city"), "current": data.get("current"),
                                 "source": "https://open-meteo.com/", "scope": "city"}
        except SourceError as exc:
            result["warnings"].append(f"Open-Meteo: {exc.detail}")

    async def campus_candidate() -> None:
        # One geocoder gives an unverified guess with no way to judge it. We ask
        # every provider we have (Wikidata, Nominatim, optionally Mapbox) and
        # report whether they agree — corroboration of a point on a map, never
        # evidence about where a photograph was taken.
        crosscheck = await campus_geocode_crosscheck(sources, institution)
        result["geocode_crosscheck"] = crosscheck
        result["warnings"].extend(crosscheck.pop("warnings", []))
        if not crosscheck["points"]:
            return
        best = crosscheck["points"][0]
        result["campus_candidate"] = {
            "display_name": best.get("label") or institution["name"],
            "lat": best["lat"], "lon": best["lon"],
            "provider": best["provider"], "source_url": best.get("source_url"),
            "status": "cross_checked" if crosscheck["agreement"] == "confirmed" else "unverified_map_candidate",
            "agreement": crosscheck["agreement"],
            "warning": crosscheck["note"],
        }

    async def videos() -> None:
        ror_id = institution.get("ror_id")
        channel_id = (official_youtube_channel(ror_id) if ror_id else None) or institution.get('youtube_channel')
        if not channel_id:
            return
        try:
            items = await sources.youtube_uploads(channel_id)
            terms = ("campus", "tour", "dorm", "library", "лаборатор", "общежит", "кампус")
            for item in items:
                snippet = item.get("snippet", {})
                title = snippet.get("title", "")
                video_id = snippet.get("resourceId", {}).get("videoId")
                if video_id and any(word in title.casefold() for word in terms):
                    result["videos"].append({"title": title, "video_id": video_id,
                                             "published_at": snippet.get("publishedAt"),
                                             "source_url": f"https://www.youtube.com/watch?v={video_id}"})
        except SourceError as exc:
            result["warnings"].append(f"YouTube: {exc.detail}")

    async def page_leads() -> None:
        domain = institution.get("official_domain")
        if not domain:
            return
        try:
            pages = await sources.brave_pages(domain, institution["name"])
            for page in pages:
                url = page.get("url", "")
                host = urlparse(url).hostname or ""
                if host == domain or host.endswith("." + domain):
                    result["official_page_leads"].append({"title": page.get("title"), "url": url,
                                                           "note": "Страница найдена; права на её фото не установлены"})
        except SourceError as exc:
            result["warnings"].append(f"Brave: {exc.detail}")

    await asyncio.gather(research(), students(), climate(), campus_candidate(), videos(), page_leads())
    result["source_events"] = sources.events
    await sources.close()
    # Weather is the only short-lived field here; an hour keeps it honest while
    # still shielding the slower registries from repeated identical questions.
    db.set_cached(extras_key, result, 3600)
    return {**result, "from_cache": False}


@app.get("/api/profiles/{institution_id}/student-voices", dependencies=[Depends(limit_ai)])
async def voices(
    institution_id: str,
    lang: str = Query(default="ru", min_length=2, max_length=2),
) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    language = lang if lang in {"ru", "kk", "en"} else "ru"
    timeout_copy = {
        "ru": "Исследование обсуждений заняло слишком много времени. Повторите позже.",
        "kk": "Талқылауларды зерттеу тым ұзаққа созылды. Кейінірек қайталап көріңіз.",
        "en": "Discussion research took too long. Please try again later.",
    }
    try:
        async with asyncio.timeout(AI_ROUTE_BUDGET_SECONDS):
            profile_data = await _required_profile(institution_key)
            return await student_voices(profile_data["institution"])
    except TimeoutError:
        return {"available": False, "reason": timeout_copy[language]}


@app.get("/api/profiles/{institution_id}/news", dependencies=[Depends(limit_research)])
async def news(institution_id: str) -> dict[str, Any]:
    institution_key = valid_institution_key(institution_id)
    profile_data = await _required_profile(institution_key)
    from .news import university_news
    return await university_news(profile_data["institution"])


QUESTION_HEADERS = {
    "Cache-Control": "no-store, private",
    "CDN-Cache-Control": "no-store",
    "Pragma": "no-cache",
}
MAX_QUESTION_BODY_BYTES = 4096


@app.middleware("http")
async def private_question_cache_control(request: Request, call_next):
    response = await call_next(request)
    if re.fullmatch(r"/api/profiles/[^/]+/(?:ask|evidence)", request.url.path):
        response.headers.update(QUESTION_HEADERS)
    return response


def _question_error(status: int, detail: str) -> HTTPException:
    return HTTPException(status, detail, headers=QUESTION_HEADERS)


async def _question_from_body(request: Request) -> str:
    """Read bounded private text without putting it in URLs or validation logs."""
    if request.headers.get("sec-fetch-site", "").casefold() == "cross-site":
        raise _question_error(403, "Cross-site question requests are not allowed")
    origin = request.headers.get("origin")
    if origin:
        expected = f"{request.url.scheme}://{request.url.netloc}"
        if origin.rstrip("/") not in {expected, *cors_origins()}:
            raise _question_error(403, "Question origin is not allowed")
    else:
        referer = request.headers.get("referer")
        if referer:
            parsed = urlparse(referer)
            expected = f"{request.url.scheme}://{request.url.netloc}"
            if f"{parsed.scheme}://{parsed.netloc}" not in {expected, *cors_origins()}:
                raise _question_error(403, "Question origin is not allowed")
        else:
            raise _question_error(403, "Question origin is required")
    if "q" in request.query_params or "question" in request.query_params:
        raise _question_error(400, "Send the question only in the JSON body")
    if request.headers.get("content-type", "").split(";", 1)[0].strip().casefold() != "application/json":
        raise _question_error(415, "Expected application/json")
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            declared = int(content_length)
        except ValueError:
            raise _question_error(400, "Invalid content length") from None
        if declared < 0:
            raise _question_error(400, "Invalid content length")
        if declared > MAX_QUESTION_BODY_BYTES:
            raise _question_error(413, "Question request is too large")
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > MAX_QUESTION_BODY_BYTES:
            raise _question_error(413, "Question request is too large")
        body.extend(chunk)
    try:
        payload = json.loads(body)
    except (ValueError, UnicodeDecodeError):
        raise _question_error(400, "Invalid JSON question") from None
    if not isinstance(payload, dict) or set(payload) != {"question"}:
        raise _question_error(400, "Expected a question-only JSON object")
    question = payload.get("question")
    if not isinstance(question, str) or not 3 <= len(question.strip()) <= 300 or len(question) > 300:
        raise _question_error(400, "Question must contain 3 to 300 characters")
    return question.strip()


@app.get("/api/profiles/{institution_id}/ask")
@app.get("/api/profiles/{institution_id}/evidence")
async def private_question_requires_post(institution_id: str) -> JSONResponse:
    # Do not inspect or process legacy GET question text.
    return JSONResponse({"detail": "Use POST with a JSON question body"}, status_code=405,
                        headers={**QUESTION_HEADERS, "Allow": "POST"})


@app.post("/api/profiles/{institution_id}/ask", dependencies=[Depends(limit_ai)])
async def ask(
    institution_id: str,
    request: Request,
    lang: str = Query(default="ru", min_length=2, max_length=2),
) -> JSONResponse:
    """Answer a question only from the evidence this profile collected."""
    question = await _question_from_body(request)
    institution_key = valid_institution_key(institution_id)
    language = lang if lang in {"ru", "kk", "en"} else "ru"
    try:
        async with asyncio.timeout(AI_ROUTE_BUDGET_SECONDS):
            profile_data = await _required_profile(institution_key)
            voices_cached = cached_voices(profile_data["institution"])
            result = await ask_module.answer(profile_data, voices_cached, question, language)
            return JSONResponse(result, headers=QUESTION_HEADERS)
    except TimeoutError:
        return JSONResponse({
            "answer": ask_module.COPY[language]["unavailable"],
            "sources": [],
            "found": False,
            "available": False,
        }, headers=QUESTION_HEADERS)


@app.post("/api/profiles/{institution_id}/evidence")
async def profile_evidence(
    institution_id: str,
    request: Request,
    lang: str = Query(default="ru", min_length=2, max_length=2),
) -> JSONResponse:
    """Return bounded retrieval snippets without requiring another AI provider.

    Chach performs the explanation. Atlas only retrieves source-backed public
    facts and preserves their authority/kind, which keeps this path fast and
    available in a one-deployment setup.
    """
    question = await _question_from_body(request)
    institution_key = valid_institution_key(institution_id)
    language = lang if lang in {"ru", "kk", "en"} else "ru"
    profile_data = await shared_profiles.get_profile(institution_key, PIPELINE_VERSION)
    if not profile_data:
        # Chach has a short grounding budget. A miss must not start an
        # abandoned 21-second research pipeline; the caller already has the
        # institution's registry source and Atlas can enrich it after a
        # user explicitly builds the visual profile.
        return JSONResponse({"found": False, "answer": "", "sources": [], "cache_miss": True}, headers=QUESTION_HEADERS)
    items = ask_module.evidence(
        profile_data,
        cached_voices(profile_data["institution"]),
        language,
    )
    query_terms = {
        token for token in re.findall(r"[\w-]+", question.casefold(), flags=re.UNICODE)
        if len(token) >= 3
    }

    def relevance(item: dict[str, Any]) -> tuple[int, int]:
        haystack = f"{item.get('kind', '')} {item.get('text', '')}".casefold()
        overlap = sum(1 for token in query_terms if token in haystack)
        # A registry identity is always useful context, but matching material
        # appears first when the question names a campus aspect.
        registry = 1 if item.get("evidence_kind") == "institution_registry" else 0
        return overlap, registry

    ranked = sorted(items, key=relevance, reverse=True)
    selected = [item for item in ranked if relevance(item)[0] > 0][:5]
    registry = next((item for item in items if item.get("evidence_kind") == "institution_registry"), None)
    if registry and registry not in selected:
        selected.insert(0, registry)
    selected = selected[:6]
    return JSONResponse({
        "found": bool(selected),
        "answer": "\n".join(str(item.get("text") or "") for item in selected)[:1800],
        "sources": [{
            "id": item.get("id"),
            "kind": item.get("kind"),
            "authority": item.get("authority"),
            "evidence_kind": item.get("evidence_kind"),
            "excerpt": item.get("text"),
            "url": item.get("url"),
        } for item in selected],
    }, headers=QUESTION_HEADERS)


@app.get("/api/compare", dependencies=[Depends(limit_research)])
async def compare(left: str, right: str) -> dict[str, Any]:
    left_id, right_id = valid_institution_key(left), valid_institution_key(right)
    profiles = list(await asyncio.gather(
        _required_profile(left_id),
        _required_profile(right_id),
    ))
    # P1.8: a comparison that hides three of the eight categories, or puts a
    # "0" produced by a dead source next to a genuine "0", is not a comparison.
    comparable = all(p.get("profile_status", "complete") == "complete" for p in profiles)
    return {
        "categories": ["campus", "dormitory", "classroom", "library", "sports",
                       "laboratories", "student_life", "city"],
        "comparable": comparable,
        "profiles": [{
            "institution": p["institution"], "coverage": p["coverage"],
            "category_status": p.get("category_status", {}),
            "unclassified_count": p.get("unclassified_count", 0),
            "profile_status": p.get("profile_status", "complete"),
            "pipeline_version": p.get("pipeline_version"),
            "asset_count": len(p["assets"]), "generated_at": p["generated_at"],
            "cache_age_seconds": p.get("cache_age_seconds"),
            "visual_check": (p.get("vision") or {}).get("available", False),
            "caveat": "Количество фото отражает покрытие источников, а не качество учебного заведения.",
        } for p in profiles],
        "caveat": ("Оба профиля собраны полностью, методика одинаковая." if comparable else
                   "Минимум один профиль неполный: ноль в разделе может означать недоступность "
                   "источника, а не отсутствие материалов. Сравнивайте с осторожностью."),
    }
