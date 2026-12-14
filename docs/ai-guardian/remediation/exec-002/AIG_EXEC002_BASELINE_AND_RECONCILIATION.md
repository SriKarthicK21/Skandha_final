# SKANDA AI GUARDIAN — EXEC-002 Baseline Capture, Reconciliation & Test Reproduction (`R0`)

| Control Field | Value |
|---|---|
| **Document ID** | `SKD-AIG-E2-BASE` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:17:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (main branch: `ai-guardian/gate-3b`; isolated worktree branch: `aig-exec-002-integration`) |
| **Release** | `R0 — Baseline Reconciliation` |
| **Status** | `PENDING_APPROVAL` *(Stops after R0 for `PRQ-01` owner confirmation & security acceptance)* |

> **Label Legend:**
> - **`[FACT]`** — Verified directly from git objects, SHA-256 digests, code diffs, migration listings, and executed R0/EXEC-001 test logs.
> - **`[ASSUMPTION]`** — Unverified premise regarding future prerequisite supply (`PRQ-01`..`PRQ-08`).
> - **`[RECOMMENDATION]`** — Proposed remediation, promotion gating, or test-harness change.

---

## 1. Baseline Capture & Preservation Snapshot (§3.1 – §3.2) (`[FACT]`)

All baseline captures ran without modifying the git index, staging area, user working tree, `docs/ai-guardian/production-readiness/**`, `docs/ssdf/**`, or `data/skanda.sqlite`.

| Capture Item | Observed State (`2026-12-02 IST`) | Evidence Path & SHA-256 |
|---|---|---|
| **Branch & `HEAD`** | Branch `ai-guardian/gate-3b`, `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`git config user.name/email`: `Security Auditor <auditor@skanda.local>`) | [`evidence/r0/r0_baseline_summary.json`](evidence/r0/r0_baseline_summary.json) |
| **Porcelain v2 Status** | `150` tracked diffs (`M`/`D`), `9` pre-staged index entries (`MM`/`A.`/`M.`), `284` top-level untracked items (`1,987` expanded files: `120` AIG untracked files, `12` generated output files, `1,855` unrelated untracked files) | [`evidence/r0/git_status_porcelain_v2.txt`](evidence/r0/git_status_porcelain_v2.txt) (`c32fbb0b...d6`) |
| **Working-Tree Patch** | Full `git diff` snapshot (`1,243,108` bytes) | [`evidence/r0/working-tree.patch`](evidence/r0/working-tree.patch) (`d100a4954ba8b3f6ee83d4ac14ada50b168e1121f5a96f63ca1ea0b3cb5941a9`) |
| **Staged Index Patch** | Full `git diff --cached` snapshot (`33,650` bytes; includes `.ws2-scan.mjs`, `.ws2-scan2.mjs`, `package.json`, `server.ts`, `persistenceKeyGuard.ts`, `tenantGuard.ts`, `aiAccess.ts`, `GRCContext.tsx`, `persistence-tenant-isolation.test.ts`) | [`evidence/r0/staged.patch`](evidence/r0/staged.patch) (`6daf263e169e2e33e26d782eee9fe525d7c87c0e7150bb0abbba75adb39432db`) |
| **Untracked AIG Archive** | ZIP archive + manifest of all `120` untracked non-generated AI Guardian files (`281,394` bytes) | [`evidence/r0/untracked_aig_snapshot.zip`](evidence/r0/untracked_aig_snapshot.zip) (`c4d139e5...d0`) & [`untracked_aig_manifest.json`](evidence/r0/untracked_aig_manifest.json) (`1c7598d0...39`) |
| **Critical File Checksums** | SHA-256 of `server.ts`, auth middleware, RBAC files, `KeyProvider.ts`, `tokenService.ts`, extension entrypoints, proposed migrations `018`–`021` (`43` paths hashed) | [`evidence/r0/critical_files_sha256.json`](evidence/r0/critical_files_sha256.json) (`dbb3b426...67`) |
| **Unrelated & Generated Changes** | Unrelated concurrent files include `docs/ssdf/**`, `docs/landing/**`, `docs/landing-transformation/**`, `src/components/landing/**`, `server/db/migrations/013..017` (UCME/HIPAA/PCI); generated outputs include `dist/**`, `extension/.output/**`, `extension/.wxt/**` | [`evidence/r0/r0_baseline_summary.json`](evidence/r0/r0_baseline_summary.json) |

### 1.1 Working-Tree Dependency Anomaly Discovered (`[FACT]`)
- `git diff HEAD -- package.json` shows an unintended dependency entry `"22": "^0.0.0"` inside `dependencies` in the dirty working tree (`package.json` is `MM`). This anomaly **must NOT** be promoted to `aig-exec-002-integration`.

### 1.2 Migration Sequence & Numbering Collisions Across Repository (`[FACT]`)
Recorded in [`evidence/r0/migration_sequence.json`](evidence/r0/migration_sequence.json) (`SHA-256: 4c4d5ef04fbdf9fb11faa69246d806cbfc37669d648089b5cf2e13c4669cea65`):
- **`server/db/migrations/` (Active runner path):** `001_canonical_schema.sql` through `012_ztna_foundation.sql` (committed at `HEAD`) + **`013` through `017` (`017_pci_dss_and_hipaa_production.sql`, uncommitted `WT_ONLY`)**.
- **`docs/ai-guardian/proposed-migrations/` (`WT_ONLY`):** `018_ai_guardian_security_foundation.sql`, **`019_ztna_webhook_credentials.sql`** (ZTNA webhook credentials table, not general AIG persistence), `020_ai_guardian_device_enrollment_registry.sql`, `021_ai_guardian_telemetry_policy_sync.sql`.
- **Cross-Programme Collisions Found:**
  - `docs/skanda-onboarding/proposed-migrations/` uses `017_tenant_onboarding_foundation.sql` and **`018_enterprise_questionnaire_engine.sql`** (+ `_rollback.sql`) — colliding directly with `server/db/migrations/017_*` AND `018_ai_guardian_security_foundation.sql`!
  - `docs/policy-procedure-remediation/PPG_003/migrations/` also uses `017_policy_procedure_relationships.sql`.
  - `docs/ssdf/` currently contains zero SQL migration files (`001`, `002`, `013`, `015` referenced only in prose).
- **`[RECOMMENDATION]`:** Reserve non-colliding canonical numbers under `server/db/migrations/` during `WP-R1-02` (`ADR-AIG-002`) once committed migration baseline is locked.

---

## 2. Three-View Architecture Reconciliation (§5.2)

| Architectural Layer | `COMMITTED_BASELINE` (`HEAD eaa2b34d`) | `UNCOMMITTED_IMPLEMENTATION` (`Main WT`) | `PROPOSED_ARCHITECTURE` (`EXEC-001 Target -> R1..R5`) |
|---|---|---|---|
| **Platform Core (`Reuse`)** | `tenantGuard.ts`, `permissions.ts`, `authMiddleware.ts`, `CapaLifecycleEngine`, `OutboxBrokerService`, `EnterpriseAuditService`, `DurableAuditLedger`, `WorkflowService` (`001`–`012` SQL). *Pre-existing `tsc` errors at HEAD in `environmentConfig.ts`, `sqliteManager.ts`, `MySqlGrcRepository.ts`, `PolicyDocxGenerator.ts`.* | Platform TypeScript errors fixed (`wt-root-tsc exit 0`), **but** `src/utils/rbacFrontend.ts:426` introduces `46/47` RBAC regression; `server.ts` mounts AIG routes behind human `authenticateTenant`; `(global).activeDatabase` unset. | Clean committed baseline with `src/utils/rbacFrontend.ts` fixed (`AIG-FND-009`), direct `withTenantScope(pgPool)` injection (`ADR-AIG-002`), human vs device auth separation (`ADR-AIG-004`). |
| **DB & Multi-Tenancy (`P0-01`)** | Zero AIG migrations or tables (`0%`). | Proposed `018`–`021` in `docs/ai-guardian/proposed-migrations/` with SQLite syntax, commented PG RLS (`018:76`), `sqlite_master` runtime guards. | Idempotent PostgreSQL migrations in `server/db/migrations/` with `ENABLE + FORCE ROW LEVEL SECURITY`, non-null `tenant_id` FKs, non-superuser `skanda_app` validation (`PRQ-04`). |
| **Crypto & Key Custody (`P0-02`)** | Platform `EnterpriseSecretsManager` exists; zero AIG KeyProvider. | `KeyProvider.ts:216` writes plaintext `akv-wrap:hex`; `LocalKeyProvider` uses process RAM & throws in prod. | `@azure/keyvault-keys` KEK/DEK wrapping + remote ES256/RS256 signing (`PRQ-02`, `PRQ-03`, `ADR-AIG-003`), hard-fail prod fallback. |
| **Zero-Trust Auth & Privacy (`P0-03`/`04`)** | Zero AIG endpoints. | `deviceAuthMiddleware.ts:263` fails open on missing `db`; `ath` optional; `deviceRoutes.ts` lacks RBAC and returns raw `user_id`. | Mandatory `ath`, `bdy` SHA-256 raw-body integrity, atomic PG `jti` insert, fail closed `503` on DB down; RBAC + `actor_pseudonym` + DPO break-glass (`ADR-AIG-004`/`005`). |
| **Extension & DLP (`P0-05`)** | `0` extension files. | Complete WXT MV3 scaffold, but `background.ts` disables egress, `content.ts` ignores synced JWS store, `detectors.ts` omits Verhoeff Aadhaar (`28.57%` FPR) & cards/bank redaction. | Synced JWS policy evaluation, unified IndexedDB outbox, DPoP+HTTPS transport behind default-OFF kill switches, shared Verhoeff/Luhn DLP + complete redactor, Chrome/Edge E2E (`R1`/`R3`). |

---

## 3. Isolated Workspace & Ownership Confirmation (§3.3 – §3.4) (`[FACT]`)

- **Isolated Workspace Created:** `scratch/skanda-aig-exec002` checked out from committed `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `aig-exec-002-integration` (`ADR-AIG-001`), leaving the main working tree completely untouched.
- **Uncommitted Ownership Evidence (`PRQ-01` STOP GATE):** Git history records commits by `Security Auditor <auditor@skanda.local>`, local user directory `karthikeyan.j`, and runtime login `srikarthik@skanda.security`. Uncommitted working-tree files have **no commit signature or explicit adoption instruction**. Per §3.3, **zero uncommitted components were promoted in R0**; promotion waits on `PRQ-01` human confirmation.

---

## 4. Test Baseline Reproduction & Classification (§5.6)

Executed on `2026-12-02` in [`evidence/r0/r0_test_baseline.json`](evidence/r0/r0_test_baseline.json) & [`r0_test_baseline.txt`](evidence/r0/r0_test_baseline.txt) (`data/skanda.sqlite` SHA-256 verified invariant: `c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`).

| Baseline Target | Outcome (`EXEC-001` -> `R0 Reproduction`) | Root-Cause Classification (`[FACT]`) |
|---|---|---|
| **Committed `HEAD` Worktree (`scratch/skanda-aig-exec002`)** | `tests/rbac-authorization.test.ts` **`PASS (exit 0)`** (`47/47`); `5/7` committed `tests/ai-guardian/*` **`PASS`**; `2/7` HTTP tests (`isolation-ai-paths`, `tenant-stream-isolation`) **`ENV_BLOCKED` (`fetch failed`)**; `head-tsc` **`FAIL (exit 2)`** (`environmentConfig.ts`, `sqliteManager.ts`, `MySqlGrcRepository.ts`, `PolicyDocxGenerator.ts`) | Proves **`HEAD` had working RBAC (`47/47`)** and pre-existing server TypeScript errors (later fixed in WT). Two HTTP suites blocked by sandbox loopback socket policy. |
| **WT RBAC Failure (`tests/rbac-authorization.test.ts`)** | `EXEC-001`: `FAIL (46/47)` \| `R0 WT Check`: **`FAIL (exit 1)`** | **`CODE_DEFECT` (Uncommitted `src/utils/rbacFrontend.ts:418-429`):** Uncommitted diff changed `return serverPermissions` to `Array.from(new Set([...canonicalPerms, ...roleDefaults]))`, expanding restricted server permissions back to full role defaults. **Not caused by `server/rbac/permissions.ts`** (which only added `case 'AUDITOR':`). Requires shared-code approval (`WP-R1-09`) to revert regression cleanly without weakening permissions. |
| **WT SQLite Checksum Failures (`device-enrollment-integration.test.ts`, `telemetry-policy-integration.test.ts`)** | `EXEC-001`: `FAIL` \| `R0 WT Check`: **`FAIL (exit 1)`** (`22/22` & `13/13` functional/security assertions PASS; fails `EXPECTED_AUTH_DB_HASH`) | **`TEST_DEFECT` (Stale Hardcoded Fixture Hash):** Both test files hardcode `EXPECTED_AUTH_DB_HASH = '995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea'`, whereas current unmodified `data/skanda.sqlite` invariant is `c4712d8dce9944292f01aa069704c6fc680bd598ce6ad3a8f9f60587f4b2599b`. Test expectations must NOT be changed silently; track as test-harness fix (`record beforeHash dynamically -> assert afterHash === beforeHash`) after reviewer approval. |
| **WT HTTP Loopback Suites (`ws2-tenant-isolation`, `isolation-ai-paths`, `tenant-stream-isolation`, `persistence-tenant-isolation`, composite `aig-dlp-1-regression-all`)** | `EXEC-001`: `5 NOT_TESTED / ENV_BLOCKED` \| `R0 WT Check (ws2)`: `3/9` factory assertions `PASS`, `6/9` HTTP calls `FAIL (connect EACCES 127.0.0.1)` | **`ENV_BLOCKED` (Sandbox Socket Policy):** Windows execution sandbox raises `EACCES 127.0.0.1:<ephemeralPort>` when child processes fetch loopback HTTP servers. Classify as `ENV_BLOCKED` + R1/R2 harness improvement (in-process `supertest`/Express dispatch OR CI runner without loopback blocks). |
| **WT TypeScript (`root-tsc` & `extension-tsc`) & Non-Loopback Units** | `EXEC-001`: `26 PASS` (standalone `tsc` + `16` unit/extension suites) \| `R0 WT Check`: `wt-root-tsc` **`PASS (exit 0)`** (`81.4s`), `wt-ext-tsc` **`PASS (exit 0)`** (`3.7s`) | **`PASS`** (`root-tsc` previously timed out only inside `run_t2_tests.mjs`'s `60s` loop cap; runs cleanly in `~81s`). |
