# SKANDA ENTERPRISE PRODUCT ASSURANCE — Phase 0 Baseline & Discovery Report

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P0-BASE` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:40:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` *(Option S2: `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8` on `ai-guardian/gate-3b` + recorded uncommitted working tree)* |
| **Status** | `COMPLETE — PHASE 0 BASELINE LOCKED` |
| **Evidence References** | `EVD-001` (`p0_discover`), `EVD-002` (`r0` 47/47 hash match), `EVD-003` (`runs/p0-baseline/p0_baseline_results.json`), `EVD-004` (`runs/p0-baseline/vitest-results.json`), `EVD-005` (`runs/p0-baseline/logs/tsc-*.log`, `vite-alt-build.log`, `val-onboarding.log`) |

> **Label Legend:** **`[FACT]`** Verified from filesystem, git state, code inspection, SHA-256 digests, or executed T2 output | **`[ASSUMPTION]`** Logged in `ASM-nn` | **`[RECOMMENDATION]`** Proposed engineering/governance action | **`[UNVERIFIED CLAIM]`** UI/document statement lacking execution proof.

---

## 1. Assessment Snapshot Declaration (§4.2) & Concurrency (§3.4) (`[FACT]`)

- **Selected Option:** **Option S2 (`SNAP-S2-20261202-1629`)** — committed `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) **plus** the current uncommitted working tree (`441` porcelain v2 entries: `156` tracked/staged diffs, `285` untracked directory entries; `4,655` non-ignored files total).
- **Rationale for Option S2:** At committed `HEAD eaa2b34d`, `extension/**`, `server/services/aiGuardian/**`, `server/routes/{device,telemetry,policy}Routes.ts`, and proposed migrations `018`–`021` are absent (`0%` runtime AI Guardian), while `server.ts`, `server/iso42001Routes.ts`, `server/rbac/permissions.ts`, and `src/data/iso42001MasterData.ts` hold material uncommitted edits (`EVD-001`). Assessing S2 while tracking the exact `HEAD` delta (`AIG-FND-001`) evaluates the running enterprise product surface without obscuring deployment readiness.
- **Immutability Against Prior Programmes (`EVD-001`, `EVD-002`):**
  - `docs/ai-guardian/production-readiness/**` (EXEC-001): `54` files inventoried and SHA-256 hashed.
  - `docs/ai-guardian/remediation/exec-002/**` (EXEC-002): `26` files inventoried and SHA-256 hashed; isolated worktree `scratch/skanda-aig-exec002` (`aig-exec-002-integration` @ `eaa2b34d`) untouched and stopped at `CHK-EXEC002-R0`.
  - Cross-check against `exec-002/evidence/r0/critical_files_sha256.json`: **`47 / 47` critical files match byte-for-byte (`critDrift = []`)**.
- **Concurrency Check (§3.4):** `manage_task list` = zero external jobs; `.git/index.lock` absent (`false`); `EXEC-002` and landing programme `SSG-004`/`SSG-005` are dormant.

---

## 2. Environment, Tooling & Validation Script Classification (`[FACT]`)

- **Host & Runtime:** Windows `10.0.26200` (`x64`), `12` CPUs, `15 GB` RAM, Node.js `v26.13.0`, Google Chrome & Microsoft Edge installed on host, `psql` = not installed on PATH (`status: null`), `docker` = not installed on PATH (`status: null`), `.github/` CI directory = **absent** (`dotGithubExists: false`).
- **Sandbox Constraints Observed:** Child-process TCP loopback `connect 127.0.0.1` raises `connect EACCES` / `fetch failed` under the Windows execution sandbox; no Playwright installation exists in `package.json`.

### Validation Script Tier Classification (§3.2 / §5)

| Script Path | What It Checks | What It Writes | Classification & Verdict |
|---|---|---|---|
| `scripts/validateOnboarding.ts` (`520` L) | Canonical entity graphs, questionnaire conditional visibility, autosave, role delegation, scope approval, multi-tenant isolation, 9-state FSM | Pure in-memory maps/services only (`0` disk/DB writes, `0` HTTP calls) | **Tier 2 (`T2`) — Executed: `PASS` (`exit 0`, `1,663 ms`)** (`EVD-005`) |
| `scripts/validatePhase10EnterpriseLaunch.ts` (`685` L) | Cumulative GRC pillars, mock `PostgresRlsTestRunner`, audit ledger; **pads counts with `assert(true, ...)` for 100k telemetry/latency strings** (`L213-215, 276-278, 614-618, 652-654`) | Imports `continuousComplianceEngine` | **Tier 3 Risk / Non-Representative:** Skipped T2 run (`NOT_TESTED` in P0) due to `continuousComplianceDb` shared disk path & hardcoded `assert(true)` metrics |
| `scripts/validatePhase12ContinuousCompliance.ts` (`400` L) | 30 continuous compliance connector/WORM/drift suites | Calls `continuousComplianceDb.persistDb()` -> writes `data/continuous_compliance_db.json` | **Tier 3 (`T3` Blocked by §3.3 Write Scope)** -> **`NOT_TESTED`** |
| `scripts/validatePhase12ClosedLoopLifecycle.ts` (`381` L) | 18-step telemetry -> drift -> NBA -> clean room flow | Calls `ccEngine.initialize()` -> writes `data/continuous_compliance_db.json` | **Tier 3 (`T3` Blocked by §3.3 Write Scope)** -> **`NOT_TESTED`** |
| `scripts/validatePhase14PolicyLifecycle.ts` (`713` L) | Policy creation, SoD approval, acknowledgement, quality | Uses `DurableJsonPolicyRepository` -> writes `data/policy_governance_store.json` | **Tier 3 (`T3` Blocked by §3.3 Write Scope)** -> **`NOT_TESTED`** |

### Discovery Targets Check (§5)

- `server/services/TelemetryIngestionPipeline.ts` (`382` L): Present. Cloud/ITSM connector poller & webhook receiver storing observations in volatile `Map` (`observationsStore`) and delegating evidence to `CryptographicWormLedger`.
- `server/services/ContinuousComplianceEngine.ts` (`606` L): Present (`src/services/compliance/ContinuousComplianceEngine.ts` also exists). Polls evaluations & persists to local JSON `data/continuous_compliance_db.json`.
- `server/services/EnterpriseAuditService.ts` (`517` L): Present. SHA-256 hash chain + outbox; uses pluggable `AuditLedgerPort` wired by `server/services/audit/registerDurableAudit.ts` at server startup (defaults to `NO_LEDGER` if unregistered).
- `server/services/CryptographicWormLedger.ts` (`258` L): Present. Merkle tree hash chain in **`private blocks: WormBlock[] = []` (RAM-only; resets to genesis block on every process restart)**.

---

## 3. Baseline Execution Summary (`EVD-003`, `EVD-004`, `EVD-005`) (`[FACT]`)

Executed cleanly in `docs/assurance/ai-guardian-iso42001/runs/p0-baseline/`:
- **Root TypeScript (`tsc --noEmit`):** **`PASS`** (`exit 0`, `116,160 ms`, `0` errors).
- **Extension TypeScript (`extension` `tsc --noEmit`):** **`PASS`** (`exit 0`, `6,561 ms`, `0` errors).
- **Vite Build (`--outDir .../alt-dist`):** **`PASS`** (`exit 0`, `59,572 ms`, `4,409` modules transformed; live `dist/` untouched).
- **ESLint:** **`NOT_TESTED`** (no ESLint binary/config in `package.json`; `"lint"` is aliased to `tsc --noEmit`).
- **Vitest UI/Unit Suite (`vitest run --reporter=json`):** **`PASS`** (`exit 0`, `15,746 ms`, `14` test files / `29 / 29` tests passed; code coverage `--coverage` not configured/installed, so line/branch % = `NOT_MEASURED`).
- **Existing Tsx Suites Executed (`38` scripts = `1` validation + `37` security/functional suites):**
  - **`28` Tsx Suites + `validateOnboarding.ts` + `tsc` + `vite` + `vitest` = `32 PASS`** (`9/9` extension mock-DOM suites, containment/privacy/crypto/activation-lock suites, `tenant-db-guard` `28/28`, `auth-security-hardening` `14/14`, `gemini-adapter`).
  - **`3 BLOCKED_BY_ENVIRONMENT` + `4` Loopback `FAIL` (`connect EACCES 127.0.0.1` / `fetch failed`):** `ws2-tenant-isolation`, `api-auth-policy`, `tenant-records`, `isolation-ai-paths`, `tenant-stream-isolation`, `persistence-tenant-isolation`, and `iso42001-compliance-revalidation` (passed tests `1–62` in-process, blocked on Express HTTP bind/fetch in Suite 10 `63–73`!).
  - **`3` Deterministic Failures:**
    1. `tests/rbac-authorization.test.ts` (**Code Defect, `46/47`**, `exit 1`): `getEffectivePermissions()` in `src/utils/rbacFrontend.ts:426` merges `roleDefaults`, leaking privileged UI keys to server-restricted tokens (`AIG-FND-009`).
    2. `tests/ai-guardian/device-enrollment-integration.test.ts` (**Test Defect**, `exit 1`): functional checks pass (`22/22`), fails on stale hardcoded `EXPECTED_AUTH_DB_HASH = '995c0230...'` vs unmodified `data/skanda.sqlite` `c4712d8d...`.
    3. `tests/ai-guardian/telemetry-policy-integration.test.ts` (**Test Defect**, `exit 1`): same stale hardcoded SQLite hash assertion (`AIG-FND-020`).
  - *Note on `data/` side-effects:* Running `auth-security-hardening.test.ts` / SQLite inspection modified `data/auth_store.json` and `data/skanda.sqlite-shm` timestamps/bytes (`data/skanda.sqlite` core DB unchanged). Those auth-store mutating scripts will be isolated for remainder of assessment.

---

## 4. Module Inventories — Coverage Denominators (§5 & §15) (`[FACT]`)

### 4.1 Module 1 — AI Guardian (`WT_ONLY` Prototype + Platform Boundary)

| Surface | Verified Denominator & Contents |
|---|---|
| **API Endpoints (`16` total across `3` routers)** | `deviceRouter` (`/api/v1/ai-guardian/device`): `11` (`POST /enroll/initiate`, `/enroll/claim`, `/enroll/begin`, `/enroll/complete`, `/token/renew`, `/heartbeat`; `GET /`, `/:id`; `POST /:id/suspend`, `/:id/reinstate`, `/:id/revoke`).<br>`telemetryRouter` (`/api/v1/ai-guardian/telemetry`): `1` (`POST /events/batch`).<br>`policyRouter` (`/api/v1/ai-guardian/policy`): `4` (`GET /current`, `/status`, `/manifest`; `POST /acknowledge`). |
| **Backend Services (`23` files under `server/services/aiGuardian/**`)** | `activationLock.ts`, `SchemaPresenceGuard.ts`, `crypto/KeyProvider.ts`, `device/{cryptoUtils,enrollmentService,heartbeatService,schemaPresenceGuard,tokenService,types}.ts`, `payloadPrivacy.ts`, `persistence/AiGuardianPersistenceService.ts`, `policy/{compiler,policyService,schemaPresenceGuard,signingService,trustManifestService,types}.ts`, `telemetry/{deduplicationService,ingestionService,privacyGuard,schemaPresenceGuard,types}.ts`, `telemetryContainment.ts`. |
| **Browser Extension (`33` source/test source files in `extension/`)** | WXT MV3 `background.ts`, `content.ts`, `options/{index.html,main.ts}`; `6` platform configs in `PLATFORM_REGISTRY` (`chatgpt`, `claude`, `gemini`, `copilot`, `perplexity` baseline; `deepseek` optional); `5` DOM adapters; `detectors.ts`, `documents.ts`, `deviceKey.ts`, `destinations.ts`, `policy/{baselinePolicy,client,lifecycle,manifestManager,signatureVerifier,store}`, `telemetry/{client,outbox}`, `storage/db.ts`, `ui/noticeHost.ts`. |
| **Database Tables (`15` proposed across `018`–`021`; `0` active in `server/db/migrations/`)** | `018`: `aig_activation_gates`, `aig_tenant_persistence`, `aig_provenance_audit_ledger`. `019`: `aig_webhook_credentials`, `aig_webhook_nonces`. `020`: `aig_device_registry`, `aig_enrollment_requests`, `aig_enrollment_challenges`, `aig_device_dpop_replays`, `aig_device_signing_keys`. `021`: `aig_telemetry_events`, `aig_telemetry_deduplication`, `aig_policy_packages`, `aig_policy_trust_manifest`, `aig_policy_acknowledgments`. |
| **Frontend Screens (`1` landing card + `1` demo sentinel; `0` AIG admin workspace)** | `LandingPage.tsx` / `landingContent.ts`; `FEATGenAIRiskSentinel.tsx` (`src/components/mas/realtime/` — gated behind `isDemoModeEnabled()`, renders placeholder "not available" notice by default). |
| **Background Jobs / Events / Permissions** | `1` MV3 `chrome.alarms` (`aig_health_sync_alarm`, local buffer only); `0` server AIG background workers/TTL jobs; `8` `ActivationLockGuard` capabilities (default `LOCKED`); `0` `aig.*` RBAC permissions in `server/rbac/permissions.ts` (`deviceRoutes` has zero RBAC checks). |

### 4.2 Module 2 — ISO/IEC 42001 AIMS Module

| Surface | Verified Denominator & Contents |
|---|---|
| **API Endpoints (`17` route handlers / aliases across `iso42001Router` & `iso42001AiRouter`)** | `iso42001Router` (`/api/v1/iso42001`, `/api/iso42001`): `GET /overview`, `GET /ai-systems`, `POST /ai-systems`, `PUT /ai-systems/:id`, `GET /ai-sia`, `POST /ai-sia`, `GET /soa`, `POST /soa/update`, `GET /suppliers`, `GET /audit`, `POST /audit/action`, `GET /telemetry`, `GET /iso42001-telemetry`, `POST /redteam`, `POST /iso42001-redteam`.<br>`iso42001AiRouter` (`/api/v1/ai`, `/api/ai`): `GET /iso42001-telemetry`, `POST /iso42001-redteam` *(shadowed on `/api/ai` before inline stubs at `server.ts:1117,1141`)*. |
| **Backend Entities / Stores (`0` SQL tables; `7` volatile RAM `Map`s)** | `0` tables in `server/db/migrations/001..017`. `server/iso42001Routes.ts:235-241` holds `tenantAISystems`, `tenantTelemetry`, `tenantRedTeamRuns`, `tenantAuditRecords`, `tenantAISIARecords`, `tenantSoARecords`, `tenantClauseRecords` strictly in process memory (`tenant_skanda` demo seeded). |
| **Frontend Screens (`8` components across two UI trees; `1` active entry)** | **Mounted at runtime (`ComplianceWorkspace.tsx:510`):** `ISO42001EnterpriseHub.tsx` (`10` tabs: `command_center`, `clauses`, `inventory`, `risk`, `aisia`, `soa`, `suppliers`, `telemetry_redteam`, `audit_management`, `attestation_pack`) hosting `AISIAAssessmentWizard.tsx`, `ISO42001SoAGenerator.tsx`, `ThirdPartyAISupplierDueDiligence.tsx`.<br>**Orphaned/unmounted legacy imports (`ComplianceWorkspace.tsx:76-78`):** `ISO42001DashboardModule.tsx`, `ISO42001WorkbenchModule.tsx`, `ISO42001ScopingModule.tsx`, plus `ISO42001ReportingModule.tsx`. |
| **Frontend Service / Data (`3` files)** | `src/services/iso42001Service.ts` (`localStorage` prefix `'skanda_iso42001_'` — un-tenant-keyed), `src/data/iso42001MasterData.ts` (`7` Clauses `4–10`, `27` subclauses, `38` Annex A controls), `src/data/iso42001ExtendedMasterData.ts`, `server/services/onboarding/questionnaire/packs/framework/iso42001Pack.ts`. |
| **Permissions (`6` canonical IDs in `server/rbac/permissions.ts:140-148`)** | `ai_governance.read`, `ai_governance.manage`, `ai_system.manage`, `ai_sia.approve`, `ai_soa.manage`, `ai_assistant.use` (plus frontend routes `iso42001`, `iso42001_dashboard`, `iso42001_workbench`, `iso42001_scoping`, `iso42001_reporting`). |
| **Jobs / Events** | `0` ISO/IEC 42001 background jobs, `0` DomainEventBus subscribers/publishers, `0` Outbox links. |
