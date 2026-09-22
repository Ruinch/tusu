# CampusTrace service for TUSU.AI

This directory contains the full source pipeline imported from the CampusTrace feature: institution disambiguation, licensed Wikimedia collection, evidence levels, duplicate filtering, category coverage, source-grounded questions, student voices, news, map data and comparisons.

The TUSU React interface in `src/components/campus/CampusExplorer.tsx` keeps the parent product's visual language and calls this service through `VITE_CAMPUS_TRACE_API_URL`.

## Local run

```powershell
cd campustrace-service
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --host 127.0.0.1 --port 8765
```

Set a real contact in `CAMPUS_TRACE_USER_AGENT` in `.env` before collecting from public services. API keys are optional; without them the core search, open-license collection, source metadata, coverage and comparison stay available. Do not commit `.env` or the generated SQLite database.
