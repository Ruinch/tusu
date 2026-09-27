"""Search ranked by local aliases, with ROR as a live fallback."""
from __future__ import annotations

import asyncio
import re
import time
import unicodedata
from collections import OrderedDict
from collections.abc import Awaitable, Callable
from difflib import SequenceMatcher
from typing import Any
from .integrations import Sources, SourceError
from .pipeline import institution_summary

SEEDS = [
    {"ror_id":"052bx8q98","name":"Nazarbayev University","aliases":["Nazarbayev University","Назарбаев Университет","Назарбаев Университеті","NU","НУ","Назарбаев","naz university"],"city":"Astana","country":"Kazakhstan","official_website":"https://nu.edu.kz/"},
    {"ror_id":"05jnvbc31","name":"Astana IT University","aliases":["Astana IT University","AITU","АИТУ","Астана АйТи Университет","Астана ИТ Университет","астана ит"],"city":"Astana","country":"Kazakhstan","official_website":"https://astanait.edu.kz/"},
    {"ror_id":"03q0vrn42","name":"Al-Farabi Kazakh National University","aliases":["Al-Farabi Kazakh National University","Al-Farabi KazNU","KazNU","КазНУ","ҚазҰУ","Казахский национальный университет имени аль-Фараби","Әл-Фараби атындағы Қазақ ұлттық университеті"],"city":"Almaty","country":"Kazakhstan","official_website":"https://farabi.university/"},
    {"ror_id":"01rn0fp76","name":"Kazakh-British Technical University","aliases":["Kazakh-British Technical University","KBTU","КБТУ","ҚБТУ","Казахстанско-Британский технический университет","Қазақстан-Британ техникалық университеті"],"city":"Almaty","country":"Kazakhstan","official_website":"https://kbtu.edu.kz/"},
    {"ror_id":"020cpsb96","name":"Satbayev University","aliases":["Satbayev University","Satpaev University","Сатпаев Университет","Сәтбаев университеті","КазНИТУ","ҚазҰТЗУ"],"city":"Almaty","country":"Kazakhstan","official_website":"https://satbayev.university/"},
    {"ror_id":"0242cby63","name":"L. N. Gumilyov Eurasian National University","aliases":["L. N. Gumilyov Eurasian National University","Gumilyov ENU","ENU","ЕНУ","ЕҰУ","Евразийский национальный университет имени Л. Н. Гумилева","Л.Н. Гумилев атындағы Еуразия ұлттық университеті"],"city":"Astana","country":"Kazakhstan","official_website":"https://enu.kz/"},
    {"ror_id":"024cz2s53","name":"Karaganda Medical University","aliases":["Karaganda Medical University","QMU","Карагандинский медицинский университет","Қарағанды медицина университеті","КМУ","ҚМУ"],"city":"Karaganda","country":"Kazakhstan","official_website":"https://qmu.edu.kz/"},
    {"ror_id":"05pc6w891","name":"Kazakh National Medical University","aliases":["Kazakh National Medical University","KazNMU","КазНМУ","ҚазҰМУ","Казахский национальный медицинский университет имени С. Д. Асфендиярова","С.Ж. Асфендияров атындағы Қазақ ұлттық медицина университеті"],"city":"Almaty","country":"Kazakhstan","official_website":"https://kaznmu.edu.kz/"},
    {"ror_id":"042nb2s44","name":"Massachusetts Institute of Technology","aliases":["Massachusetts Institute of Technology","MIT","Массачусетский технологический институт","МТИ"],"city":"Cambridge","country":"United States","official_website":"https://www.mit.edu/"},
    {"ror_id":"00b30xv10","name":"University of Pennsylvania","aliases":["University of Pennsylvania","UPenn","Penn","Пенсильванский университет","Пеннсильванский университет"],"city":"Philadelphia","country":"United States","official_website":"https://www.upenn.edu/"},
]
_CACHE_TTL_SECONDS = 600
_MAX_CACHE_ENTRIES = 256
_MAX_LOCK_ENTRIES = 512
_CachePayload = tuple[list[dict[str, Any]], int, list[str]]
_cache: OrderedDict[str, tuple[float, _CachePayload]] = OrderedDict()
_locks: OrderedDict[str, asyncio.Lock] = OrderedDict()
# Organisations that share a university's name but are not where students live
# and study. They stay in the list (the user may want them) but sink to the end.
NOT_A_CAMPUS = ("press", "hospital", "foundation", "health", "clinic", "medical center", "medical centre",
                "museum", "library system", "alumni", "bank", "city of", "school district", "издательств", "больниц")
_CYRILLIC = re.compile(r"[а-яёәғқңөұүһі]", re.I)
_TRANSLIT = str.maketrans({"а":"a","ә":"a","б":"b","в":"v","г":"g","ғ":"g","д":"d","е":"e","ё":"e","ж":"zh","з":"z","и":"i","і":"i","й":"i","к":"k","қ":"q","л":"l","м":"m","н":"n","ң":"n","о":"o","ө":"o","п":"p","р":"r","с":"s","т":"t","у":"u","ұ":"u","ү":"u","ф":"f","х":"h","һ":"h","ц":"ts","ч":"ch","ш":"sh","щ":"shch","ъ":"","ы":"y","ь":"","э":"e","ю":"yu","я":"ya"})
_NOISE_WORDS = {
    "university", "college", "institute", "academy", "school", "of", "the",
    "университет", "университети", "институт", "академия", "колледж", "имени",
    "atyndagy", "universiteti", "instituty", "akademiyasy",
}


def _prune_state(now: float) -> None:
    """Keep unique public search terms from growing process memory forever."""
    for key, (created_at, _) in list(_cache.items()):
        if now - created_at >= _CACHE_TTL_SECONDS:
            _cache.pop(key, None)
    while len(_cache) > _MAX_CACHE_ENTRIES:
        _cache.popitem(last=False)

    if len(_locks) <= _MAX_LOCK_ENTRIES:
        return
    for key, lock in list(_locks.items()):
        if len(_locks) <= _MAX_LOCK_ENTRIES:
            break
        if not lock.locked():
            _locks.pop(key, None)


def _lock_for(key: str) -> asyncio.Lock:
    lock = _locks.get(key)
    if lock is None:
        lock = asyncio.Lock()
        _locks[key] = lock
    else:
        _locks.move_to_end(key)
    return lock

def normalized(value: str) -> str:
    value = unicodedata.normalize('NFKD', value.casefold().strip())
    value = ''.join(c for c in value if not unicodedata.combining(c))
    value = ' '.join(''.join(c if c.isalnum() else ' ' for c in value).split())
    return value.translate(_TRANSLIT)

def _tokens(value: str) -> list[str]:
    return [token for token in normalized(value).split() if token not in _NOISE_WORDS]

def _initials(value: str) -> str:
    return ''.join(token[0] for token in _tokens(value) if token)

def match_details(query: str, item: dict[str, Any]) -> tuple[float, str | None]:
    q = normalized(query)
    aliases = list(dict.fromkeys([item.get('name', ''), *(item.get('aliases') or [])]))
    query_tokens = set(_tokens(query))
    best = 0.0
    matched_alias: str | None = None
    for alias in aliases:
        raw = str(alias)
        name = normalized(raw)
        if not name:
            continue
        candidate = 0.0
        if q == name:
            candidate = 100
        elif name.startswith(q):
            candidate = 75 + min(len(q) / max(len(name), 1), 1) * 12
        elif q in name:
            candidate = 58 + min(len(q) / max(len(name), 1), 1) * 10
        else:
            name_tokens = set(_tokens(raw))
            overlap = len(query_tokens & name_tokens)
            if query_tokens and query_tokens <= name_tokens:
                candidate = 82 + 10 * overlap / max(len(name_tokens), 1)
            elif overlap:
                candidate = max(candidate, 45 + 28 * overlap / max(len(query_tokens | name_tokens), 1))
            if ' ' not in q and 2 <= len(q) <= 8 and q == _initials(raw):
                candidate = max(candidate, 96)
            ratio = SequenceMatcher(None, q, name).ratio()
            if ratio >= .72:
                candidate = max(candidate, ratio * 66)
        if candidate > best:
            best, matched_alias = candidate, raw

    # A user often adds a city to disambiguate a short acronym ("MIT Cambridge").
    combined = ' '.join([*map(str, aliases), str(item.get('city') or ''), str(item.get('country') or '')])
    combined_tokens = set(_tokens(combined))
    if query_tokens and query_tokens <= combined_tokens:
        candidate = 88 + 8 * len(query_tokens) / max(len(combined_tokens), 1)
        if candidate > best:
            best, matched_alias = candidate, str(item.get('name') or '')
    return best, matched_alias

def score(query: str, item: dict[str, Any]) -> float:
    return match_details(query, item)[0]


def _seed_summary(item: dict[str, Any]) -> dict[str, Any]:
    country_code = {
        "Kazakhstan": "KZ",
        "United States": "US",
    }.get(str(item.get("country") or ""))
    ror_id = str(item["ror_id"])
    return {
        **item,
        "institution_id": f"ror:{ror_id}",
        "institution_type": "university",
        "country_code": country_code,
        "registry_source": "ror",
        "registry_id": ror_id,
        "registry_url": f"https://ror.org/{ror_id}",
    }


def _in_country(item: dict[str, Any], country_code: str | None) -> bool:
    if not country_code:
        return True
    return str(item.get("country_code") or "").upper() == country_code

async def suggest(
    query: str,
    page: int = 1,
    before_live_search: Callable[[], Awaitable[None]] | None = None,
    country_code: str | None = None,
) -> dict[str, Any]:
    q = normalized(query)
    country_code = country_code.strip().upper() if country_code else None
    if country_code and not re.fullmatch(r"[A-Z]{2}", country_code):
        raise ValueError("country_code must be an ISO 3166-1 alpha-2 code")
    if len(q) < 2: return {"query":query,"results":[],"ambiguous":False,"source":"local"}
    now = time.monotonic()
    _prune_state(now)
    local = [_seed_summary(dict(item)) for item in SEEDS]
    local = [item for item in local if _in_country(item, country_code)]
    exact = [item for item in local if score(query, item) == 100
             and q in {normalized(alias) for alias in item["aliases"]}]
    # Long exact names are unambiguous and can return instantly. Short
    # acronyms still go through ROR/Wikidata because NU, MIT and KBTU may name
    # more than one organisation.
    if exact and page == 1 and len(q) > 4:
        return {"query":query,"kind":"university","country":country_code,
                "results":[{**item,"match":"точное совпадение","match_kind":"exact","matched_alias":query} for item in exact],
                "ambiguous":len(exact)>1,"source":"локальные синонимы ROR","has_more":False}
    # ROR is not used for every keystroke: shared 10-minute query cache.
    live: list[dict[str, Any]] = []
    wikidata_order: list[str] = []
    cache_key = f"{country_code or '*'}:{q}:{page}"
    stale = _cache.get(cache_key)
    total = 0
    warning = None
    if stale and now - stale[0] < _CACHE_TTL_SECONDS:
        _cache.move_to_end(cache_key)
        live, total, wikidata_order = stale[1]
    elif len(q) >= 3:
        async with _lock_for(cache_key):
            stale = _cache.get(cache_key)
            if stale and time.monotonic() - stale[0] < _CACHE_TTL_SECONDS:
                _cache.move_to_end(cache_key)
                live, total, wikidata_order = stale[1]
            else:
                if before_live_search is not None:
                    await before_live_search()
                source = Sources()
                try:
                    # ROR is the registry of record; Wikidata search is run in
                    # parallel only to *rank*: it knows that "MIT" usually means
                    # the one in Cambridge and that "МГУ" is Lomonosov MSU.
                    wiki_task = asyncio.ensure_future(source.wikidata_ror_candidates(query)) if page == 1 else None
                    try:
                        data = await source.ror_search_page(query, page, country_code=country_code)
                        live = [institution_summary(x) for x in data.get('items', [])]
                        live = [item for item in live if _in_country(item, country_code)]
                        total = data.get('number_of_results', len(live))
                    except SourceError as exc:
                        warning = f"ROR временно недоступен ({exc.detail}). Повторите поиск."
                    # Parenthetical catalogue labels ("Name (ABC)") and a
                    # name plus city are not always one exact ROR phrase. If
                    # the strict lookup found nothing, retry once as a normal
                    # keyword query, which ROR recommends for typeahead forms.
                    if page == 1 and not live:
                        loose_query = re.sub(r"\s*\([^)]{1,32}\)\s*", " ", query).strip() or query.strip()
                        try:
                            data = await source.ror_search_page(
                                loose_query, 1, exact_phrase=False, country_code=country_code,
                            )
                            live = [institution_summary(x) for x in data.get('items', [])]
                            live = [item for item in live if _in_country(item, country_code)]
                            total = data.get('number_of_results', len(live))
                            if live:
                                warning = None
                        except SourceError:
                            pass
                    if wiki_task is not None:
                        try:
                            wikidata_order = (await asyncio.wait_for(wiki_task, timeout=4))[:3]
                        except (SourceError, TimeoutError):
                            wiki_task.cancel(); wikidata_order = []
                    # Cyrillic spelling of a Latin-registered name ("Сатпаев"):
                    # retry the registry with a transliteration, and ask Wikidata
                    # for the university rather than the person it is named after.
                    if page == 1 and not live and _CYRILLIC.search(query):
                        try:
                            data = await source.ror_search_page(
                                normalized(query), 1, country_code=country_code,
                            )
                            live = [institution_summary(x) for x in data.get('items', [])]
                            live = [item for item in live if _in_country(item, country_code)]
                            total = data.get('number_of_results', len(live))
                            if live: warning = None
                        except SourceError:
                            pass
                        if not wikidata_order:
                            try:
                                wikidata_order = (await asyncio.wait_for(source.wikidata_ror_candidates(f"{query} университет"), timeout=4))[:3]
                            except (SourceError, TimeoutError):
                                pass
                    if page == 1 and not live and not wikidata_order:
                        try:
                            wikidata_order = (await asyncio.wait_for(source.wikidata_fulltext_ror(query), timeout=4))[:3]
                        except (SourceError, TimeoutError, AttributeError):
                            pass
                    known = {x['ror_id'] for x in live}
                    missing = [rid for rid in wikidata_order if rid not in known]
                    if missing:
                        fetched = await asyncio.gather(*(source.ror_get(rid) for rid in missing), return_exceptions=True)
                        # Wikidata may point at a city, a press or a hospital with
                        # a ROR ID; only education organisations are injected.
                        added = [institution_summary(r) for r in fetched if isinstance(r, dict) and r.get('id')
                                 and 'education' in (r.get('types') or [])]
                        added = [item for item in added if _in_country(item, country_code)]
                        wikidata_order = [rid for rid in wikidata_order if rid in known or rid in {x['ror_id'] for x in added}]
                        live = added + live
                        if warning and live: warning = None
                finally: await source.close()
                if not warning:
                    _cache[cache_key] = (time.monotonic(), (live, total, wikidata_order))
                    _cache.move_to_end(cache_key)
                    _prune_state(time.monotonic())
    merged = {x['ror_id']: x for x in live}
    for source_item in local if page == 1 else []:
        item = dict(source_item)
        if score(query, item) < 60: continue
        old = merged.get(item['ror_id'], {})
        item['aliases'] = list(dict.fromkeys(item['aliases'] + old.get('aliases', [])))
        item['_curated_exact'] = any(
            alias_q == q or (alias_q in q.split() if len(alias_q) <= 4 else alias_q in q)
            for alias_q in (normalized(alias) for alias in item['aliases'])
            if alias_q
        )
        merged[item['ror_id']] = {**old, **item}
    ranked = [(*match_details(query, item), item) for item in merged.values()]
    # Keep ROR matches, including translated names and abbreviations. A local
    # substring threshold used to discard valid results returned by the registry.
    def rank(pair):
        relevance, _, item = pair
        primary = normalized(item['name'])
        priority = relevance + (25 if q in primary else 0)
        if item.get('_curated_exact'):
            priority += 500
        if item['ror_id'] in wikidata_order:
            priority += 1000 - 100 * wikidata_order.index(item["ror_id"])
        if 'university' in primary or 'университет' in item['name'].lower(): priority += 6
        if any(word in primary for word in ('center ', 'centre ', 'hospital ', 'institute of')): priority -= 12
        if any(word in item['name'].lower() for word in NOT_A_CAMPUS) and not any(word in q for word in NOT_A_CAMPUS):
            priority -= 60
        return (-priority, len(primary), primary)
    ranked.sort(key=rank)
    results = []
    for relevance, matched_alias, item in ranked:
        match_kind = "exact" if relevance >= 100 else "similar" if relevance < 70 else "name"
        if item['ror_id'] in wikidata_order[:1]:
            match_kind = "best_wikidata"
        match = {
            "exact": "точное совпадение",
            "similar": "похожее название",
            "name": "совпадение названия",
            "best_wikidata": "лучшее совпадение (Wikidata)",
        }[match_kind]
        public_item = {key: value for key, value in item.items() if not key.startswith('_')}
        results.append({**public_item, "match": match, "match_kind": match_kind,
                        "matched_alias": matched_alias if matched_alias and normalized(matched_alias) != normalized(item['name']) else None})
    return {"query":query,"kind":"university","country":country_code,
            "results":results,"ambiguous":len(results)>1,
            "source":"ROR + Wikidata (ранжирование) + локальные синонимы",
            "page":page, "total":max(total, len(results)),
            "has_more":page * 20 < min(total, 10000), "warning":warning}
