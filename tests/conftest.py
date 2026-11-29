"""Test fixtures: every test runs against an isolated temporary SQLite DB."""
from __future__ import annotations

import sys
from pathlib import Path

import pytest

API_DIR = Path(__file__).resolve().parent.parent / "apps" / "api"
sys.path.insert(0, str(API_DIR))

from app.database import get_connection, init_schema  # noqa: E402
from app.seed import seed_if_empty  # noqa: E402


@pytest.fixture()
def client(tmp_path):
    """FastAPI TestClient backed by a fresh, seeded temp database."""
    from fastapi.testclient import TestClient

    import app.main as app_module

    db_path = tmp_path / "test.db"

    conn = get_connection(db_path)
    init_schema(conn)
    seed_if_empty(conn)

    app_module.get_connection = lambda: get_connection(db_path)
    TestClient(app_module.app, raise_server_exceptions=True)
    from fastapi.testclient import TestClient as TC
    c = TC(app_module.app)
    yield c
    c.close()


def stock_of(client, sku: str) -> int:
    products = client.get("/api/products").json()["items"]
    return next(p["stock"] for p in products if p["sku"] == sku)


def product_id_of(client, sku: str) -> int:
    products = client.get("/api/products").json()["items"]
    return next(p["id"] for p in products if p["sku"] == sku)
