# STARKOPS — Intelligent Operations & Incident Management Platform

**Think Smart. Monitor Everything.**

STARKOPS is a MERN + TypeScript uptime monitoring, health probing, and incident management platform. It pairs a responsive React single-page client (with crisp Light and Dark themes) with an Express 5 REST API, Socket.IO real-time updates, SSRF-hardened server-side health checks, and MongoDB persistence.

---

## 1. Project Name and Description

**STARKOPS — Intelligent Operations & Incident Management Platform.**
The application monitors HTTP/HTTPS websites and APIs on a configurable schedule, tracks latency and uptime history, detects outages with automatic incident deduplication, issues real-time alerts over Socket.IO, and resolves incidents automatically once targets recover.

---

## 2. Features and Functionality

- **Strict Single-Admin Authentication & RBAC:** JWT authentication with `bcryptjs` password hashing configured via `server/.env` (`ADMIN_EMAIL=admin@starkops`, `ADMIN_NAME=Kishore`). Public registration (`POST /api/auth/register`) is disabled (`403 Forbidden`), and role-based middleware enforces access across protected endpoints.
- **Monitored Apps (Services) CRUD & Live URL Pre-Flight Test:** Add, edit, pause/resume, delete, and manually trigger `Check Now` probes (`GET` / `HEAD`). Clicking **Test & Add** calls `POST /api/services/test-url` to verify reachability and measure live latency (`ms`) before saving.
- **SSRF-Hardened Server-Side Health Checker:** `ssrfGuard.ts` validates protocols (`http`/`https`), resolves DNS, and blocks cloud metadata (`169.254.169.254`), loopback/private RFC-1918 (`10.x`, `172.16–31.x`, `192.168.x`), multicast, and private IPv6 ranges (allowing `localhost` in non-production only when `ALLOW_LOCAL_IN_DEV=true`). Probes run with `redirect: "manual"`, `cache: "no-store"`, and timeout control.
- **Deduplicated Incident Engine & Auto-Recovery:**
  - `1st failed probe` sets service status to `degraded` (**Slow**) and creates a warning alert.
  - `2 consecutive failed probes` set status to `down` (**DOWN**) and create **one deduplicated Issue** (`INC-YYYY-NNN`) without spawning duplicates on subsequent failures.
  - `2 consecutive 2xx probes` auto-recover the service, mark the active issue `resolved` (**Fixed**), record `downtimeSeconds`, and emit live recovery events.
- **Issue Workflow & Root-Cause Notes:** Interactive 3-step issue lifecycle (**Open → Working → Fixed**), chronological event timeline with 12-hour timestamps, and persistent **Fix Notes** (`What happened?`, `How was it fixed?`).
- **Real-Time Alerts & Master Monitor Control:** Instant Socket.IO push updates (`service:created`, `service:updated`, `service:deleted`, `incident:created`, `incident:updated`, `incident:resolved`, `alert:new`, `monitor:state`), filterable Alerts center (`All`, `Unread`, `Down`, `Slow`, `Online`), and a global **Pause All Monitoring** toggle.
- **Responsive Dual-Theme Interface:** Accessible Light Theme (default, rose-white `#FDF6F7`) and Dark Theme (obsidian-burgundy `#12060A`) synced via `localStorage` (`starkops-theme`), plus Recharts response-time area charts with theme-aware axes and custom hover tooltips.

---

## 3. Technologies Used

- **Client:** React 19, Vite 6, TypeScript, Tailwind CSS v4, React Router DOM, Axios, Recharts, Lucide React, Socket.IO Client.
- **Server:** Node.js, Express 5, TypeScript, Mongoose 8, Socket.IO, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit`, `dotenv`.
- **Database & Local Environment:** MongoDB (via `MONGO_URI`, with automatic `mongodb-memory-server` fallback in `development` mode when a local MongoDB daemon is not running).
- **Testing & Development Tools:** Vitest, Supertest, `tsx`, Git, VS Code.

---

## 4. Application Architecture

- `client/src/` contains the React single-page application: Axios API client (`api/`), Auth/Theme/Live Socket contexts (`context/`), hooks (`hooks/`), spatial shell & UI primitives (`layouts/`, `components/`), and route pages (`pages/`: `LoginPage`, `DashboardPage`, `ServicesPage`, `ServiceDetailPage`, `IncidentsPage`, `IncidentDetailPage`, `AlertsPage`, `SettingsPage`).
- `server/src/` contains the Express 5 REST app (`app.ts`), HTTP/Socket.IO bootstrap (`server.ts`), Zod-validated env config (`config/`), Mongoose models (`models/`), middleware (`middleware/`: `auth`, `role`, `validate`, `rateLimit`, `errorHandler`), route/controller/service layers, and the monitoring engine (`monitor/`: `scheduler.ts`, `ssrfGuard.ts`, `healthChecker.ts`, `incidentEngine.ts`, `recoveryDetector.ts`).
- `docs/` contains system architecture documentation ([docs/architecture.md](docs/architecture.md)) and the Code0 review template ([docs/code0-usage.md](docs/code0-usage.md)).
- The React client sends authenticated JSON requests using a `Bearer` JWT header and listens for live WebSocket events over Socket.IO. Zod validates request schemas on the server, and `server/src/middleware/errorHandler.ts` centralizes structured JSON error responses.

### Main API Routes

All API paths below (except `/health`) are prefixed with `/api`.

| Area | Implemented Routes |
| --- | --- |
| **Health & Authentication** | `GET /health`, `GET /api/health`, `POST /api/auth/register` (`403` disabled), `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me` |
| **Apps (Services)** | `GET /services`, `POST /services/test-url`, `POST /services/monitor/toggle`, `GET /services/:id`, `POST /services`, `PATCH /services/:id`, `POST /services/:id/check`, `DELETE /services/:id` |
| **Issues (Incidents)** | `GET /incidents`, `GET /incidents/:id`, `POST /incidents`, `PATCH /incidents/:id` |
| **Alerts** | `GET /alerts`, `PATCH /alerts/read-all`, `PATCH /alerts/:id/read` |
| **Analytics** | `GET /analytics` |

---

## 5. Setup and Installation

**Requirements:** Git, Node.js (20 or newer recommended), npm, and an optional MongoDB instance (in-memory MongoDB starts automatically in development if local port `27017` is not running).

1. **Clone the repository:**

   ```powershell
   git clone https://github.com/kishore960097/starkops.git
   cd starkops
   ```

2. **Install all root, client, and server dependencies:**

   ```powershell
   npm run install:all
   ```

3. **Configure environment variables:**

   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```

   Fill `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env` (for local development, `client/.env` defaults to `VITE_API_URL=/api` and `VITE_SOCKET_URL=/` using the Vite proxy).

4. **Reset / seed the single-admin database:**

   ```powershell
   npm run db:reset
   ```

   This clears all collections (`services`, `healthchecks`, `incidents`, `alerts`, `activitylogs`) and upserts the single configured admin user.

---

## 6. Run the Application

From the workspace root (`starkops/`), run both backend and frontend together:

```powershell
npm run dev
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000` (`http://localhost:5000/api/health` is the API health endpoint)

Or start them separately in two terminals:

```powershell
npm run dev:server
npm run dev:client
```

### Build & Automated Tests

```powershell
npm run build
npm test
```

- `npm run build` compiles `server` (`tsc`) and bundles `client` (`tsc -b && vite build`).
- `npm test` runs Vitest + Supertest suites in `server/tests/` (`auth.test.ts`, `service.test.ts`, `incident.test.ts`, `monitor.test.ts`).

### Local Admin Account

| Role | Name | Email / Username | Password |
| --- | --- | --- | --- |
| Admin | `Kishore` | Configured via `ADMIN_EMAIL` (e.g., `admin@starkops`) | Configured via `ADMIN_PASSWORD` in `server/.env` |

Public signup is disabled; only the provisioned admin user can authenticate.

---

## 7. AI Development & Verification Log

- **AI-Assisted Engineering:** Antigravity was used to scaffold and iterate on the TypeScript/MERN monorepo, SSRF protection (`server/src/monitor/ssrfGuard.ts`), incident deduplication & recovery engine (`server/src/monitor/incidentEngine.ts`, `server/src/monitor/recoveryDetector.ts`), Light/Dark high-contrast theming, and Vitest integration tests (initial baseline committed in [`4524cac`](https://github.com/kishore960097/starkops/commit/4524cac)).
- **Independent Verification Performed:**
  - Verified TypeScript compilation and Vite production bundle (`npm run build`) with zero errors.
  - Verified all 4 backend test files / 9 tests (`npm test`) covering single-admin login, `403` disabled registration, `401` unauthenticated access checks, SSRF blocking (`169.254.169.254` and private ranges), incident transitions (`Open → Working → Fixed`), and 2-fail creation / 2-pass auto-recovery.
  - Verified live REST API CRUD, probe execution, and CORS headers against `http://localhost:5000`.
- **Code0 (`frigga.code0`) Activity Template:** See [docs/code0-usage.md](docs/code0-usage.md) to record VS Code Code0 extension verification runs before final submission.
