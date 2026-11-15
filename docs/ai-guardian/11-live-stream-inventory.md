# 11 — Live-update stream and broadcast inventory (Gate 3b-3)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-15 |
| Scope | Every server-push endpoint and broadcast in the running server (`server.ts` + `server/`), and every client subscriber in `src/`. Build artefacts (`server/dist-server/`, `dist/`, `temp_extract*`) and the unused legacy JS engine are listed separately and not counted as live. |
| Rows (live) | **3** |
| Open after this gate | **0** |

## 1. Live endpoints

| endpoint | file:line | auth? | what it sends | filtered by tenant? | client call site |
|---|---|---|---|---|---|
| `GET /api/telemetry/stream` | `server.ts:1489` → handler `server.ts:1496` | **yes** — `authenticateTenant`, then token tenant required | `connected`, `heartbeat`, `telemetry_event` frames (event + ledger block + HMAC status) | **yes** — connection registered with its token tenant in `server/lib/tenantSseHub.ts`; `publishTelemetryEvent` publishes by `event.tenantId`; an event with no tenant is dropped and counted | `src/components/modules/LiveTelemetryStreamModule.tsx:192` and `src/services/telemetry/enterpriseRealTimeService.ts:196` — both now `subscribeAuthenticatedEventStream()` (fetch + `Authorization` header) |
| `GET /api/v1/compliance-news-ticker/stream` | `server/complianceNewsTickerRoutes.ts:562` | **yes** — `...authenticateAiTenant` (verified token + `ai_assistant.use`) | Gemini text chunks, ITEM bulletins, DONE/ERROR, `{ping:true}` heartbeat | n/a — carries curated public regulatory headlines only; no tenant field, no tenant data. No tenant-less **business** event exists on this route | `src/components/dashboard/ComplianceNewsTicker.tsx:192` — now `subscribeAuthenticatedEventStream()` |
| `GET /api/webhooks/events` (the read that feeds the same screen) | `server.ts:1607` | **yes** — `authenticateTenant` (added this gate) | the tenant's telemetry event list | **yes** — `liveEvents.filter(e => e.tenantId === tenantId)`. It previously used the query-string tenant AND always OR-ed in `'tenant-acme'` rows, which is now removed | `LiveTelemetryStreamModule.tsx:176` (`fetchLiveEvents`) |

### Broadcast producers (all now tenant-addressed)

| producer | file:line | tenant source |
|---|---|---|
| webhook ingestion | `server.ts:1584` | `newEvent.tenantId` (from the stored record) |
| event simulation | `server.ts:1704` | `newEvent.tenantId` |
| remediation / self-heal | `server.ts:1831` | `remEvent.tenantId` |
| control triage action | `server.ts:1879` | `triageEvent.tenantId` |
| heartbeat (per connection) | `server/lib/tenantSseHub.ts:heartbeatTenantStreams` | each connection's own tenant; carries `activeClients` counted for that tenant only |

`publishTelemetryEvent()` (`server.ts:449`) resolves the tenant from `payload.event.tenantId` and calls `publishTenantEvent()`. The old global `Set<express.Response>` + `broadcastSseEvent()` write-to-everyone path no longer exists (asserted by test 26 of `tests/ai-guardian/tenant-stream-isolation.test.ts`).

## 2. Found but not live / not in scope

| item | file:line | Why not touched |
|---|---|---|
| `server/src/productionStreaming.js` | `:53,98-99` | Legacy JavaScript engine. `server.ts` is the process that runs (`package.json` `dev`/`build` both target `server.ts`); this module is not imported by it. Left in place (Rule 13) and reported. |
| `server/dist-server/index.js` | `:22503,22539` | Build artefact of the above. Regenerated on build; no source change needed. |
| WebSocket server in `vite.config.ts` | `:291` | Dev-server HMR only, not application data. |
| `WebSocket` notifications | — | Not found in repository (only a "not yet implemented" note in `SKANDA_PHASE34_FINAL_REPORT.md:291`). |

## 3. Client mechanism introduced

`src/lib/authenticatedEventStream.ts` — a fetch-based `text/event-stream` reader that sends `Authorization: Bearer <session token>` (the same `localStorage['grc_portal_state_v1_session_token']` used by the global fetch interceptor at `src/main.tsx:26-64`), parses SSE frames, reconnects with backoff, and stops on 401/403 instead of looping. No token is ever placed in a URL or query string.
