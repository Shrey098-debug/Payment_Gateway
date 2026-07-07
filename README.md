<div align="center">

# 🏦 VaultLedger

**A secure double-entry ledger & payments engine**

Atomic money movement · Immutable ledger · Idempotency-safe APIs

![Node](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Transactions-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20Refresh%20Rotation-orange)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

</div>

---

VaultLedger is a production-style payments backend built on the **double-entry accounting** model used by real financial systems. Account balances are never stored as a mutable field — they are always **derived from an immutable ledger** of CREDIT/DEBIT entries, so the books can never silently drift. Transfers are **atomic** (MongoDB multi-document transactions), **idempotent** (client-supplied idempotency keys) and **race-safe** (balance checks happen inside the transaction session).

## ✨ Features

**Ledger core**
- 🧾 Double-entry bookkeeping — every transfer writes a DEBIT and a CREDIT entry
- 🔒 Immutable ledger — schema-level guards reject any update/delete of ledger entries
- ⚛️ Atomic transfers — all-or-nothing MongoDB transactions, no half-written money movement
- 🔁 Idempotency keys — safe client retries; concurrent duplicates resolve to a single transaction
- 🚫 Double-spend protection — balance is checked *inside* the transaction session
- 🏦 System "mint" account for seeding initial funds (privileged endpoint)

**Authentication & security**
- 🔑 JWT access tokens + refresh tokens with **rotation** (used refresh tokens are revoked)
- 🍪 Hardened `httpOnly` / `sameSite=strict` / `secure` cookies
- 🧯 Token blacklist with TTL auto-expiry (logout & password change kill live sessions)
- 🛡️ Helmet security headers, CORS allow-list, request body size limits
- ⏱️ Rate limiting — global API limiter + stricter limiter on credential endpoints
- 🧹 Input validation & sanitization on every endpoint (`express-validator`)

**Developer experience & operations**
- 📚 Interactive Swagger / OpenAPI 3 docs at `/docs`
- 🩺 `/health` (liveness + DB status) and `/metrics` (uptime, throughput, error rates, memory)
- 🆔 Request IDs on every response (`X-Request-Id`) with inbound correlation support
- 🌈 Colored structured console logs with per-request timing
- 🖥️ Polished landing page with live uptime, version badge and request counter
- 📦 API versioning (`/api/v1`), consistent `{ success, message, data, meta }` envelopes
- 🐳 One-command Docker Compose stack (API + MongoDB replica set for transactions)

**Ledger & reporting**
- 📄 Paginated transaction history with status / account / date-range / amount filters
- 📈 Per-account paginated ledger statements
- 📥 CSV export of filtered transaction history

## 🖼️ Screenshots

> _Placeholders — replace with your own captures._

| Landing page | Swagger docs |
|---|---|
| ![Landing page](docs/screenshots/landing.png) | ![Swagger UI](docs/screenshots/swagger.png) |

## 🏗️ Architecture

```
                        ┌─────────────────────────────────────────┐
                        │                VaultLedger              │
                        │                                         │
  Client ──▶ Helmet ──▶ CORS ──▶ Rate Limiter ──▶ Request Context │
                        │                (ID + metrics + logs)    │
                        │                       │                 │
                        │        ┌──────────────┼──────────────┐  │
                        │        ▼              ▼              ▼  │
                        │   Auth routes   Account routes  Txn routes
                        │        │              │              │  │
                        │   Validators ──▶ Controllers ──▶ Services
                        │                                      │  │
                        │                    ┌─────────────────┤  │
                        │                    ▼                 ▼  │
                        │             Token service   Transaction service
                        │                                      │  │
                        │                        MongoDB session (atomic)
                        │                    ┌─────────┬─────────┐│
                        │                    ▼         ▼         ▼│
                        │              transactions  ledger  accounts
                        └─────────────────────────────────────────┘
```

**The transfer flow** (all inside one MongoDB session):

1. Resolve idempotency key — replay returns the original result
2. Verify account ownership & ACTIVE status
3. **Open transaction session**
4. Derive sender balance from the ledger *(inside the session — no race window)*
5. Create transaction (`PENDING`)
6. Write DEBIT ledger entry
7. Write CREDIT ledger entry
8. Mark transaction `COMPLETED`
9. **Commit** (or abort everything on any failure)
10. Fire-and-forget email notification

## 📁 Project structure

```
vaultledger/
├── server.js                  # Bootstrap: config validation, DB, graceful shutdown
├── src/
│   ├── app.js                 # Express app: middleware stack + route mounting
│   ├── config/
│   │   ├── index.js           # Centralized, validated environment config
│   │   └── db.js              # MongoDB connection with lifecycle events
│   ├── controllers/           # HTTP layer — thin, throws ApiError
│   │   ├── auth.controller.js
│   │   ├── account.controller.js
│   │   ├── transaction.controller.js
│   │   └── home.controller.js # Landing page
│   ├── services/              # Business logic
│   │   ├── transaction.service.js  # Atomic double-entry transfer engine
│   │   ├── token.service.js        # Access/refresh JWT lifecycle
│   │   └── email.service.js        # Best-effort notifications
│   ├── models/                # Mongoose schemas
│   │   ├── user.model.js
│   │   ├── account.model.js   # Ledger-derived getBalance(session)
│   │   ├── ledger.model.js    # Immutable, guarded against mutation
│   │   ├── transaction.model.js
│   │   └── blackList.model.js # Revoked tokens (TTL index)
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js       # Central error handler + 404
│   │   ├── validate.middleware.js    # express-validator runner
│   │   ├── rateLimiter.middleware.js
│   │   └── requestContext.middleware.js  # Request IDs, metrics, logging
│   ├── validators/            # Per-domain validation chains
│   ├── routes/                # Versioned route definitions
│   ├── docs/openapi.js        # OpenAPI 3 specification
│   └── utils/                 # logger, ApiError, ApiResponse, asyncHandler,
│                              # metrics, startup banner
├── Dockerfile
├── docker-compose.yml
└── .env.example
```

## 🚀 Getting started

### Prerequisites

- Node.js ≥ 18
- MongoDB **replica set** (required for transactions) — MongoDB Atlas free tier works out of the box, or use the bundled Docker Compose stack

### Local setup

```bash
# 1. Clone
git clone https://github.com/Shrey098-debug/Payment_Gateway.git vaultledger
cd vaultledger

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# → set MONGO_URI and JWT secrets

# 4. Run
npm run dev        # development (nodemon)
npm start          # production
```

Open **http://localhost:3000** for the landing page and **http://localhost:3000/docs** for interactive API docs.

### 🐳 Docker (recommended)

```bash
docker compose up --build
```

This starts the API plus a single-node MongoDB replica set (transactions enabled) — no local setup needed.

## ⚙️ Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | — | `development` | Environment name |
| `PORT` | — | `3000` | HTTP port |
| `MONGO_URI` | ✅ | — | MongoDB connection string (replica set) |
| `JWT_SECRET` | ✅ | — | Access-token signing secret |
| `JWT_REFRESH_SECRET` | — | `JWT_SECRET` | Refresh-token signing secret |
| `JWT_ACCESS_EXPIRES_IN` | — | `15m` | Access token lifetime |
| `JWT_REFRESH_EXPIRES_IN` | — | `7d` | Refresh token lifetime |
| `CORS_ORIGIN` | — | all | Comma-separated allowed origins |
| `RATE_LIMIT_WINDOW_MS` | — | `900000` | Rate-limit window (15 min) |
| `RATE_LIMIT_MAX` | — | `300` | Requests per window per IP |
| `RATE_LIMIT_AUTH_MAX` | — | `20` | Credential-endpoint requests per window |
| `EMAIL_USER` / `CLIENT_ID` / `CLIENT_SECRET` / `REFRESH_TOKEN` | — | — | Gmail OAuth2 (notifications disabled when unset) |

## 📡 API reference

Full interactive documentation lives at **`/docs`**. Summary:

### Auth — `/api/v1/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Create account, returns token pair |
| POST | `/login` | — | Email/password login, returns token pair |
| POST | `/refresh` | refresh token | Rotate token pair (old refresh token revoked) |
| POST | `/logout` | — | Blacklist current tokens, clear cookies |
| GET | `/me` | ✅ | Current user profile |
| POST | `/change-password` | ✅ | Change password, revokes current session |

### Accounts — `/api/v1/accounts`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | ✅ | Create an account |
| GET | `/` | ✅ | List your accounts |
| GET | `/:accountId/balance` | ✅ | Ledger-derived balance |
| GET | `/:accountId/ledger` | ✅ | Paginated ledger statement |

### Transactions — `/api/v1/transactions`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/` | ✅ | Atomic transfer between accounts |
| GET | `/` | ✅ | Paginated history (`status`, `accountId`, `from`, `to`, `minAmount`, `maxAmount`) |
| GET | `/export/csv` | ✅ | Download filtered history as CSV |
| GET | `/:transactionId` | ✅ | Single transaction |
| POST | `/system/initial-funds` | 🔐 system | Mint funds from the system account |

### System

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Landing page (HTML) / service info (JSON) |
| GET | `/health` | Liveness + database status |
| GET | `/metrics` | Uptime, request counts, error rates, memory |
| GET | `/docs` | Swagger UI |

**Example — transfer funds**

```bash
curl -X POST http://localhost:3000/api/v1/transactions \
  -H "Authorization: Bearer <accessToken>" \
  -H "Content-Type: application/json" \
  -d '{
    "fromAccount": "665f1c...",
    "toAccount": "665f1d...",
    "amount": 500,
    "idempotencyKey": "order-8f14e45f-ceea"
  }'
```

## 🚢 Deployment guide

**Docker (any host)**

```bash
docker build -t vaultledger .
docker run -p 3000:3000 --env-file .env vaultledger
```

**Checklist for production**

- [ ] `NODE_ENV=production` (enables `secure` cookies, hides error internals)
- [ ] Strong, distinct `JWT_SECRET` and `JWT_REFRESH_SECRET`
- [ ] MongoDB Atlas or a managed replica set with auth enabled
- [ ] `CORS_ORIGIN` locked to your frontend origins
- [ ] Run behind a TLS-terminating proxy (the app sets `trust proxy`)
- [ ] Point uptime monitoring at `/health`

## 🔭 Future improvements

- Redis-backed rate limiting and balance caching for horizontal scaling
- Refund / reversal API building on the `REVERSED` transaction status
- Webhook delivery for transaction events
- PDF statements and monthly report generation
- Role-based access control (admin dashboards)
- Prometheus-format `/metrics` and OpenTelemetry tracing
- Jest + Supertest integration test suite

## 📄 License

MIT — free to use, fork and learn from.

---

<div align="center">Built with ❤️ as a production-style fintech backend.</div>