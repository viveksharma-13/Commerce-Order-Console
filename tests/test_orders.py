"""Critical business-logic tests. Each test uses an isolated temp database."""
from __future__ import annotations

from conftest import product_id_of, stock_of


# 1. Successful multi-item order + 2. inventory deduction
def test_multi_item_order_success_and_deduction(client):
    kettle = product_id_of(client, "HOM-KTL-SS")
    mat = product_id_of(client, "SPT-YGM-MD")
    kettle_before, mat_before = stock_of(client, "HOM-KTL-SS"), stock_of(client, "SPT-YGM-MD")

    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [
            {"product_id": kettle, "quantity": 2},
            {"product_id": mat, "quantity": 3},
        ],
    })
    assert resp.status_code == 201, resp.text
    order = resp.json()
    assert order["status"] == "placed"
    assert order["total_cents"] == 2 * 4499 + 3 * 2999
    assert len(order["items"]) == 2
    assert stock_of(client, "HOM-KTL-SS") == kettle_before - 2
    assert stock_of(client, "SPT-YGM-MD") == mat_before - 3


# 3. Insufficient stock rejected
def test_insufficient_stock_rejected(client):
    powerbank = product_id_of(client, "BTY-PWR-20K")  # stock 9
    before = stock_of(client, "BTY-PWR-20K")
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": powerbank, "quantity": 10}],
    })
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "unprocessable"
    assert stock_of(client, "BTY-PWR-20K") == before


# 4. Multi-item failure does not partially deduct stock
def test_multi_item_failure_no_partial_deduction(client):
    lamp = product_id_of(client, "STA-DSK-LMP")  # stock 0
    kettle = product_id_of(client, "HOM-KTL-SS")
    kettle_before = stock_of(client, "HOM-KTL-SS")

    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [
            {"product_id": kettle, "quantity": 1},
            {"product_id": lamp, "quantity": 1},
        ],
    })
    assert resp.status_code == 422
    assert stock_of(client, "HOM-KTL-SS") == kettle_before  # unchanged
    assert stock_of(client, "STA-DSK-LMP") == 0
    # No order was created
    count = client.get("/api/orders").json()["count"]
    assert count == 4  # only seed orders


# 5. Invalid fulfillment transition rejected
def test_invalid_transition_rejected(client):
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": product_id_of(client, "SPT-YGM-MD"), "quantity": 1}],
    })
    order_id = resp.json()["id"]
    # placed → shipped skips packed
    bad = client.patch(f"/api/orders/{order_id}/status", json={"status": "shipped"})
    assert bad.status_code == 422
    assert bad.json()["error"]["code"] == "unprocessable"
    # cancelled → packed also invalid
    client.post(f"/api/orders/{order_id}/cancel")
    bad2 = client.patch(f"/api/orders/{order_id}/status", json={"status": "packed"})
    assert bad2.status_code == 422


# 6. Valid Placed → Packed → Shipped transitions
def test_valid_transition_flow(client):
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": product_id_of(client, "SPT-YGM-MD"), "quantity": 1}],
    })
    order_id = resp.json()["id"]
    r1 = client.patch(f"/api/orders/{order_id}/status", json={"status": "packed"})
    assert r1.status_code == 200 and r1.json()["status"] == "packed"
    r2 = client.patch(f"/api/orders/{order_id}/status", json={"status": "shipped"})
    assert r2.status_code == 200 and r2.json()["status"] == "shipped"


# 7. Cancellation restores inventory
def test_cancellation_restores_inventory(client):
    pid = product_id_of(client, "SPT-YGM-MD")
    before = stock_of(client, "SPT-YGM-MD")
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": pid, "quantity": 4}],
    })
    assert resp.status_code == 201
    assert stock_of(client, "SPT-YGM-MD") == before - 4

    cancel = client.post(f"/api/orders/{resp.json()['id']}/cancel")
    assert cancel.status_code == 200
    assert cancel.json()["status"] == "cancelled"
    assert stock_of(client, "SPT-YGM-MD") == before


# 8. Repeated cancellation does not restore inventory again
def test_repeated_cancellation_idempotent_safe(client):
    pid = product_id_of(client, "SPT-YGM-MD")
    before = stock_of(client, "SPT-YGM-MD")
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": pid, "quantity": 2}],
    })
    order_id = resp.json()["id"]
    first = client.post(f"/api/orders/{order_id}/cancel")
    assert first.status_code == 200
    after_first = stock_of(client, "SPT-YGM-MD")
    assert after_first == before

    second = client.post(f"/api/orders/{order_id}/cancel")
    assert second.status_code == 409
    assert stock_of(client, "SPT-YGM-MD") == after_first  # restored exactly once


# 9. Cancellation of shipped order is rejected
def test_shipped_order_cannot_be_cancelled(client):
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": product_id_of(client, "SPT-YGM-MD"), "quantity": 1}],
    })
    order_id = resp.json()["id"]
    client.patch(f"/api/orders/{order_id}/status", json={"status": "packed"})
    client.patch(f"/api/orders/{order_id}/status", json={"status": "shipped"})
    cancel = client.post(f"/api/orders/{order_id}/cancel")
    assert cancel.status_code == 422
    assert client.get(f"/api/orders/{order_id}").json()["status"] == "shipped"


# 10. Persistence of orders and inventory
def test_persistence_across_connections(client, tmp_path):
    pid = product_id_of(client, "SPT-YGM-MD")
    before = stock_of(client, "SPT-YGM-MD")
    resp = client.post("/api/orders", json={
        "customer_name": "Persist Test",
        "customer_email": "persist@example.com",
        "items": [{"product_id": pid, "quantity": 2}],
    })
    order_id = resp.json()["id"]
    reference = resp.json()["reference"]

    # Fresh connection against the same DB file (simulates restart)
    from app.database import close_thread_connection, get_connection
    from app import services
    close_thread_connection()
    conn = get_connection(tmp_path / "test.db")
    order = services.get_order(conn, order_id)
    assert order["reference"] == reference
    assert order["status"] == "placed"
    product = services.get_product(conn, pid)
    assert product["stock"] == before - 2


# Additional: validation of product ids and quantities
def test_invalid_product_id_and_quantity_rejected(client):
    resp = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": 999999, "quantity": 1}],
    })
    assert resp.status_code == 404

    resp2 = client.post("/api/orders", json={
        "customer_name": "Test Buyer",
        "customer_email": "buyer@example.com",
        "items": [{"product_id": product_id_of(client, "SPT-YGM-MD"), "quantity": 0}],
    })
    assert resp2.status_code == 422


# Additional: search by reference + filter by status
def test_search_and_filter(client):
    by_ref = client.get("/api/orders", params={"search": "ORD-1001"})
    assert by_ref.status_code == 200
    refs = [o["reference"] for o in by_ref.json()["items"]]
    assert refs == ["ORD-1001"]

    packed = client.get("/api/orders", params={"status": "packed"})
    assert all(o["status"] == "packed" for o in packed.json()["items"])
    assert packed.json()["count"] >= 1
