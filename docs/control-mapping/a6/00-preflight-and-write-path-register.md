# A-6 Governed Mapping Approval — Step 0 Preflight and Step 1 Write Path Register

| Field | Value |
|---|---|
| Date | 2026-11-16 |
| Scope | Steps 0 and 1 only. **No code, schema or data was changed.** |
| Branch under review | `feat/control-mapping-engine` @ `c508e07` (7 commits on `ai-guardian/gate-3b` @ `0c54634`) |
| Your checkout | `ai-guardian/gate-3b`, with 9 staged WS-2 files, 22 modified, 11 deleted, 9 untracked (unchanged by this work) |
| Detail | `SKANDA_A6_Write_Path_Register.xlsx` (Summary, Write Path Register, DB Bypass Evidence, Consumers, 013 Gap Analysis, Findings, Decisions, Baseline Tests) |
| Reproducible evidence | `evidence/db-bypass-probe.sql` |

## 1. Step 0 — Preflight

### 1.1 Discovered context

| Item | Finding | Evidence |
|---|---|---|
| Backend / data access | Express on Node 22; raw `pg` and `better-sqlite3`; no ORM | `package.json`, `server/lib/DbConnector.ts` |
| Migration tool | Hand-run SQL files; `scripts/setupStagingDb.ts` applies a fixed list (001–005 only) and records checksums in `schema_migrations` | `scripts/setupStagingDb.ts:57-90` |
| Runtime store (your machine) | **SQLite + JSON blob** (`SKANDA_DB_TYPE=sqlite`); PostgreSQL is configured but not reachable | `.env` (non-secret keys only) |
| Migration state per environment | Local: 013/014 **not applied** (SQLite has its own schema, `sqliteManager.ts`). Dev / staging / production: **none exist** (no CI, no IaC). 013/014 have only ever been applied to disposable test databases | `server/db/sqliteManager.ts:173`; no `.github/` |
| PostgreSQL role model | **One role**: `PGUSER` runs migrations and serves the app, so it owns every table. No `GRANT`, `REVOKE` or `CREATE ROLE` in any migration | grep over `server/db/migrations/*.sql`; catalog: owner = app role, 0 grants to other roles |
| Pooling | No PgBouncer. Four independent `pg` pools with the same credentials (DbConnector, PolicyRepository, QuestionnaireRepository, LiveMonitoringRepository) | `DbConnector.ts:404`; repositories `:276`, `:854`, `:558` |
| Tenant context | `withTenantScope()` sets `app.tenant_id` and `app.current_tenant_id` transaction-locally. **No actor context exists** | `server/lib/tenantGuard.ts:182` |
| Platform-admin context | `app.is_platform_admin` is a settable GUC; `PolicyRepository` sets it to `true` itself | `PolicyRepository.ts:790` |
| RBAC | Canonical permissions in `server/rbac/permissions.ts`; `requirePermission`, `requirePlatformAdmin`; denials logged via `writeAuditLog` (JSONL) | `server/rbac/authorizationService.ts` |
| Test commands | `npm test` → `test`, `test:ztna`, `test:tenant`, `test:control-mapping`, `test:ui` (vitest), `test:ai-guardian` | `package.json` |

### 1.2 Baseline test results (real)

Run on the **exact feature-branch tree**: Linux cloud workspace, Node 22.23.4, PostgreSQL 16.15 for the pg suite, with the Linux native binaries installed (better-sqlite3, rollup, esbuild). Counts are each suite's own summary line.

| Script | Suites | Passed | Failed | Skipped |
|---|---|---|---|---|
| `test` (core) | 9 | 347 | 0 | 0 |
| `test:ztna` | 5 | 74 | 0 | 0 |
| `test:tenant` | 2 | 29 | 0 | 0 |
| `test:control-mapping` (incl. 49 on PostgreSQL) | 3 | 93 | 0 | 0 |
| `test:ui` (vitest, 5 files) | 1 | 23 | 0 | 0 |
| `test:ai-guardian` (3 scans + 3 suites) | 6 | 82 | 0 | 0 |
| **Total** | **26** | **648** | **0** | **0** |

`tsc --noEmit`: 146 errors, all pre-existing and unchanged (none in control-mapping files).

**Baseline caveats:**
- The chain was not run on Windows.
- Your gate-3b working tree, with its WS-2 changes, is not the A-6 base; the feature branch is.
- An earlier cloud-only `governance-foundation` failure turned out to be the SQLite driver missing in that run. With `better-sqlite3` installed it passes (5/5).

## 2. Step 1 — Write Path Register (summary)

The full register has 22 entries with location, mechanism, invoker, tenant scope, audit, evidence, disposition and status.

### 2.1 Application paths

| ID | Path | Can change mapping status? | Disposition |
|---|---|---|---|
| W-01 | `POST /api/v1/cross-framework/mappings` → `upsertMapping` | **Yes.** Any authenticated user (incl. Viewer) writes `VERIFIED`; overwrites versions in place; actor taken from the request body | Disable (flag → 410 + log), then remove |
| W-02 | Engine `seedTenantBaseline` | **Yes.** 15 `VERIFIED` rows per tenant on first read | Replace via governed import as Pending Validation |
| W-03 | **Browser copy of the engine** in `CrossFrameworkInheritedComplianceWorkspace` | Browser-local. The screen computes readiness in the browser and never calls the server API | Replace with server reads of `v_effective_mappings` |
| W-04 | `triggerChangeReassessment` | No, but it derives findings and tasks from non-effective mappings | Gate to effective mappings |
| W-05 | `POST /api/persistence/save` (whole-state blob) | Mapping-adjacent fields only. On this branch the tenant comes from the body (fixed in staged WS-2) | Gate; cm_* is the only status store |
| W-06 | `approveReviewGate` (regulatory gate, no route) | Sets `controlMappingVerified: true` by default; single reviewer | Gate (adjacent) |
| W-07/08 | Custom framework / framework import | No mapping writes; process-global, mass-assigned | Library-import slice (adjacent) |
| W-09 | Evidence `map-controls` | Evidence links only | Keep (justified) |
| W-10 | Shipped datasets asserting status | Includes **8 role-titled `verifiedBy` in `MASTRMStructuredEngine`, missed by A-4** | Replace with governed loader |
| W-11 | `scripts/*` | None found | Keep; new loader uses the function |
| W-12 | AI pipeline | None exists for requirement mappings | Build in A-6 (AI Suggested only) |

### 2.2 Database exposures (all reproduced on PostgreSQL 16.15)

Every attempt ran as the app role, which owns the tables exactly as the codebase is deployed today.

| ID | Attempt | Result |
|---|---|---|
| B1 | Approve as an invented second person (`validated_by='made-up-reviewer'`) | **Succeeded** |
| B2 | `DISABLE TRIGGER USER`, then edit an approved mapping | **Succeeded** |
| B3 | `NO FORCE ROW LEVEL SECURITY`, then read with no tenant context | **Succeeded**: both tenants visible |
| B4 | `TRUNCATE cm_mapping_reviews` | **Succeeded** |
| B5 | Self-set `app.is_platform_admin`, then write the global library | **Succeeded** |
| B6 | `DELETE` an approved mapping | **Succeeded** |
| B7 | Insert a forged `VALIDATE` review record | **Succeeded** |
| B8 | Legacy 009 row set to `VERIFIED` directly | **Succeeded** |
| B9 | AI-sourced mapping approved under a human-looking name | **Succeeded** |
| B10 | `TRUNCATE cm_audit_log`, then run the verifier | **Succeeded, undetected**: 0 rows, verifier reports intact |

Catalog: all 17 `cm_*` tables and `cross_framework_mappings` are owned by the app role; no grants to any other role. All ten `cm_*` functions are executable by PUBLIC. `cm_assert_same_tenant` is `SECURITY DEFINER` with `search_path=public`. No trigger covers TRUNCATE. No views exist.

**What this means for 013:** its CHECK constraints and triggers validate the shape of a decision: four-eyes on two column values, transition order, relationship semantics. They cannot know who is acting, and the runtime role can switch them off. A-6 has to move approval behind a write gateway the runtime role can't bypass.

### 2.3 Consumers (17)

Every reader of mapping status or coverage is listed on the Consumers sheet (R-01…R-17): the legacy engine (server and browser), crosswalk and tri-harmonisation screens, the framework mapping widget with its CSV export, the mapping explorer (client and `GET /grc-core`), the ISO 42001 service and SoA generator, the framework factory and its graph view, the MAS TRM engine and its MAS gap/report screens, continuous compliance, the AI/RAG recommenders, and the new readiness engine. **None reads from an effective-mapping view today; none exists.**

## 3. Migration 013 vs the A-6 mandate

The schema contradicts or lacks the mandate in 14 places (013 Gap Analysis sheet). The ones that need a decision:

| ID | Conflict | Proposed resolution |
|---|---|---|
| G-01 | Status vocabulary differs (SEEDED/PROPOSED/VALIDATED/STALE vs AI Suggested/Pending Validation/Approved/Superseded) | Migration 015 replaces the CHECK. No rows exist in any environment, so there is no data backfill (DQ-1) |
| G-02 | 013 allows `VALIDATED→REJECTED`, `VALIDATED→STALE` and `STALE→UNDER_REVIEW` (reopening a decided version) | Remove these. Decided versions are terminal; a change creates a new version (DQ-2) |
| G-03 | The live-unique index blocks a pending v2 while v1 is approved | Lineage key; one approved-current and one open draft per lineage |
| G-04/05 | Only `proposed_by` and `validated_by`, both caller-supplied | Creator, submitter, claimer and approver with actor types, read from trusted transaction context |
| G-06/13 | No write gateway; global writes gated by a self-settable flag | Owner role plus a definer transition function; separate platform content role (DQ-3) |
| G-07 | History is forgeable and can be truncated undetected | Function-written, hash-chained, TRUNCATE-proof, externally anchored |
| G-14 | Tenant key mismatch (token code vs UUID RLS) | Prerequisite DQ-4 |

"Published = derived effective state" is consistent with 013: 013 has no published status, and `superseded_by` already models supersession.

## 4. Findings

| ID | Sev | Finding |
|---|---|---|
| A6-P0-01 | P0 | The database enforces the shape of an approval, not who approved (B1, B9) |
| A6-P0-02 | P0 | The application role owns every table; triggers and RLS can be switched off at runtime (D-01, B2, B3) |
| A6-P0-03 | P0 | The legacy open write path is still live (W-01 / CM-P0-03) |
| A6-P1-01 | P1 | Approval history can be truncated or forged; the verifier is blind to truncation (B4, B7, B10) |
| A6-P1-02 | P1 | The global library is writable by self-elevation (B5; `PolicyRepository.ts:790`) |
| A6-P1-03 | P1 | Approved mappings can be deleted (B6) |
| A6-P1-04 | P1 | 013 versioning contradicts the A-6 lifecycle (G-02, G-03) |
| A6-P1-05 | P1 | The cross-framework screen computes readiness in the browser from the seeded engine (W-03) |
| A6-P1-06 | P1 | `MASTRMStructuredEngine` seed carries 8 role-titled `verifiedBy` (A-4 gap) |
| A6-P1-07 | P1 | The tenant key mismatch blocks PostgreSQL enforcement (CM-P1-19) |
| A6-P2-01…05, P3-01 | P2/P3 | Legacy 009 table writable; functions executable by PUBLIC; regulatory gate default; persistence blob on this branch; process-global framework import; four pools |

## 5. Decisions needed before Step 2

| ID | Decision | Recommendation |
|---|---|---|
| DQ-1 | Migration 015 replaces 013's status CHECK with the A-6 vocabulary (no data exists, so no backfill) | Approve |
| DQ-2 | Withdrawing a wrong approved mapping = a new version that supersedes it (013 has no withdrawn state, so A-6 may not add one) | Approve |
| DQ-3 | Role model: `cm_owner` (NOLOGIN), `skanda_migrator`, `skanda_app` (SELECT + EXECUTE only), `skanda_platform_content`. Needs separate runtime and migration credentials in deployment config | Approve |
| DQ-4 | Tenant key: middleware maps token code → `tenants.id` and sets the UUID (plus code for 009) | Approve. This is a prerequisite |
| DQ-5 | Approval endpoints require PostgreSQL; in SQLite mode they return 503 `GOVERNED_STORE_REQUIRED` rather than allow un-enforced approvals | Approve |
| DQ-6 | End-to-end gate runs on an ephemeral PostgreSQL 16 + app server in the cloud workspace; a local docker-compose is new infrastructure needing your OK | Approve the cloud E2E; decide on docker-compose |
| DQ-7 | Legacy dry-run is built from code datasets (no persisted legacy mappings exist). Reading `data/grc_database.json` for mapping-like fields needs your OK | Approve the dataset dry-run; say whether I may read the local blob |
| DQ-8 | Denied attempts go to the durable platform audit ledger, written after rollback | Approve |
| DQ-9 | Working branch: merge or stash WS-2, then check out `feat/control-mapping-engine` for implementation (or I continue building commits in a separate index) | Your choice |
| DQ-10 | Step-up MFA on approve/reject | Defer; the platform has no MFA today |

## 6. Status

| Item | Label |
|---|---|
| Step 0 baseline | Implemented and verified (26 suites, 648 checks, 0 failures; Windows not run) |
| Step 1 Write Path Register | Implemented and verified (22 paths; 10 database bypasses reproduced) |
| A-6 lifecycle, gateway, API, UI, legacy disablement | **Not implemented. A-6 not complete.** The legacy mechanism is not retired |
