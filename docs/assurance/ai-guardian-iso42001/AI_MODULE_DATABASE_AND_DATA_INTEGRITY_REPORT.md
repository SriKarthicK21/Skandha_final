# SKANDA ENTERPRISE PRODUCT ASSURANCE — Database & Data Integrity Report (Phase 5)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P5-DB` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §10) |
| **Execution Artifact** | [p5_database_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p5-database/p5_database_results.json) |
| **Authoritative DB Safety** | Read-only inspection only; `data/skanda.sqlite` SHA-256 unchanged (`c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`) |
| **Date (IST)** | `2026-12-02T17:12:00+05:30` |

> **Label Legend:** **`[FACT]`** Verified from read-only DB inspection and isolated `:memory:` rehearsal | **`[RECOMMENDATION]`** Prioritised DB engineering fix.

---

## 1. Authoritative Database Inspection (`data/skanda.sqlite`, `[FACT]`)

| Property | Measured Value | Interpretation |
|---|---|---|
| `journal_mode` | `wal` | Write-Ahead Logging active |
| `PRAGMA foreign_keys` | `1` (Enabled) | Foreign keys enabled by default on read connection |
| `Total Tables` | **`58`** tables | Core GRC/ZTNA/compliance tables populated |
| `aig_*` Tables Present | **`0`** (`[]`) | AI Guardian has zero tables deployed in authoritative DB (`AIG-FND-001`) |
| ISO/IEC 42001 / AIMS Tables Present | **`0`** (`[]`) | ISO/IEC 42001 module has zero tables deployed (`ESC-AIA-P0-01`) |
| SHA-256 Before = After | `c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b` | Zero DB mutations occurred during assessment |

---

## 2. Official Migration Set Rehearsal (`server/db/migrations/001..017`, `[FACT]`)

- Attempted isolated `:memory:` SQLite execution across all **`17` files** (`001_canonical_schema.sql` .. `017_pci_dss_and_hipaa_production.sql`).
- **`17/17` threw PostgreSQL-dialect syntax errors in SQLite (`PG_SYNTAX_OR_ERROR`)** (`CREATE EXTENSION`, `CREATE OR REPLACE FUNCTION`, `DO $$`, `::` casts) — proving that `server/db/migrations/` targets **PostgreSQL** exclusively while local dev SQLite relies on hardcoded TypeScript DDL inside `server/db/sqliteManager.ts`.
- **Zero migrations exist for AI Guardian or ISO/IEC 42001 inside `server/db/migrations/`.**
- **PostgreSQL Live RLS Rehearsal (`PRQ-01`):** **`BLOCKED_BY_ENVIRONMENT`** (`psql` / PostgreSQL instance absent in sandbox).

---

## 3. Proposed AI Guardian Migration Rehearsal (`docs/ai-guardian/proposed-migrations/018..021`, `[FACT]`)

Executed `018`–`021` cleanly on isolated Node `DatabaseSync(':memory:')` (`p5_database_results.json`):

| Check | Measured Result | Engineering Verdict (`[FACT]`) |
|---|---|---|
| **Tables Created (`018`–`021`)** | **`15` application tables** + `sqlite_sequence` (`aig_activation_gates`, `aig_tenant_persistence`, `aig_provenance_audit_ledger`, `aig_webhook_credentials`, `aig_webhook_nonces`, `aig_device_registry`, `aig_enrollment_requests`, `aig_enrollment_challenges`, `aig_device_dpop_replays`, `aig_device_signing_keys`, `aig_telemetry_events`, `aig_telemetry_deduplication`, `aig_policy_packages`, `aig_policy_trust_manifest`, `aig_policy_acknowledgments`) | SQLite DDL runs clean & idempotent (2nd run `OK`) |
| **Rollback Scripts Present** | `4` scripts in `docs/ai-guardian/proposed-migrations/rollback/` | Present, untracked outside runner path |
| **Sequence Number Collision** | **`true`** — both `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql` AND `docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql` claim sequence **`018`** | **FAIL — Migration numbering collision before promotion** |
| **PostgreSQL RLS Policies** | **`018` has commented-out RLS prose only (`hasCommentedRlsOnly: true`, `hasExecutableRls: false`); `019`–`021` have ZERO RLS clauses** | **CRITICAL P0 (`AIG-FND-001`)** — No multi-tenant PostgreSQL RLS isolation |
| **Foreign Key Enforcement** | `fkEnforcedWhenPragmaOn: true` (invalid `enrollment_id` insert rejected) | Dependent on `PRAGMA foreign_keys = ON` per connection |
| **Multi-Tenant PK Collision on `aig_telemetry_events`** | **`telemetryPkCollidesAcrossTenants: true`** — `021:18` declares `event_id VARCHAR(64) PRIMARY KEY` (globally unique) vs `aig_telemetry_deduplication` `(tenant_id, device_id, event_id)` | **P1 Schema Defect (`EVD-P2-018`)** — Tenant B fails insert if UUID equals Tenant A `event_id` |

---

## 4. Red-Flag Data Integrity Violations (§10 Mandatory Checks, `[FACT]`)

| Red-Flag Category | Observed Defect | Impact |
|---|---|---|
| **Volatile Storage Claimed Durable** | (1) `server/iso42001Routes.ts` 7 RAM `Map`s; (2) `CryptographicWormLedger.ts` RAM `blocks[]`; (3) `deviceAuthMiddleware.ts:263` `"Memory/mock fallback"`; (4) `tokenService.ts:379` RAM replay fallback when `db` absent. | Restart wipes evidence chains, AIMS registers, and replay protection (`ESC-AIA-P0-01`, `ESC-AIA-P0-02`). |
| **Client-Side Tenant Leakage** | `src/services/iso42001Service.ts` writes `localStorage` keys `'skanda_iso42001_*'` without `tenantId` scoping (`leakedAcrossTenantContexts=true`). | Cross-tenant data exposure on shared workstations/browsers. |
| **Authorisation / SoD Missing at Schema/Handler Boundary** | `POST /ai-sia` bypasses SoD when `approvedBy` omitted; `PUT /ai-systems/:id` allows `id` overwrite via `...req.body`. | Fabricated compliance approvals and mutable record identities. |
| **Driver Classification** | `sqliteManager.ts:54-58` runs Node built-in `node:sqlite` (`supportLevel: 'EXPERIMENTAL'`). | Not recommended over PostgreSQL 14+ with `FORCE ROW LEVEL SECURITY` in multi-tenant prod. |

---

## 5. Remediation Priorities (`[RECOMMENDATION]`)
1. Allocate non-colliding migration sequence numbers (`>= 019`+) after reconciling `018` onboarding collision, add executable PostgreSQL `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY` to every `aig_*` and new ISO/IEC 42001 table, and run non-superuser RLS tests (`PRQ-01`).
2. Change `aig_telemetry_events` PK in `021` to composite `(tenant_id, event_id)`.
3. Author durable migrations for ISO/IEC 42001 and `CryptographicWormLedger`, eliminating RAM `Map`s and unscoped browser `localStorage`.
