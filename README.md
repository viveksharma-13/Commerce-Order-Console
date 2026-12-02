# Commerce Order Console

**Full-stack commerce order management console** for store staff to manage products, inventory, customer orders, and order fulfillment with atomic transactions and real-time dashboard.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit%20App-00D4AA?style=for-the-badge&logo=vercel)](https://commerce-order-console.vercel.app)
[![API Docs](https://img.shields.io/badge/API%20Docs-OpenAPI-85EA2D?style=for-the-badge&logo=fastapi)](https://commerce-order-console-api.onrender.com/docs)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/viveksharma-13/Commerce-Order-Console)

---

## Overview

A production-grade operations console with a React/TypeScript frontend and FastAPI backend. Features atomic order creation, inventory management, fulfillment lifecycle, and comprehensive dashboard analytics.

### Key Capabilities

- **Dashboard** — Real-time stats (orders by status, revenue, low/out-of-stock alerts)
- **Product Catalog** — Searchable, filterable products with stock status badges
- **Order Creation** — Atomic transactions with live stock validation, quantity steppers, real-time totals
- **Fulfillment Lifecycle** — `placed → packed → shipped` with backend-enforced transitions
- **Cancellation** — Idempotent-safe with exact-once stock restoration
- **OpenAPI Documentation** — Interactive Swagger UI at `/docs`

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 19, TypeScript, Vite, React Router, Lucide Icons, CSS Design Tokens |
| **Backend** | FastAPI, Python 3.11+, SQLite (WAL mode), stdlib `sqlite3` |
| **Testing** | pytest, isolated temporary databases |
| **DevOps** | Render (API), Vercel (Web), GitHub Actions |

---

## Architecture

```
┌─────────────────┐     REST API      ┌─────────────────┐
│   React 19      │ ◄─────────────────► │    FastAPI      │
│   Vite + TS     │                     │   (Port 8000)   │
└─────────────────┘                     └────────┬────────┘
                                                 │
                    ┌────────────────────────────┘
                    ▼
            ┌───────────────┐
            │    SQLite     │
            │  (WAL mode)   │
            │  (commerce.db)│
            └───────────────┘
```

---

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- Git

### 1. Clone & Setup Backend

```bash
git clone https://github.com/viveksharma-13/Commerce-Order-Console.git
cd Commerce-Order-Console

cd apps/api
python -m venv .venv
# Windows:
.venv\Scripts\pip install fastapi "uvicorn[standard]" pydantic
# Linux/macOS:
source .venv/bin/activate && pip install fastapi "uvicorn[standard]" pydantic

# Run API
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

### 2. Setup Frontend

```bash
cd ../web
npm install
npm run dev
```

### 3. Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |

The SQLite database (`apps/api/data/commerce.db`) is created and seeded automatically on first run.

---

## Project Structure

```
Commerce-Order-Console/
├── apps/
│   ├── api/                 # FastAPI backend
│   │   ├── app/
│   │   │   ├── main.py      # Entry point
│   │   │   ├── config.py    # Configuration
│   │   │   ├── database.py  # SQLite + WAL + transactions
│   │   │   ├── schemas.py   # Pydantic models
│   │   │   ├── services.py  # Business logic
│   │   │   ├── seed.py      # Demo data
│   │   │   └── errors.py    # Custom exceptions
│   │   └── pyproject.toml
│   └── web/                 # React + TypeScript + Vite
│       ├── src/
│       │   ├── components/  # UI components
│       │   ├── pages/       # Page components
│       │   ├── context/     # React context
│       │   ├── lib/         # API client
│       │   └── styles/      # CSS design tokens
│       ├── package.json
│       └── vite.config.ts
├── tests/                   # pytest integration tests
└── README.md
```

---

## API Endpoints

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/health` | Health check |
| GET | `/api/stats` | Dashboard statistics |
| GET | `/api/products` | List products (`?search=`, `?category=`) |
| GET | `/api/products/{id}` | Product detail |
| GET | `/api/orders` | List orders (`?status=`, `?search=`) |
| GET | `/api/orders/{id}` | Order detail |
| POST | `/api/orders` | Create order (atomic, 201) |
| PATCH | `/api/orders/{id}/status` | Fulfillment transition |
| POST | `/api/orders/{id}/cancel` | Cancel + restore stock |
| GET | `/api/search/order/{reference}` | Lookup by order reference |

**Errors:** Structured body: `{"error": {"code", "message", "details"}}`

---

## Business Rules (Backend-Enforced)

- **Atomic Order Creation** — All validation in single `BEGIN IMMEDIATE` transaction
- **Non-Negative Stock** — Guarded `UPDATE ... WHERE stock >= ?`
- **Fulfillment Flow** — `placed → packed → shipped` only (no skipping)
- **Idempotent Cancellation** — Only from `placed`/`packed`, exact-once stock restore
- **Persistence** — SQLite WAL mode, survives restarts

---

## Deployment

### Frontend (Vercel)

1. Import repository in Vercel
2. Root directory: `apps/web`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Environment variables:
   - `VITE_API_URL` = `https://your-api.onrender.com`

### Backend (Render)

1. Create **Web Service** from repository
2. Root directory: `apps/api`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. **Add PostgreSQL** (recommended for production) or use SQLite with persistent disk
6. Environment variables:
   - `DATABASE_PATH` = `/var/data/commerce.db` (use Render persistent disk)
   - `SEED_ON_INIT` = `1`

### SQLite → PostgreSQL Migration (Production)

For production, migrate to PostgreSQL:

1. Add `asyncpg` and `sqlalchemy` to dependencies
2. Update `database.py` to use SQLAlchemy async engine
3. Run `alembic` migrations
4. Update `DATABASE_URL` to Render PostgreSQL connection string

---

## Testing

```bash
cd apps/api
# Windows:
..\..\apps\api\.venv\Scripts\python -m pytest ..\..\tests\ -v
# Linux/macOS:
python -m pytest ../../tests/ -v
```

Tests run against isolated temporary databases — never touch development seed data.

---

## Seed Data

6 products (1 out-of-stock), 4 historical orders covering all statuses.

---

## License

MIT License

---

## Author

**Vivek Sharma** — Full Stack Engineer · AI Engineer · Generative AI · AI Automation

- GitHub: [@viveksharma-13](https://github.com/viveksharma-13)
- LinkedIn: [vivek-sharma-ai](https://linkedin.com/in/vivek-sharma-ai)
- Email: vivek.sharma227777@gmail.com