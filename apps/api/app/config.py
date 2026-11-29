"""Application configuration."""
from __future__ import annotations

import os
from pathlib import Path

API_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path(os.environ.get("DATA_DIR", API_DIR / "data"))
DATABASE_PATH = Path(os.environ.get("DATABASE_PATH", DATA_DIR / "commerce.db"))

DEFAULT_SEED = os.environ.get("SEED_ON_INIT", "1") == "1"
