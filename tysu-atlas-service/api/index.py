"""ASGI entrypoint for direct Atlas development and smoke tests.

The public deployment uses the repository-level ``api/index.py`` so Atlas and
the TYSU.AI interface are shipped together. Vercel's filesystem is only an L1
cache; shared profile state is mirrored by ``app.db`` into Runtime Cache.
"""

import os


if os.getenv("VERCEL") == "1":
    os.environ.setdefault("DATABASE_PATH", "/tmp/tysu-atlas.sqlite3")
    os.environ.setdefault("TYSU_ATLAS_RUNTIME_CACHE", "1")

from app import db  # noqa: E402
from app.main import app  # noqa: E402,F401


# Some serverless runtimes do not run ASGI lifespan events consistently.
db.initialize()
