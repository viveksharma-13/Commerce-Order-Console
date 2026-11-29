# Commerce Order Console

A premium browser-based operations console for store staff to manage products, inventory, customer orders, and order fulfillment.

## Structure

```
commerce-order-console/
├── apps/
│   ├── api/          # FastAPI backend (Python, SQLite)
│   └── web/          # React + TypeScript + Vite frontend
├── tests/            # pytest integration tests
└── docs/             # Documentation
```

## Backend

Python 3.14 · FastAPI · SQLite (WAL mode, stdlib `sqlite3` with an explicit transaction layer)

### Setup & run

```powershell
cd apps/api
python -m venv .venv
.venv\Scripts\pip install fastapi "uvicorn[standard]" pydantic
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Interactive OpenAPI docs: `http://127.0.0.1:8000/docs`
- The SQLite database is created and seeded automatically at `apps/api/data/commerce.db` on first start. Data persists across restarts. Delete the file to re-seed.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_PATH` | `apps/api/data/commerce.db` | SQLite file location |
| `SEED_ON_INIT` | `1` | Seed demo data when the DB is empty |

### Tests

```powershell
cd ..
apps\api\.venv\Scripts\python -m pytest tests\ -v
```

Tests run against isolated temporary databases and never touch development seed data.

## Frontend

React 19 · TypeScript · Vite · React Router · Lucide Icons · Modern CSS (design tokens)

### Setup & run

```powershell
cd apps/web
npm install
npm run dev
```

- Dev server: `http://localhost:5173`
- Production build: `npm run build` (outputs to `dist/`)

### Features

- **Dashboard** — Real-time stats (orders by status, revenue, low/out-of-stock alerts), recent orders table, inventory warnings
- **Products** — Searchable, filterable product catalogue with stock status badges (In Stock / Low Stock / Out of Stock)
- **Order Creation** — Browse/add products with live stock display, quantity steppers, real-time total, customer details form, atomic submission
- **Orders List** — Search by reference, filter by status, sortable table with order totals and item counts
- **Order Detail** — Full order view with customer info, line items, fulfillment timeline, valid transition buttons, cancellation with confirmation modal
- **Toasts** — Success/error/warning/info notifications for all mutations
- **Responsive** — Collapsible sidebar, mobile-friendly layout

## Business rules (backend-enforced)

- **Order creation is atomic.** All product IDs, quantities, and stock availability are validated inside a single `BEGIN IMMEDIATE` transaction. If any item fails, the whole order is rejected (HTTP 422) and no stock changes.
- **Stock never goes negative.** Deduction uses a guarded `UPDATE ... WHERE stock >= ?`.
- **Fulfillment flow:** `placed → packed → shipped`. Skipped or invalid transitions are rejected (HTTP 422) on the backend.
- **Cancellation** is allowed from `placed` or `packed` only; shipped orders cannot be cancelled (HTTP 422). Inventory is restored exactly once — a repeated cancellation returns HTTP 409 without touching stock.
- Orders and inventory persist across restarts (SQLite).

## API endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/products` | List products (`?search=`, `?category=`) |
| GET | `/api/products/{id}` | Product detail |
| GET | `/api/orders` | List orders (`?status=`, `?search=` by reference) |
| GET | `/api/orders/{id}` | Order detail (items, totals, status) |
| POST | `/api/orders` | Create order (atomic, 201) |
| PATCH | `/api/orders/{id}/status` | Fulfillment transition |
| POST | `/api/orders/{id}/cancel` | Cancel + restore stock (idempotent-safe) |
| GET | `/api/search/order/{reference}` | Exact lookup by order reference |

Errors return a structured body: `{"error": {"code", "message", "details"}}`.

## Seed data

6 products (including 1 out-of-stock: LumenDesk LED Task Lamp):
- Aurora Phone 15 Pro (24 units, $1,099.00)
- HaloMax Wireless Headphones (58 units, $249.00)
- BrewMaster Kettle 1.7L (112 units, $44.99)
- FlexCore Yoga Mat 6mm (76 units, $29.99)
- LumenDesk LED Task Lamp (0 units, $59.00) — **out of stock**
- VoltGo 20K Power Bank (9 units, $39.99)

4 historical orders (shipped, placed, packed, cancelled)

## Quick start (both servers)

```powershell
# Terminal 1 - Backend
cd apps/api
.venv\Scripts\python -m uvicorn app.main:app --port 8000

# Terminal 2 - Frontend
cd apps/web
npm run dev
```

Then open `http://localhost:5173`.