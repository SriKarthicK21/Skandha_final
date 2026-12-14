# SKANDA AI GUARDIAN — Baseline Record

| Field | Value |
|---|---|
| Document ID | SKD-AIG-PR-GOV-001 |
| Programme ID | SKD-AIG-PROD-001 |
| Execution Reference | SKD-AIG-EXEC-001 (Directive v2.0) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 (IST) |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`eaa2b34d`) |
| Active Branch | `ai-guardian/gate-3b` |
| Product Displayed Status | `ROADMAP / IN DEVELOPMENT` (must NOT be changed) |
| Language | British English (code identifiers and official standard names unchanged) |

## Label Legend
- **FACT** — Verified directly from code, configuration, schema, git object, or executed test output with `EVD-nnn`.
- **ASSUMPTION** — Unverified premise logged as `ASM-nn`.
- **RECOMMENDATION** — Proposed engineering, architecture, security, or product action.
- **UNVERIFIED CLAIM** — Statement found in UI or prior documentation not backed by verified end-to-end execution.

---

## 1. Repository & Working Tree State at Audit Start

- **FACT (`EVD-001`, `EVD-002`, `EVD-003`):** Git baseline `HEAD` is `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b`. `git status --porcelain` at Stage A contains **438** dirty/untracked lines, including **156** tracked diff entries against `HEAD` (`evidence/git_diff_head_stage_a.txt`).
- **FACT (`EVD-004`):** Concurrent programme files under `docs/ssdf/**` comprise **9** pre-existing untracked files at Stage A start. Per Directive §2.3, `docs/ssdf/**` and all **317** pre-existing files under `docs/ai-guardian/**` (outside `docs/ai-guardian/production-readiness/**`) are strictly untouched during this audit.
- **FACT (`EVD-005`):** Shared runtime lockfile & local server state: `task-18010` (`node ./node_modules/tsx/dist/cli.mjs server.ts`) is already running on port `3000` prior to audit start and is not stopped, modified, or queried as a shared runtime under T3 rules.
- **FACT (`EVD-003`, `EVD-006`):** Critical baseline vs working-tree split discovered at Stage A:
  - **Committed at `HEAD eaa2b34d` (`HEAD+WT`):** Contains `docs/ai-guardian/00-decision-log.md` through `12-gate-3b-closeout.md` (13 files), `docs/ai-guardian/adr/ADR-001` through `ADR-009` (9 files), **7** baseline test files in `tests/ai-guardian/*.test.ts`, shared platform files (`server.ts`, `server/lib/tenantGuard.ts`, `server/rbac/permissions.ts`, `server/middleware/{authMiddleware,aiAccess}.ts`, `server/services/{EnterpriseAuditService,EnterpriseSecretsManager,OutboxBrokerService,CapaLifecycleEngine,SecureEvidencePipelineService,TelemetryIngestionPipeline,CryptographicWormLedger}.ts`, `server/services/audit/{DurableAuditLedger,registerDurableAudit}.ts`, `server/db/migrations/001..012`), and shared live monitoring/telemetry routers (`server/liveMonitoringRoutes.ts`, `server/telemetryMonitoringRoutes.ts`, `server/ztnaRoutes.ts`).
  - **Uncommitted Working Tree Only (`WT_ONLY` / modified `M` vs `HEAD eaa2b34d`):** Nearly all runtime AI Guardian implementation artefacts exist **only in the dirty working tree** and are **NOT committed** at `HEAD eaa2b34d`:
    - `extension/**` (entire WXT Chrome MV3 extension package, adapters, detectors, policy sync, telemetry outbox, 9 test files — `WT_ONLY`)
    - `server/services/aiGuardian/**` (device enrolment, heartbeat, tokenService, policy signing/compiler, telemetry ingestion/dedup/privacyGuard, `activationLock.ts`, `payloadPrivacy.ts`, `telemetryContainment.ts`, `AiGuardianPersistenceService.ts` — `WT_ONLY`)
    - `server/routes/{deviceRoutes,telemetryRoutes,policyRoutes}.ts` & `server/middleware/{deviceAuthMiddleware,telemetryValidationMiddleware}.ts` (`WT_ONLY`), mounted in dirty `server.ts` lines 392–398 (absent in `HEAD eaa2b34d:server.ts`)
    - `server/services/ai/gateway/OutboundDataProtection.ts`, `server/services/ai/secrets/RedactionScrubber.ts`, `server/lib/persistenceKeyGuard.ts` (`WT_ONLY`)
    - `src/components/landing/landingContent.ts` (`WT_ONLY` — hosts `CLM-015` landing claims `CLM-01`–`CLM-04`; modified relative to `HEAD` `LandingPage.tsx`)
    - `docs/ai-guardian/proposed-migrations/018..021*.sql` (`WT_ONLY` — stored under `docs/ai-guardian/proposed-migrations/`, **NOT** in `server/db/migrations/`)
    - **14** additional `WT_ONLY` test files in `tests/ai-guardian/*` (`ws1..ws7`, `device-enrollment-integration`, `local-e2e-simulation`, `persistence-tenant-isolation`, `telemetry-policy-integration`, `telemetry-privacy-redteam`, `characterization-inc2-shared`, `aig-dlp-1-regression-all.ts`)
    - `.ws2-scan.mjs`, `.ws2-scan2.mjs` (`A` staged in index), `scratch/cf-phase-0-1-worktree/`, `scratch/stage-1-worktree/`.

> [!IMPORTANT]
> Per Directive §2.3, this audit distinguishes **Committed Baseline (`HEAD eaa2b34d`)** from **Uncommitted Working Tree (`WT_ONLY` / `M`)** across every architecture inventory, claim check, domain assessment, maturity rating, and implementation percentage.

---

## 2. Shared Platform Baseline Verification (`HEAD eaa2b34d` + Relevant Working-Tree Deltas)

| Platform Pillar | Verified Paths at `HEAD eaa2b34d` (plus WT note if modified) | Key Verified Properties (`FACT`) | Evidence |
|---|---|---|---|
| **Stack & Build** | `package.json`, `tsconfig.json`, `vitest.config.ts` (all `M` in WT) | React `^19.0.1`, Vite `^6.2.3`, TypeScript `~5.8.2` (`strict: false`), Express `^4.21.2`, `pg ^8.23.0`, `jszip ^3.10.1` (`3.10.2` installed), `vitest ^3.2.7`, `tsx ^4.21.0`. Zero Python/ESLint binaries; zero `.github/workflows/`. `WT` adds `ai-context-and-docx-tenant.test.ts` and `persistence-tenant-isolation.test.ts` to `npm run test:ai-guardian`. | `EVD-001`, `EVD-006` |
| **Auth & Sessions** | `server/middleware/authMiddleware.ts` (`M`), `server/middleware/aiAccess.ts` (`M`), `server.ts` (`M`) | JWT HMAC-SHA256; requires `JWT_SECRET >= 32` chars in production; fail-closed `authenticateTenant` & `authenticateAiTenant`. At `HEAD`, `enforceAuth = SKANDA_ENFORCE_AUTH === '1' \|\| (NODE_ENV==='production' && !=='0')`; `WT` adds `server/lib/apiAuthPolicy.ts` (`WT_ONLY`). | `EVD-006`, `EVD-007` |
| **RBAC / SoD** | `server/rbac/permissions.ts` (`M`), `server/middleware/rbacMiddleware.ts` (`M`) | 7 canonical `ROLES`: `SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER`. Role permissions checked server-side. | `EVD-008` |
| **Multi-Tenant DB & RLS** | `server/lib/tenantGuard.ts` (`M`), `server/lib/DbConnector.ts` (`HEAD+WT`), `server/db/migrations/001..012` (`HEAD+WT`), `013..017` (`WT_ONLY`), `server/db/sqliteManager.ts` (`M`) | `withTenantScope` sets `app.tenant_id` & `app.current_tenant_id` via `set_config(..., true)` per transaction; SQLite/JSON dev mode has NO RLS (must be blocked in prod). Migrations `002, 006..008, 013..015, 017` set `FORCE ROW LEVEL SECURITY` (`003, 004` omit `FORCE`); **proposed AIG migrations `018..021` are NOT in `server/db/migrations/`**. | `EVD-003`, `EVD-009` |
| **Secrets Management** | `server/services/EnterpriseSecretsManager.ts` (`M`) | Existing secrets manager at `HEAD`; needs Stage B/C inspection for AIG HMAC/Ed25519 key storage vs `server/services/aiGuardian/crypto/KeyProvider.ts`. | `EVD-010` |
| **Audit / WORM Ledger** | `server/services/EnterpriseAuditService.ts` (`M`), `server/services/audit/DurableAuditLedger.ts`, `server/services/audit/registerDurableAudit.ts`, `server/services/CryptographicWormLedger.ts` (`HEAD+WT`) | `CryptographicWormLedger` maintains RFC 6962 SHA-256 Merkle blocks **in memory**; durable append-only audit registered via `registerDurableAudit.ts`. | `EVD-010` |
| **Outbox & Jobs** | `server/services/OutboxBrokerService.ts`, `server/db/migrations/001_canonical_schema.sql`, `002_rls_policies.sql`, `server/services/ztna/ZtnaBackgroundJobs.ts` (`M`) | `outbox_events` table exists in PostgreSQL `001/002`; ZTNA background jobs run in-process. | `EVD-010` |
| **CAPA, Workflow & Notifications** | `server/services/CapaLifecycleEngine.ts`, `src/services/canonical/WorkflowService.ts`, `src/services/brandguard/brandguardNotificationService.ts` | Platform CAPA/Findings engine and workflow state machine exist at `HEAD`. | `EVD-010` |
| **Evidence & AI Gateway** | `server/services/SecureEvidenceService.ts`, `SecureEvidencePipelineService.ts`, `server/services/ai/gateway/*` (`WT_ONLY`?), `server/geminiAiChatRoutes.ts` (`HEAD+WT`) | Gateway components (`ModelRegistry.ts`, `OutboundDataProtection.ts`) must be checked in Stage B for `HEAD` vs `WT_ONLY` presence and AIG wiring. | `EVD-006`, `EVD-010` |

---

## 3. Existing Documentation Inventory (`docs/ai-guardian/`, Preserved Untouched)
- **FACT (`EVD-004`):** `docs/ai-guardian/` contains **317** pre-existing files across:
  - Committed (`HEAD+WT`, 22 files): `00-decision-log.md`..`12-gate-3b-closeout.md` (13) + `adr/ADR-001`..`009` (9).
  - Uncommitted (`WT_ONLY`, 295 files): `aig-dlp-0/`, `aig-dlp-0.1/`, `aig-dlp-1/`, `aig-dlp-1.1/`, `assurance/`, `dlp/`, `extension-backend/`, `extension-hardening/`, `extension-integration/`, `proposed-migrations/`, `rtm/`, `telemetry-policy/`, `P0_1_RECOVERY_AND_CLOSURE/`, `P0_2_GOVERNANCE_DECISION_PACK/`, `P0_3_INDEPENDENT_ASSURANCE/`, `PROD_001/`, `SECURITY_CONTAINMENT_SC01*`, `EXT_PROD_*`, plus root design markdowns.
- All 317 prior files are treated solely as **unverified prior documentation (`UNVERIFIED CLAIM`)** until confirmed by `HEAD`/`WT` code & executed T2 test evidence. None will be modified.

---

## Revision History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0 | 2026-12-02 | Integrated Senior Review Panel (AI Audit Executor) | Initial Stage A baseline commit, dirty working-tree delta, shared dependencies, and concurrent path record. |
