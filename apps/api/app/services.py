"""Business logic layer.

All critical inventory operations run inside explicit transactions and are
authoritative — the API layer only translates domain errors to HTTP.
"""
from __future__ import annotations

import re
import secrets
import sqlite3
from datetime import datetime, timezone

from .errors import ConflictError, NotFoundError, UnprocessableError

ALLOWED_TRANSITIONS = {
    "placed": {"packed", "cancelled"},
    "packed": {"shipped", "cancelled"},
    "shipped": set(),
    "cancelled": set(),
}


def utcnow() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


def generate_reference() -> str:
    return f"ORD-{secrets.token_hex(3).upper()}"


# --------------------------------------------------------------------------
# Products
# --------------------------------------------------------------------------

def list_products(conn: sqlite3.Connection, *, search: str | None = None,
                  category: str | None = None) -> list[dict]:
    sql = "SELECT * FROM products WHERE is_active = 1"
    params: list = []
    if search:
        sql += " AND (name LIKE ? OR sku LIKE ?)"
        params += [f"%{search}%", f"%{search}%"]
    if category:
        sql += " AND category = ?"
        params.append(category)
    sql += " ORDER BY name"
    return [dict(r) for r in conn.execute(sql, params).fetchall()]


def get_product(conn: sqlite3.Connection, product_id: int) -> dict:
    row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
    if row is None:
        raise NotFoundError(f"Product {product_id} not found", details={"product_id": product_id})
    return dict(row)


# --------------------------------------------------------------------------
# Orders — queries
# --------------------------------------------------------------------------

def list_orders(conn: sqlite3.Connection, *, status: str | None = None,
                search: str | None = None) -> list[dict]:
    sql = "SELECT * FROM orders"
    clauses: list[str] = []
    params: list = []
    if status:
        clauses.append("status = ?")
        params.append(status)
    if search:
        clauses.append("reference LIKE ?")
        params.append(f"%{search}%")
    if clauses:
        sql += " WHERE " + " AND ".join(clauses)
    sql += " ORDER BY created_at DESC, id DESC"
    orders = [dict(r) for r in conn.execute(sql, params).fetchall()]
    items_by_order = _items_by_order(conn, [o["id"] for o in orders])
    for o in orders:
        o["items"] = items_by_order.get(o["id"], [])
    return orders


def get_order(conn: sqlite3.Connection, order_id: int) -> dict:
    row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
    if row is None:
        raise NotFoundError(f"Order {order_id} not found", details={"order_id": order_id})
    order = dict(row)
    order["items"] = [
        dict(r) for r in
        conn.execute("SELECT * FROM order_items WHERE order_id = ? ORDER BY id", (order_id,)).fetchall()
    ]
    return order


def _items_by_order(conn: sqlite3.Connection, order_ids: list[int]) -> dict[int, list[dict]]:
    if not order_ids:
        return {}
    placeholders = ",".join("?" for _ in order_ids)
    rows = conn.execute(
        f"SELECT * FROM order_items WHERE order_id IN ({placeholders}) ORDER BY id",
        order_ids,
    ).fetchall()
    result: dict[int, list[dict]] = {}
    for r in rows:
        result.setdefault(r["order_id"], []).append(dict(r))
    return result


# --------------------------------------------------------------------------
# Order creation — atomic
# --------------------------------------------------------------------------

def create_order(conn: sqlite3.Connection, payload: dict) -> dict:
    """Create an order atomically: validate every item, deduct stock for all
    items only if every item passes, otherwise reject with no changes."""
    items = payload.get("items") or []
    if not items:
        raise UnprocessableError("Order must contain at least one item",
                                 details={"items": "at_least_one_required"})

    # Merge duplicate product lines and reject bad quantities before touching stock.
    quantities: dict[int, int] = {}
    for item in items:
        pid = item.get("product_id")
        qty = item.get("quantity")
        if not isinstance(pid, int):
            raise UnprocessableError("Each item requires a valid product_id",
                                     details={"product_id": pid})
        if not isinstance(qty, int) or qty < 1:
            raise UnprocessableError(
                f"Quantity for product {pid} must be a positive integer",
                details={"product_id": pid, "quantity": qty})
        quantities[pid] = quantities.get(pid, 0) + qty

    customer_name = (payload.get("customer_name") or "").strip()
    customer_email = (payload.get("customer_email") or "").strip()
    if not customer_name:
        raise UnprocessableError("customer_name is required",
                                 details={"customer_name": "required"})
    if not _is_valid_email(customer_email):
        raise UnprocessableError("A valid customer_email is required",
                                 details={"customer_email": customer_email})

    conn.execute("BEGIN IMMEDIATE")
    try:
        total = 0
        resolved: list[dict] = []
        for pid, qty in quantities.items():
            row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
            if row is None or not row["is_active"]:
                raise NotFoundError(f"Product {pid} not found",
                                    details={"product_id": pid})
            if row["stock"] < qty:
                raise UnprocessableError(
                    f"Insufficient stock for '{row['name']}' (SKU {row['sku']}): "
                    f"requested {qty}, available {row['stock']}",
                    details={"product_id": pid, "sku": row["sku"],
                             "requested": qty, "available": row["stock"]})
            line_total = row["price_cents"] * qty
            total += line_total
            resolved.append({"product": dict(row), "quantity": qty, "line_total": line_total})

        reference = generate_reference()
        while conn.execute("SELECT 1 FROM orders WHERE reference = ?", (reference,)).fetchone():
            reference = generate_reference()

        cur = conn.execute(
            """INSERT INTO orders
               (reference, customer_name, customer_email, status, total_cents, notes, created_at, updated_at)
               VALUES (?, ?, ?, 'placed', ?, ?, ?, ?)""",
            (reference, customer_name, customer_email, total,
             (payload.get("notes") or "").strip(), utcnow(), utcnow()),
        )
        order_id = cur.lastrowid

        for r in resolved:
            p = r["product"]
            updated = conn.execute(
                "UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND stock >= ?",
                (r["quantity"], utcnow(), p["id"], r["quantity"]),
            )
            if updated.rowcount != 1:
                raise ConflictError(f"Stock changed concurrently for product {p['id']}")
            conn.execute(
                """INSERT INTO order_items
                   (order_id, product_id, product_sku, product_name, unit_price_cents, quantity, line_total_cents)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (order_id, p["id"], p["sku"], p["name"], p["price_cents"],
                 r["quantity"], r["line_total"]),
            )

        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise

    return get_order(conn, order_id)


def _is_valid_email(email: str) -> bool:
    return bool(re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email))


# --------------------------------------------------------------------------
# Fulfillment transitions — enforced on the backend
# --------------------------------------------------------------------------

def update_order_status(conn: sqlite3.Connection, order_id: int, new_status: str) -> dict:
    conn.execute("BEGIN IMMEDIATE")
    try:
        row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        if row is None:
            raise NotFoundError(f"Order {order_id} not found", details={"order_id": order_id})
        current = row["status"]
        if new_status == current:
            raise ConflictError(f"Order is already '{current}'",
                                details={"order_id": order_id, "current_status": current})
        if new_status not in ALLOWED_TRANSITIONS.get(current, set()):
            raise UnprocessableError(
                f"Invalid transition: '{current}' → '{new_status}'. "
                f"Allowed flow: placed → packed → shipped.",
                details={"order_id": order_id, "current_status": current,
                         "requested_status": new_status,
                         "allowed_from_current": sorted(ALLOWED_TRANSITIONS[current])})
        conn.execute("UPDATE orders SET status = ?, updated_at = ? WHERE id = ?",
                     (new_status, utcnow(), order_id))
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return get_order(conn, order_id)


# --------------------------------------------------------------------------
# Cancellation — transactional and idempotent-safe
# --------------------------------------------------------------------------

def cancel_order(conn: sqlite3.Connection, order_id: int) -> dict:
    """Cancel an order and restore inventory exactly once.

    The status guard (`WHERE status != 'cancelled'`) makes the restore
    single-shot: a repeated call hits a cancelled order and is rejected
    with 409 before any stock movement.
    """
    conn.execute("BEGIN IMMEDIATE")
    try:
        row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        if row is None:
            raise NotFoundError(f"Order {order_id} not found", details={"order_id": order_id})
        status = row["status"]
        if status == "cancelled":
            raise ConflictError("Order has already been cancelled",
                                details={"order_id": order_id, "status": status})
        if status == "shipped":
            raise UnprocessableError("Shipped orders cannot be cancelled",
                                     details={"order_id": order_id, "status": status})

        items = conn.execute(
            "SELECT product_id, quantity FROM order_items WHERE order_id = ?",
            (order_id,),
        ).fetchall()
        for item in items:
            conn.execute(
                "UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?",
                (item["quantity"], utcnow(), item["product_id"]),
            )
        conn.execute(
            "UPDATE orders SET status = 'cancelled', updated_at = ? "
            "WHERE id = ? AND status != 'cancelled'",
            (utcnow(), order_id),
        )
        conn.execute("COMMIT")
    except BaseException:
        conn.execute("ROLLBACK")
        raise
    return get_order(conn, order_id)


# --------------------------------------------------------------------------
# Dashboard stats
# --------------------------------------------------------------------------

def get_stats(conn: sqlite3.Connection) -> dict:
    orders = conn.execute(
        "SELECT status, COUNT(*) AS n, COALESCE(SUM(total_cents),0) AS cents "
        "FROM orders GROUP BY status"
    ).fetchall()
    low_stock = conn.execute(
        "SELECT COUNT(*) FROM products WHERE is_active = 1 AND stock > 0 AND stock <= 10"
    ).fetchone()[0]
    out_of_stock = conn.execute(
        "SELECT COUNT(*) FROM products WHERE is_active = 1 AND stock = 0"
    ).fetchone()[0]
    by_status = {r["status"]: {"count": r["n"], "total_cents": r["cents"]} for r in orders}
    return {
        "orders": by_status,
        "revenue_cents": sum(v["total_cents"] for k, v in by_status.items() if k != "cancelled"),
        "low_stock_count": low_stock,
        "out_of_stock_count": out_of_stock,
    }
