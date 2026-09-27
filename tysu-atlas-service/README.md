# TYSU Atlas module

TYSU Atlas is the first-party research and evidence module of TYSU.AI. It searches universities through ROR/Wikidata and Kazakhstan colleges through the official Talap TVET map, including college specialty-code filtering. It also provides institution disambiguation, licensed Wikimedia collection, multilingual Wikipedia discovery, federated Openverse search and optional direct Flickr/Europeana adapters, evidence levels, duplicate filtering, category coverage, source-grounded questions, student voices, news, map data and comparisons.

The TYSU.AI React interface calls Atlas through relative `/api/...` routes. The repository-level `api/index.py` embeds the FastAPI application in the same Vercel project and domain as the Vite frontend; there is no second Atlas deployment or public service URL to configure.

## Local run

```powershell
cd tysu-atlas-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8765
```

Set a real contact in `TYSU_ATLAS_USER_AGENT` in `.env` before collecting from public services. API keys are optional; without them the core Wikimedia/Wikipedia search, anonymous Openverse search, open-license collection, source metadata, coverage and comparison stay available. A server-side Openverse client raises its shared quota; `FLICKR_API_KEY` and `EUROPEANA_API_KEY` enable their direct indexes. Do not commit `.env` or the generated SQLite database.

Every media adapter is independent: a failed query keeps successful sibling results, and a failed provider never removes already verified assets from another provider. Atlas publishes a photo only when the record carries an allowed reusable licence and a source landing page. A public university page without an explicit licence is linked as a source but is not republished as open media.

## One production deployment

Deploy the repository root once. Vercel keeps the site on the Vite preset, serves `/api/chach` with the TypeScript function and sends the remaining Atlas `/api/*` routes to the embedded FastAPI function. `DATABASE_PATH`, `VITE_TYSU_ATLAS_API_URL` and `TYSU_ATLAS_API_URL` are not production settings.

Inside the Python function, `/tmp/tysu-atlas.sqlite3` is an instance-local L1 cache. Public university profiles are mirrored to Vercel Runtime Cache with a pipeline-versioned namespace and a 24-hour default TTL, so related profile, question, asset and comparison requests work across instances. Runtime Cache is still a cache: after eviction Atlas rebuilds a profile from its public sources instead of treating missing state as an error.

## Browser access and request limits

`TYSU_ATLAS_CORS_ORIGINS` is an exact, comma-separated allowlist for direct local cross-origin use. Production requests are same-origin. Wildcards are ignored.

AI-backed questions and student-voice collection share the stricter `TYSU_ATLAS_AI_RATE_*` allowance. Profile building, preview, extras, news and isochrones share the more generous `TYSU_ATLAS_RESEARCH_RATE_*` allowance. Institution search and ordinary read-only discovery remain unrestricted. The limiter is per client and per process, keeps at most `TYSU_ATLAS_RATE_LIMIT_MAX_CLIENTS` buckets in memory, and returns HTTP 429 with `Retry-After` when full. For a multi-instance deployment, keep this local guard and add a shared edge/gateway limit as the authoritative global limit.

Proxy headers are trusted only when the direct peer matches `TYSU_ATLAS_TRUSTED_PROXIES` (IP addresses or CIDRs). Set it to the documented address ranges of the production reverse proxy; do not add broad public networks. With no matching trusted proxy, a user-supplied `X-Forwarded-For` is ignored. Likewise, do not launch Uvicorn with an unrestricted `--forwarded-allow-ips=*`, because that would rewrite the peer address before the application can validate it.

The source-grounded question endpoint accepts `lang=ru`, `lang=kk` or `lang=en`. Answers, empty-state messages and citation-kind labels follow that language; source URLs remain the original evidence links.
