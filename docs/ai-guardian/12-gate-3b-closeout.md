# 12 — Gate 3b close-out: tenant isolation

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-15 |
| Branch | `ai-guardian/gate-3b` (not pushed) |
| Gates covered | 3b-1 (AI paths), 3b-3 (database guard + live streams). **3b-2 has no work in this repository** — see D16. |
| Tenant-isolation assertions added across Gate 3b | **79** (20 AI paths + 28 database guard + 31 streams) |
| Other suites | ISO 42001 revalidation **85/85**, `test:ui` **23/23**, `tsc` **146** (baseline), full `npm test` **exit 0** |

## 1. Finding status

| Finding | Severity | Status | Evidence | Remaining owner / gate |
|---|---|---|---|---|
| **G-01** — client-supplied tenant on legacy routers + global persistence blob | Critical | **Partially closed.** Closed on the AI paths (3b-1: token-only tenant, `ai_assistant.use`) and on the telemetry path this gate (`/api/webhooks/events` now token-tenant; the hard-coded `'tenant-acme'` OR removed). **Still open:** the 13 legacy routers and `POST /api/persistence/*`. | `tests/ai-guardian/isolation-ai-paths.test.ts` 20/20; `tenant-stream-isolation.test.ts` 15/31; live smoke 200 with only `tenant-acme` events, 403 on a mismatched query tenant | KarthicK / **Gate 3b-2** (approved, not started) |
| **G-02** — no database-level isolation; RLS defined but never activated | Critical | **Closed at mechanism level; live proof pending (O-21).** `dbConnector.withTenantTransaction()` + `server/lib/tenantGuard.ts`. RLS itself is applied to `aig_` tables in Gate 3e. | `tests/ai-guardian/tenant-db-guard.test.ts` 28/28 (set_config parameterised and transaction-local; no tenant ⇒ throws before any query; cross-tenant INSERT refused 42501; policy yields 0 rows without a session tenant) | Live PostgreSQL run — **O-21** |
| **G-10** — SKANDA AI gateway: no classification, redaction, tenant-scoped cache, audit, or auth | High | **Partially closed.** Auth (3b-1), tenant-scoped cache (3b-1), no prompt content in logs (3b-1), tenant-scoped transactions (3b-3). **Open:** classification, redaction and the gateway-as-PEP work. | `no-ai-content-in-logs` `violations=0`; isolation 20/20 | KarthicK / **Gate 4** (PEP) |
| **G-18** — AI routes log only error messages | Low | **Closed.** Enforced by a static rule with a recorded fail→pass proof. | `[no-ai-content-in-logs] files=7 logCalls=66 violations=0`; bad line ⇒ `violations=2`, exit 1 | — |
| **O-18** — SSE compliance-news stream could not carry a bearer token | High | **Closed (2026-11-15).** Fetch-based streaming with the Authorization header; `EventSource` removed from all three subscribers. | `tenant-stream-isolation.test.ts` test 03 (401 anonymous), test 28 (route auth), tests 29–31 (no `new EventSource` in any client); live signed-in stream returned `INIT` | — |
| **O-19** — telemetry event list read a client-supplied tenant and always OR-ed in `'tenant-acme'` | High | **Closed.** Token tenant only; mypy-free exact match; 403 on a contradicting query (`TENANT_SPOOFING_BLOCKED`). | live smoke above | — |
| **O-20** — `PolicyDocxGenerator` calls the provider with no tenant recorded | Medium | **Open.** Not an HTTP route and not a cache; no cross-tenant data path today. | `server/services/PolicyDocxGenerator.ts:138,175` | KarthicK / **Gate 3b-2 or 3c** |
| **O-21** — DB-level RLS proof pending a PostgreSQL environment | Medium | **Open.** Recorded with evidence: port 5432 is listening (PID 8132) but rejects SSL, requires a SCRAM password, `DATABASE_URL` is unset, and both credentials documented in the repo (`docker-compose.yml:54` `skanda`/`skanda-local-2024`, `server/docker-compose.yml:51` `phoenixgrc`) fail with `28P01`. Nothing was installed. | `tenant-db-guard.test.ts` proves the SQL semantics against a fake client | KarthicK to supply a PostgreSQL DSN, then re-run |

## 2. Gate 3b-2 status (important)

Gate **3b-2 was approved** and is recorded in the decision log, but **no 3b-2 commit exists on any ref** and `docs/ai-guardian/11-persistence-blob-options.md` **is not in the repository** (searched all refs and the working tree). The "3b-2 news-stream pattern" referenced in the Gate 3b-3 brief therefore did not exist; the fetch-based streaming mechanism was created in this gate (`src/lib/authenticatedEventStream.ts`). No decisions from a non-existent options document were recorded.

Consequence: G-01 remains open for the 13 legacy routers and the persistence blob. That is the only Critical item still open in Gate 3b.

## 3. Tenant-isolation test counts

| Suite | Assertions | Result |
|---|---|---|
| `tests/ai-guardian/isolation-ai-paths.test.ts` (3b-1) | 20 | PASS |
| `tests/ai-guardian/tenant-db-guard.test.ts` (3b-3 A) | 28 | PASS |
| `tests/ai-guardian/tenant-stream-isolation.test.ts` (3b-3 B) | 31 | PASS |
| **Total** | **79** | **PASS** |

Two-tenant negative cases specifically: AI cache cross-tenant reuse (tests 08–14), RLS session-tenant scoping (tests 12–16), live socket isolation (tests 10–16), webhook spoof refusal (live smoke).

## 4. What this gate deliberately did not do

- Did **not** create the `aig_` tables or apply RLS to them (Gate 3e).
- Did **not** touch existing repositories or the 13 legacy routers (Rule 13; Gate 3b-2).
- Did **not** install PostgreSQL, a client, or any new dependency.
- Did **not** change any route path or response shape.
