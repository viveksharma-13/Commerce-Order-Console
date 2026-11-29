"""FastAPI application entrypoint."""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from . import services
from .config import DATABASE_PATH
from .database import close_thread_connection, get_connection, init_schema
from .errors import ApiError
from .seed import seed_if_empty


@asynccontextmanager
async def lifespan(app: FastAPI):
    conn = get_connection()
    init_schema(conn)
    seed_if_empty(conn)
    yield
    close_thread_connection()


app = FastAPI(
    title="Commerce Order Console API",
    version="1.0.0",
    description="Operations console API for products, inventory and order fulfillment.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ApiError)
async def api_error_handler(request: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message, "details": exc.details}},
    )


@app.get("/api/health", tags=["system"])
def health() -> dict:
    return {"status": "ok", "service": "commerce-order-console-api"}


@app.get("/api/stats", tags=["system"])
def stats() -> dict:
    return services.get_stats(get_connection())


@app.get("/api/products", tags=["products"])
def list_products(search: str | None = None, category: str | None = None) -> dict:
    items = services.list_products(get_connection(), search=search, category=category)
    return {"items": items, "count": len(items)}


@app.get("/api/products/{product_id}", tags=["products"])
def get_product(product_id: int) -> dict:
    return services.get_product(get_connection(), product_id)


@app.get("/api/orders", tags=["orders"])
def list_orders(status: str | None = None, search: str | None = None) -> dict:
    items = services.list_orders(get_connection(), status=status, search=search)
    return {"items": items, "count": len(items)}


@app.get("/api/orders/{order_id}", tags=["orders"])
def get_order(order_id: int) -> dict:
    return services.get_order(get_connection(), order_id)


@app.post("/api/orders", status_code=201, tags=["orders"])
def create_order(payload: dict) -> dict:
    return services.create_order(get_connection(), payload)


@app.patch("/api/orders/{order_id}/status", tags=["orders"])
def update_order_status(order_id: int, payload: dict) -> dict:
    status = payload.get("status")
    return services.update_order_status(get_connection(), order_id, status)


@app.post("/api/orders/{order_id}/cancel", tags=["orders"])
def cancel_order(order_id: int) -> dict:
    return services.cancel_order(get_connection(), order_id)


@app.get("/api/search/order/{reference}", tags=["orders"])
def find_order_by_reference(reference: str) -> dict:
    conn = get_connection()
    orders = services.list_orders(conn, search=reference)
    exact = [o for o in orders if o["reference"].lower() == reference.lower()]
    if not exact:
        from .errors import NotFoundError
        raise NotFoundError(f"No order found with reference '{reference}'",
                            details={"reference": reference})
    return exact[0]
