# STARKOPS — Intelligent Operations & Incident Management Platform

> **Think Smart. Monitor Everything.**

STARKOPS is a clean, focused MERN + TypeScript uptime monitoring and incident management app with a Light Liquid Glass default UI (plus Dark mode toggle), Socket.IO real-time updates, and SSRF-protected HTTP/HTTPS health probes.

---

## Single-Admin Authentication

- **Admin:** `Kishore`
- **Admin ID:** `admin@starkops`
- **Password:** Configured in `server/.env` (`ADMIN_PASSWORD`, hashed with `bcrypt` on startup)
- Public registration (`POST /api/auth/register`) is disabled (`403 Forbidden`).

---

## Quick Start

1. Copy environment templates (if not already present):
   ```powershell
   Copy-Item server\.env.example server\.env
   Copy-Item client\.env.example client\.env
   ```
   Fill `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`.

2. Install dependencies, reset database to a clean fresh state, and run:
   ```powershell
   npm run install:all
   npm run db:reset
   npm run dev
   ```

- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

---

## Build & Verify

```powershell
npm run build
npm test
```
