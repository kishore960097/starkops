# STARKOPS System Architecture

## High-Level Topology

```text
+-----------------------------------+        HTTP / REST + JWT        +-----------------------------------+
|  React 19 + Vite + Tailwind v4    | <-----------------------------> |  Express 5 + TypeScript API       |
|  - Liquid Glass UI (Light/Dark)   |                                 |  - Helmet, CORS, Rate Limiter     |
|  - Recharts & Topology Inspector  | <====== Socket.IO Events =====> |  - Zod Validation & RBAC          |
+-----------------------------------+                                 +-----------------+-----------------+
                                                                                        |
                                                                    +-------------------+-------------------+
                                                                    |                                       |
                                                      +-------------v-------------+           +-------------v-------------+
                                                      |  Monitoring Engine        |           |  MongoDB (Mongoose 8)       |
                                                      |  - scheduler.ts           |           |  - users                    |
                                                      |  - ssrfGuard.ts           |           |  - services                 |
                                                      |  - healthChecker.ts       |           |  - healthchecks             |
                                                      |  - incidentEngine.ts      |           |  - incidents                |
                                                      |  - recoveryDetector.ts    |           |  - alerts                   |
                                                      +---------------------------+           |  - activitylogs             |
                                                                                              +---------------------------+
```

## MongoDB Collections

| Collection | Purpose | Key Indexes |
| --- | --- | --- |
| `users` | Workspace accounts & RBAC roles (`admin`, `devops`, `developer`, `viewer`) | `email` (unique) |
| `services` | Monitored HTTP/HTTPS endpoints, probe cadence, status, and dependency refs | `slug` (unique) |
| `healthchecks` | Time-series probe outcomes (`statusCode`, `latencyMs`, `isUp`, `checkedAt`) | `(serviceId, checkedAt)` |
| `incidents` | Sequential incidents (`INC-2026-001`), timeline events, assignee, root cause notes | `code` (unique), `serviceId`, `status` |
| `alerts` | Critical, warning, and recovery notifications with read state | `isRead`, `createdAt` |
| `activitylogs` | Chronological audit trail of user & automated system actions | `createdAt` |

## Probe & Incident Lifecycle Flow

1. `scheduler.ts` evaluates non-paused services every `5s` when `isMasterPaused === false` and invokes `checkUrlHealth` for due services.
2. `ssrfGuard.ts` validates protocol (`http`/`https`), resolves DNS, and rejects metadata/private/multicast/link-local IPv4 and IPv6 addresses.
3. `healthChecker.ts` runs `fetch(..., { redirect: "manual", cache: "no-store" })` bounded by an `AbortController` timeout.
4. `incidentEngine.ts` persists the `HealthCheck` record:
   - `1st failure` → `degraded` + warning alert.
   - `2nd consecutive failure` → `down` + deduplicated `Incident` + downstream correlation + critical alert.
5. `recoveryDetector.ts` tracks consecutive `2xx` responses and resolves the active incident on the `2nd consecutive 2xx` probe, computing `downtimeSeconds` and emitting `incident:resolved`.
