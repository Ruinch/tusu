"""Embedded TYSU Atlas entrypoint for the main TYSU.AI deployment.

Vercel sends the unmatched ``/api/*`` routes to this FastAPI application;
``/api/chach`` remains the more specific TypeScript function beside it.
"""

from __future__ import annotations

import os
import sys
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
ATLAS_ROOT = PROJECT_ROOT / "tysu-atlas-service"

if str(ATLAS_ROOT) not in sys.path:
    sys.path.insert(0, str(ATLAS_ROOT))

# This entrypoint is exclusively the deployed serverless function, so it must
# not depend on Vercel's optional system-environment-variable exposure flag.
# The filesystem is an instance-local L1; Runtime Cache shares public profiles
# between instances in the same deployment environment.
os.environ["DATABASE_PATH"] = "/tmp/tysu-atlas.sqlite3"
os.environ["TYSU_ATLAS_RUNTIME_CACHE"] = "1"

from app import db  # noqa: E402
from app.main import app  # noqa: E402,F401


# Vercel may import an ASGI entrypoint without running lifespan setup first.
db.initialize()
