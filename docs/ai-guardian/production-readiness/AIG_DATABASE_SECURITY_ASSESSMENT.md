# SKANDA AI GUARDIAN — D10: Database and Multi-Tenant Security Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D14` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D10 — Database and Multi-Tenant Security` (Deliverable #14) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Baseline Schema Reality (`FACT`)
Audits migrations, tables, indexes, foreign keys, PostgreSQL RLS / `FORCE ROW LEVEL SECURITY`, connection pool safety (`withTenantScope`), SQLite/JSON parity restrictions, code security (SQLi, mass assignment, race conditions, BOLA/IDOR), and RBAC enforcement.

### 1.1 Migration & Schema Inventory (`EVD-003`, `EVD-009`)
- **Platform Migrations at `HEAD` (`001`–`012`) & `WT_ONLY` (`013`–`017`):**
  - `002`, `006`, `007`, `008`, `013`, `014`, `015`, `017` enforce `FORCE ROW LEVEL SECURITY` via `get_current_tenant_id()` (`app.current_tenant_id` / `app.tenant_id` transaction-local `set_config(..., true)` inside `server/lib/tenantGuard.ts`). Notice migrations `003` & `004` omit `FORCE ROW LEVEL SECURITY` (`table owner risk if role is superuser/owner`), and zero `CREATE ROLE`/`BYPASSRLS` DDL exists.
- **AI Guardian Schemas (`docs/ai-guardian/proposed-migrations/018`–`021`, `WT_ONLY`):**
  - **CRITICAL P0 (`AIG-FND-001`, `AIG-FND-002`):** Migrations `018`, `019`, `020`, and `021` are **NOT in `server/db/migrations/`** and have **NOT been applied** to PostgreSQL or `data/skanda.sqlite`.
  - **`018` (`aig_activation_gates`, `aig_tenant_persistence`, `aig_provenance_audit_ledger`):** PostgreSQL RLS DDL (`lines 76-86`) is **commented out (`--`)** and lacks `FORCE ROW LEVEL SECURITY`!
  - **`020` (`aig_device_registry`, `aig_enrollment_requests`, `aig_enrollment_challenges`, `aig_device_dpop_replays`, `aig_device_signing_keys`) & `021` (`aig_telemetry_events`, `aig_telemetry_deduplication`, `aig_policy_packages`, `aig_policy_trust_manifest`, `aig_policy_acknowledgments`):** Pure **SQLite DDL** (`datetime('now')`, `INTEGER PRIMARY KEY AUTOINCREMENT`), zero PostgreSQL RLS policies, and **missing foreign keys** linking `aig_telemetry_events.device_id -> aig_device_registry.id`, `aig_telemetry_events.tenant_id -> tenants.id`, or `aig_policy_acknowledgments.package_id -> aig_policy_packages.package_id`! Note also `021:86` (`aig_policy_trust_manifest`) lacks `tenant_id` (global manifest table — requires strict read-only ACL for tenant connections).
- **Runtime Connection & Guard Failure (`EVD-011`):** `deviceRoutes.ts:44`, `telemetryRoutes.ts:37`, `policyRoutes.ts:49`, `deviceAuthMiddleware.ts:173` read `(global as any).activeDatabase` (**never set in `server.ts`**), and all `SchemaPresenceGuard`s (`device`, `policy`, `telemetry`) query `SELECT name FROM sqlite_master` — incompatible with PostgreSQL!

### 1.2 SQLite / JSON Parity Mode Barred from Production (`ASM-01`)
- `server/db/sqliteManager.ts` supports local `better-sqlite3`/`node:sqlite` or non-persistent `FallbackDatabaseSync`. SQLite has **zero row-level security**, single-writer file locking (`SQLITE_BUSY` under concurrent batch load), and no multi-pod replication. **Production deployment MUST prohibit SQLite/in-memory fallbacks via startup configuration assertion (`AIG-GAP-020`).**

---

## 2. Code Security & Isolation Review (`FACT`)

| Vulnerability Class | Target Files Inspected (`WT_ONLY` & `HEAD`) | Verified Audit Finding | Verdict |
|---|---|---|---|
| **SQL Injection** | `enrollmentService.ts`, `ingestionService.ts`, `policyService.ts`, `deviceRoutes.ts`, `heartbeatService.ts` | Queries use positional prepared statements (`?`). One dynamic SQL string in `ingestionService.ts:43-46` (`SAVEPOINT sp_tel_...`): regex-sanitised `/[^a-zA-Z0-9]/g` -> low SQLi risk, though invalid on PostgreSQL (`PG` needs `SAVEPOINT` via single transaction client without SQLite interpolation). | `LOW RISK (PG refactor needed)` |
| **Broken Object-Level Auth (BOLA / IDOR)** | `deviceRoutes.ts:251-370`, `policyService.ts:76-275`, `AiGuardianPersistenceService.ts:142-165` | `deviceRoutes.ts` includes `AND tenant_id = ?`, **BUT** (`AIG-FND-008`) has ZERO RBAC `requirePermission()`, exposing any tenant user to list/revoke any device! Also look closely at `policyService.ts:79-88` (`submitForReview`), `102-147` (`approveDraft`), `169-243` (`publishPolicy`): **SQL `WHERE package_id = ?` lacks `AND tenant_id = ?` predicate!** While UUIDs aren't guessable, defense-in-depth `AND tenant_id = ?` / PG RLS is missing inside `PolicyService` methods! | **HIGH / P0 (`AIG-FND-008`)** |
| **Race Conditions** | `tokenService.ts:369-378`, `deduplicationService.ts`, `enrollmentService.ts:296` | `verifyDPoPProof` (`SELECT` then `INSERT` into `aig_device_dpop_replays`) lacks atomic `INSERT ... ON CONFLICT DO NOTHING RETURNING jti`, creating TOCTOU concurrent replay race! Non-atomic fallback to `memoryReplayCache` on error compounds risk (`AIG-FND-005`). | **HIGH / P0 (`AIG-FND-005`)** |
| **Insecure Deserialisation / Mass Assignment** | `telemetryRoutes.ts`, `policyRoutes.ts`, `deviceRoutes.ts` | Routes destructure explicit fields (`associationMode`, `preBoundUserId`, etc.); `PrivacyGuard` enforces top-level allowlist (`privacyGuard.ts:16`). Safe against prototype pollution / mass assignment on telemetry envelope. | `GOOD` |
| **Sensitive Data in Errors / Logs** | `payloadPrivacy.ts`, `tests/ai-guardian/no-ai-content-in-logs.test.ts` | `0` log violations in 70 checked AI log calls (`EVD-013`). `deviceRoutes.ts` & `tokenService.ts` return descriptive crypto errors (`kid` existence / invalid state) that leak minor enumeration details (`AIG-FND-006`). | `PARTIAL` |
| **RBAC Integrity** | `tests/rbac-authorization.test.ts`, `src/utils/rbacPermissions.ts`, `deviceRoutes.ts` | **CRITICAL P0 (`AIG-FND-009`, `EVD-013`):** `tests/rbac-authorization.test.ts` failed `1/47` (`getEffectivePermissions` expands role defaults over server-provided scoped permissions). Zero RBAC on `deviceRoutes.ts` (`AIG-FND-008`). | **FAIL (`P0`)** |

---

## 3. Tenant-Isolation Acceptance Criteria (Target Verification Matrix)
1. **Roles × Endpoints Matrix (`7` Roles × All AIG Admin/Device/Policy/Telemetry Routes):** Positive & negative HTTP tests against real PostgreSQL with `FORCE ROW LEVEL SECURITY` verifying `EXECUTIVE_VIEWER` / `GRC_ANALYST` / `INTERNAL_AUDITOR` / `EXTERNAL_AUDITOR` receive `403`, cross-tenant IDs return `404` (zero existence leak), and `Tenant A` device `DPoP` fails `403` when asserting `Tenant B`.
2. **Missing / Invalid Context Matrix:** Queries lacking `withTenantScope` (`app.current_tenant_id = ''`) against non-superuser app role return 0 rows and fail closed.
3. **Outbox, Cache & SSE Isolation:** Cross-tenant SSE (`tenant-stream-isolation.test.ts`), AI cache (`isolation-ai-paths.test.ts`), and `OutboxBrokerService` jobs executed cleanly in CI against running server (`0` socket errors).

---

## 4. Findings (`AIG-FND-*`), Gaps (`AIG-GAP-*`) & Domain Maturity
- **Findings:** `AIG-FND-001` (P0), `AIG-FND-002` (P0), `AIG-FND-008` (P0), `AIG-FND-009` (P0), `AIG-FND-019` (P1). -> Gaps **`AIG-GAP-020`**, **`AIG-GAP-021`**, **`AIG-GAP-022`**.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (shared `tenantGuard.ts` exists at core platform layer, but AIG tables are unapplied SQLite-only docs, `sqlite_master` guards break on Postgres, `AiGuardianPersistenceService` is an in-mem Map stub, `PolicyService` lacks `AND tenant_id` checks, and `rbac-authorization` test fails). P0 override (`AIG-FND-001`, `002`, `008`, `009`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-01` (commit & migration governance approval).
