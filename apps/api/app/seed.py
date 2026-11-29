"""Synthetic seed data. Money is stored as integer cents."""
from __future__ import annotations

import sqlite3

SEED_PRODUCTS = [
    {
        "sku": "APL-IP15-BLK",
        "name": "Aurora Phone 15 Pro",
        "category": "Electronics",
        "description": "Flagship smartphone, 6.7\" OLED, 256GB, titanium frame.",
        "price_cents": 109900,
        "stock": 24,
    },
    {
        "sku": "AUD-HPX-WHT",
        "name": "HaloMax Wireless Headphones",
        "category": "Electronics",
        "description": "Over-ear noise-cancelling headphones, 40h battery.",
        "price_cents": 24900,
        "stock": 58,
    },
    {
        "sku": "HOM-KTL-SS",
        "name": "BrewMaster Kettle 1.7L",
        "category": "Home & Kitchen",
        "description": "Stainless steel electric kettle with temperature control.",
        "price_cents": 4499,
        "stock": 112,
    },
    {
        "sku": "SPT-YGM-MD",
        "name": "FlexCore Yoga Mat 6mm",
        "category": "Sports",
        "description": "Non-slip TPE yoga mat, medium, includes carry strap.",
        "price_cents": 2999,
        "stock": 76,
    },
    {
        "sku": "STA-DSK-LMP",
        "name": "LumenDesk LED Task Lamp",
        "category": "Office",
        "description": "Adjustable LED desk lamp with USB-C charging port.",
        "price_cents": 5900,
        "stock": 0,
    },
    {
        "sku": "BTY-PWR-20K",
        "name": "VoltGo 20K Power Bank",
        "category": "Electronics",
        "description": "20,000mAh fast-charge power bank, dual USB-C output.",
        "price_cents": 3999,
        "stock": 9,
    },
]

SEED_ORDERS = [
    {
        "reference": "ORD-1001",
        "customer_name": "Amara Osei",
        "customer_email": "amara.osei@example.com",
        "status": "shipped",
        "notes": "Gift wrap requested.",
        "items": [
            ("APL-IP15-BLK", 1),
            ("AUD-HPX-WHT", 2),
        ],
    },
    {
        "reference": "ORD-1002",
        "customer_name": "Luis Ferreira",
        "customer_email": "luis.ferreira@example.com",
        "status": "placed",
        "notes": "",
        "items": [
            ("HOM-KTL-SS", 1),
            ("SPT-YGM-MD", 1),
        ],
    },
    {
        "reference": "ORD-1003",
        "customer_name": "Priya Nair",
        "customer_email": "priya.nair@example.com",
        "status": "packed",
        "notes": "Deliver after 5pm.",
        "items": [
            ("BTY-PWR-20K", 2),
        ],
    },
    {
        "reference": "ORD-1004",
        "customer_name": "Chen Wei",
        "customer_email": "chen.wei@example.com",
        "status": "cancelled",
        "notes": "Cancelled by customer.",
        "items": [
            ("AUD-HPX-WHT", 1),
        ],
    },
]


def seed_if_empty(conn: sqlite3.Connection) -> dict:
    """Populate products and a few historical orders if the DB is fresh.

    Seeded stock already reflects the historical orders (i.e. seed stock
    values are the *current* on-hand quantities), so no adjustment runs.
    """
    product_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    order_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
    if product_count == 0:
        for p in SEED_PRODUCTS:
            conn.execute(
                """INSERT INTO products (sku, name, category, description, price_cents, stock)
                   VALUES (:sku, :name, :category, :description, :price_cents, :stock)""",
                p,
            )
    if order_count == 0:
        by_sku = {r["sku"]: r for r in conn.execute(
            "SELECT id, sku, name, price_cents FROM products")}
        for o in SEED_ORDERS:
            lines = []
            total = 0
            for sku, qty in o["items"]:
                p = by_sku[sku]
                line_total = p["price_cents"] * qty
                total += line_total
                lines.append((p["id"], p["sku"], p["name"], p["price_cents"], qty, line_total))
            cur = conn.execute(
                """INSERT INTO orders (reference, customer_name, customer_email, status, total_cents, notes)
                   VALUES (?, ?, ?, ?, ?, ?)""",
                (o["reference"], o["customer_name"], o["customer_email"], o["status"], total, o["notes"]),
            )
            order_id = cur.lastrowid
            for pid, sku, name, price, qty, line_total in lines:
                conn.execute(
                    """INSERT INTO order_items
                       (order_id, product_id, product_sku, product_name, unit_price_cents, quantity, line_total_cents)
                       VALUES (?, ?, ?, ?, ?, ?, ?)""",
                    (order_id, pid, sku, name, price, qty, line_total),
                )
    return {"products": product_count or len(SEED_PRODUCTS), "orders": order_count or len(SEED_ORDERS)}
