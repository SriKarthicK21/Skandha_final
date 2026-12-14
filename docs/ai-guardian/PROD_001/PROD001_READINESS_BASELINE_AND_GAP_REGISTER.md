# SKANDA AI GUARDIAN — PRODUCTION READINESS & RELEASE ENGINEERING (PROD-001)
## PHASES 1 & 2: READINESS BASELINE, GAP REGISTER & RELEASE GATE LEDGER

**Document Identifier:** `SKD-AIG-PROD001-DOC-002`  
**Programme:** Skanda AI Guardian (`SKANDA-AIG-PROD-001`)  
**Parent Directive:** `SKANDA-AIG-PROD-001 – DIRECTIVE (v2)` (§1, §2, §4–§10)  
**Operating Mode:** `MODE D (Assessment & Governance Only)` | **Gate 0 Path:** `PATH B (BLOCKED_NO_AUTHORIZATION)`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Assessor Role:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Premises Audit (`PROD-PR-01` to `PROD-PR-09`)

Each programme premise was tested directly against the repository filesystem, database state, running configuration, and predecessor governance records:

| Premise | Subject | Verdict | Direct Empirical Evidence |
| :--- | :--- | :---: | :--- |
| **`PROD-PR-01`** | HR01 / SC01 / P0.3 record integrity & hash parity | **`VERIFIED`** | All inspected digests (`SC01_AUTHORIZATION_VERIFICATION.md`, `HUMAN_DECISION_EVIDENCE_REGISTER.md`, `server/rbac/permissions.ts`, middlewares, `src/utils/rbacFrontend.ts`, `data/skanda.sqlite`) match `HR01` with `NO_DELTA`. |
| **`PROD-PR-02`** | `P03-F-001` unknown-role privilege escalation remains unremediated | **`VERIFIED` (DEFECT OPEN)** | `server/rbac/permissions.ts:636-637` retains `default: return ROLES.GRC_ANALYST;` in `mapLegacyRoleToCanonical`. Additionally, `tests/aig-p01-rbac-containment.test.ts:26,149-158` imports `mapLegacyRoleToCanonical` without calling it (testing only `getDefaultPermissionsForRole`), masking this defect. |
| **`PROD-PR-03`** | Assertion of Azure PostgreSQL production DB vs actual runtime | **`CONTRADICTED`** | `server/db/sqliteManager.ts` operates SQLite (`better-sqlite3` / `node:sqlite`) with 5 PRAGMAs (`journal_mode`, `synchronous`, `foreign_keys`, `busy_timeout`, `cache_size`). `server/db/migrations/` holds `001`–`016`; AI Guardian DDL `018`–`021` sits unapplied in `docs/ai-guardian/proposed-migrations/` (`017` unallocated). Zero production PostgreSQL database is deployed. |
| **`PROD-PR-04`** | Assertion of approved Azure architecture & IaC baseline | **`CONTRADICTED`** | All 9 ADRs (`docs/ai-guardian/adr/ADR-001` through `ADR-009`) have `Status: Proposed` (`ADR-005` blocked on provider confirmation D9; `ADR-007` provider deliberately unselected). Root `.github/`, `infra/`, `terraform/`, `bicep/`, `Dockerfile`, and `docker-compose.yml` are all absent. |
| **`PROD-PR-05`** | Cloud environments (Dev / Integration / Staging / Prod) exist | **`CONTRADICTED`** | Only local development execution (`npm run dev` / `tsx server.ts`) exists on the host. Zero remote Dev, Integration, Staging, or Production environments exist. |
| **`PROD-PR-06`** | 7-state policy lifecycle (`DRAFT, IN_REVIEW, APPROVED, ACTIVE, SUPERSEDED, REVOKED, ARCHIVED`) | **`VERIFIED`** | Implemented in backend types `server/services/aiGuardian/policy/types.ts:25-32` (`PolicyState`), transition logic `policyService.ts:140` (`APPROVED`), and DDL `docs/ai-guardian/proposed-migrations/021_ai_guardian_telemetry_policy_sync.sql:67` (`CHECK` constraint across all 7 states). Extension `PolicyValidityState` (`extension/lib/policy/types.ts:57-60`) models endpoint freshness (`FRESH_ACTIVE`, `GRACE_PERIOD`, `EXPIRED_STALE`, `CORRUPTED`). |
| **`PROD-PR-07`** | Governance freeze, dependency roadmap, Stage G, & INC4 record hashes | **`VERIFIED`** | All eight governing docs verified present on disk with SHA-256 recorded in `EVIDENCE_MANIFEST.md`. Note: `CAPABILITY_AUTHORIZATION_FREEZE.md:93` summary line states `CAPABILITIES BLOCKED : 6` while parenthetically listing 7 IDs (`AIG-CAP-01, 02, 03, 04, 07, 19, 22`) and `17` `DESIGN_ONLY` across 23 total rows (actual row tally: 7 `BLOCKED`, 16 `DESIGN_ONLY`). |
| **`PROD-PR-08`** | Public landing page badge & authenticated AI Guardian admin console state | **`VERIFIED`** | `src/components/landing/landingContent.ts:399-409` displays `'SKANDA AI Guardian'` with `badge: 'Roadmap / In Development'` (`badgeColor: 'amber'`, `claimId: 'CLM-015'`). Zero authenticated AI Guardian management views or routes exist in `src/App.tsx` or `src/components/`. |
| **`PROD-PR-09`** | Output path `docs/ai-guardian/PROD_001/` absent prior to run | **`VERIFIED`** | `Test-Path docs/ai-guardian/PROD_001` returned `False` prior to document creation. |

---

## 2. Workstreams A–I Baseline Inventory & Readiness Gap Register

Readiness evidence is classified strictly on the **Evidence Ladder**:
1. **Verified in Runtime / External Environment** (`V-ENV`)
2. **Verified in Disposable Test / Rehearsal** (`V-TEST`)
3. **Code Present — Mocked / In-Memory / Unapplied** (`CODE-STAGE`)
4. **Specification / Proposal Only** (`SPEC-ONLY`)
5. **Missing / Blocked** (`GAP`)

### Workstream A — Browser Extension Client, DLP Engine & Adapters
- **Inventory (`extension/`, 46 files):** WXT MV3 manifest (`extension/wxt.config.ts`) declares minimal permissions (`['storage', 'alarms']`), scoped `host_permissions` driven by `PLATFORM_REGISTRY` (`extension/lib/registry/platforms.ts`), and strict CSP (`script-src 'self' 'wasm-unsafe-eval'; object-src 'self'`). Modules present: DOM notice host (`ui/noticeHost.ts`), client DLP detectors (`detectors.ts`), document/privacy classifiers (`documents.ts`, `privacy/dataClasses.ts`), WebCrypto device identity (`crypto/deviceKey.ts`), enrollment client (`enrollment/client.ts`), policy JWS verifier/store (`policy/*`), telemetry outbox (`telemetry/*`), and 5 adapters (`chatgpt.ts`, `claude.ts`, `copilot.ts`, `gemini.ts`, `perplexity.ts`). `npx tsx --test extension/tests/*.test.ts` passed **45/45** tests.
- **Evidence State:** `V-TEST` (Node mocks) / `CODE-STAGE`
- **Critical Gaps:**
  1. `PLATFORM_REGISTRY` (`platforms.ts:88-97`) registers `deepseek` (`OPTIONAL`, `deepseek-adapter`), whereas `extension/lib/adapters/index.ts:21-27` maps only 5 adapters (`getAdapterForPlatform('deepseek')` returns `null`).
  2. Microsoft Copilot adapter (`platforms.ts:73`) explicitly covers consumer web chat only; M365 Office embedded surfaces & Edge sidebar are unreachable.
  3. **Test Realism Audit (§4.2):** `extension/tests/adapters.test.ts` runs against `MockElement` in Node.js; `enrollmentClient.test.ts` uses synthetic HTTP/mock flows; zero live Chromium extension load tests, MV3 service-worker hibernation tests, DOM mutation tests against live AI provider UIs, or real attachment WebWorker binary parsers (`pdfjs`/`docx` isolation) exist.
  4. Zero Chrome Web Store / Edge Add-ons packaging, enterprise ADMX/GPO/Intune `managed_schema.json` deployment validation, or store review readiness.

### Workstream B — Backend Device/Policy/Telemetry Gateways, Auth & Core RBAC
- **Inventory:** Express routers `server/routes/deviceRoutes.ts`, `policyRoutes.ts`, `telemetryRoutes.ts` mounted in `server.ts:382,385,388` behind `ActivationLockGuard` (`HTTP 423`), schema presence guards (`HTTP 503`), `deviceAuthMiddleware.ts`, and `telemetryValidationMiddleware.ts`. `npm run test:ai-guardian` passed across all **8 suites** (`iso42001-title-consistency`, `no-fabricated-enforcement`, `no-ai-content-in-logs`, `isolation-ai-paths` 20/20, `tenant-db-guard` 28/28, `tenant-stream-isolation` 31/31, `ai-context-and-docx-tenant` 25/25, `persistence-tenant-isolation` 13/13); `ws1`–`ws7` (`ws1-telemetry-containment` 12/12, `ws1-webhook-security` 15/15, `ws2-tenant-isolation` 9/9, `ws3-cryptographic-architecture` 12/12, `ws4-payload-privacy` 4/4, `ws5-persistence-cache` 11/11, `ws6-database-rehearsal` 6/6, `ws7-activation-lock` 6/6) passed on disposable/in-memory stores.
- **Evidence State:** `V-TEST` (disposable/mocked) / **BLOCKED BY `P03-F-001`**
- **Critical Gaps:**
  1. **`P03-F-001` Unremediated:** `server/rbac/permissions.ts:636-637` falls back to `ROLES.GRC_ANALYST` on unknown role strings. Masked by `tests/aig-p01-rbac-containment.test.ts` (imports `mapLegacyRoleToCanonical` without invoking it).
  2. **Test-Baseline Drift:** `tests/ai-guardian/device-enrollment-integration.test.ts:51-52` and `telemetry-policy-integration.test.ts:58-59` fail out-of-the-box against current workspace state because they hardcode a stale `data/skanda.sqlite` SHA-256 (`995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`) vs current authoritative digest (`BB650343...`).
  3. **In-Memory Activation Fallback:** `ActivationLockGuard.stateStore` (`activationLock.ts:78`) uses an in-memory `Map` unless explicit SQLite DB handle is injected via `setDatabaseConnection()`; multi-instance distributed coordination in PostgreSQL is unimplemented. `ws7-activation-lock.test.ts` reports `"all 7 governed capabilities"` while `ALL_GOVERNED_CAPABILITIES` contains **8** capabilities.

### Workstream C — Cryptographic Trust, Cloud KMS, & DPoP Binding
- **Inventory:** `server/services/aiGuardian/crypto/KeyProvider.ts`, `device/tokenService.ts`, `policy/signingService.ts`, `policy/trustManifestService.ts`.
- **Evidence State:** `CODE-STAGE` / **BLOCKED (`AIG-DEC-004`, `AIG-GATE-03`)**
- **Critical Gaps:**
  1. `LocalDevelopmentKmsProvider` fails closed in production (`KeyProvider.ts:98-102`), while `AzureKeyVaultCandidateProvider` (`KeyProvider.ts:179-244`) is explicitly a **Mock/Contract Adapter** returning `akv-wrap:<hex>` with zero `@azure/keyvault-keys` SDK calls, zero hardware-backed signing, and no AWS KMS implementation.
  2. `DeviceTokenService` (`tokenService.ts:32-100`) uses an ephemeral in-memory `LocalKeyProvider` (`skanda-dev-signer-*`) generating a volatile P-256 key per process restart and explicitly throwing `PRODUCTION_KEY_PROVISIONING_LOCKED` in `PRODUCTION`.
  3. `tokenService.ts:20` uses an in-memory `memoryReplayCache` fallback for RFC 9449 DPoP `jti` nonces when DB tables are absent (unsafe across horizontally scaled API replicas).
  4. Root Trust Manifest key ceremony, HSM/FIPS 140-2/3 attestation, JWKS/manifest revocation distribution SLA, and automated key rotation remain unexecuted (`ADR-004` & `ADR-005` are `Proposed`).

### Workstream D — Policy Compilation, 7-State Lifecycle & Trust Sync
- **Inventory:** `PolicyService`, `PolicyCompiler`, `PolicySigningService` (ES256 raw P1363 JWS), `TrustManifestService`, extension `ExtensionPolicyLifecycle`, `ExtensionSignatureVerifier`, `ExtensionPolicyStore`, proposed migration `021`.
- **Evidence State:** `CODE-STAGE`
- **Critical Gaps:**
  1. Proposed migration `021_ai_guardian_telemetry_policy_sync.sql` is unapplied in runtime DBs.
  2. Signing (`PolicySigningService.signPolicyPayload`) takes raw `privateKeyPem` in-process rather than delegating to a cloud KMS/HSM asymmetric signing API.
  3. No HTTP admin CRUD routes or authenticated UI exist to author, submit (`IN_REVIEW`), SoD-approve (`APPROVED`), publish (`ACTIVE`), revoke (`REVOKED`), or inspect endpoint acknowledgment receipts (`aig_policy_acknowledgments`).

### Workstream E — Telemetry Ingestion, Privacy Boundary & RTM Integration
- **Inventory:** `TelemetryIngestionService` (savepoints + `TelemetryPrivacyGuard` + `TelemetryDeduplicationService`), `telemetryValidationMiddleware.ts`, `payloadPrivacy.ts`, `telemetryContainment.ts` (`shouldStartSyntheticTelemetry`).
- **Evidence State:** `CODE-STAGE` / `SPEC-ONLY` (Stage G v2)
- **Critical Gaps:**
  1. All telemetry endpoints fail closed at runtime (`HTTP 423` Activation Lock / `HTTP 503` unapplied `021` schema).
  2. `TelemetryIngestionService` currently relies on SQLite-specific `SAVEPOINT` / `ROLLBACK TO SAVEPOINT` syntax (`ingestionService.ts:46-52`), incompatible with PostgreSQL transaction management patterns unless adapted.
  3. Stage G telemetry v2 schema (`023_ai_guardian_stage_g_schema_v2.sql` / `aig_telemetry_events_v2`) does not exist on disk (`STAGE_G_IMPLEMENTATION_ENTRY_GATE_REPORT.md` §3.1 Premise c confirmed `CONTRADICTED`).
  4. Endpoint hardware attestation defaults to untrusted `'SOFTWARE_KEY'`; RTM dashboard integration (`aig_telemetry_events` -> SOC alerts / GRC risk linkage) is unbuilt (`SPEC-ONLY`).

### Workstream F — Persistence, Migration Sequencing & SQLite-to-PostgreSQL Assessment (§2.4)
- **Inventory:** Runtime engine uses `server/db/sqliteManager.ts` (PRAGMA `journal_mode`, `synchronous`, `foreign_keys`, `busy_timeout`, `cache_size`) across `server/db/migrations/001..016`. `docs/ai-guardian/proposed-migrations/` holds `018`–`021` (and `rollback/`).
- **Evidence State:** `SPEC-ONLY` / **MAJOR ARCHITECTURAL GAP**
- **SQLite-to-PostgreSQL Migration Assessment:**
  1. **Discovery & Numbering Gap:** Applied migrations stop at `016`. Number `017` is unallocated, while AI Guardian proposals start at `018` (`018`–`021`) outside the active migration runner path. Predecessor roadmap §2.1 documented a migration-order inversion vs security dependencies.
  2. **Dialect & Isolation Rewrite Required:** Proposed DDL (`018`–`021`) uses SQLite syntax (`TEXT`, `INTEGER`, `REAL`, `datetime('now')`) and services use `db.prepare().get/all/run` + `SAVEPOINT` + PRAGMA health checks. Moving to PostgreSQL requires converting schemas to PG types (`TIMESTAMPTZ`, `JSONB`, `UUID`/`VARCHAR`), parameterized `pg` queries, PostgreSQL RLS policies bound via `withTenantScope` (`SET LOCAL app.tenant_id`), connection pooling (`pg.Pool`), HA/PITR backups, and zero-downtime migration rehearsal before any production cutover.
  3. **ADR Block:** `ADR-001` (System of record & RLS) remains `Proposed`.

### Workstream G — Enterprise Admin Console & Landing Badge Governance (§7)
- **Inventory:** Public landing section `src/components/landing/landingContent.ts:399-409` (`'SKANDA AI Guardian'`, `badge: 'Roadmap / In Development'`, `badgeColor: 'amber'`). Zero authenticated UI components exist in `src/` for AI Guardian device fleet, policy editor, approvals, incident triage, or remote kill-switch.
- **Evidence State:** `GAP` (Admin UI) / `V-TEST` (Public badge honesty)
- **Badge Governance Rule:** Because **0** capabilities are authorized, **0** cloud environments exist, and Gates `G1..G12` are unmet/blocked, the public badge `'Roadmap / In Development'` **MUST remain unchanged**. Reclassification to Beta/GA requires explicit owner authorization plus verified closure of `G1..G12`.

### Workstream H — Infrastructure, CI/CD, Observability & SRE Operations
- **Inventory:** Root `.env.example` (21 configuration variables focused on AI keys, DB selection `SKANDA_DB_TYPE` / `PG*` / `MYSQL_*` / `SQLITE_DB_PATH`, `PORT`). Zero files in `.github/`, `infra/`, `terraform/`, `bicep/`, `Dockerfile`, `docker-compose.yml`.
- **Evidence State:** `GAP`
- **Critical Gaps:** No IaC modules, no container images/SBOM/vulnerability scanning, no CI test pipeline executing AI Guardian + extension + PostgreSQL integration checks, no structured OpenTelemetry/metrics/SIEM pipelines, no disaster recovery / RTO / RPO drills, no verified load baseline (Stage G `500 EPS` remains an unverified hypothesis).

### Workstream I — Compliance, Legal, Workplace Privacy & Third-Party Assurance
- **Inventory:** Governance registers in `docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/`, `P0_3_INDEPENDENT_ASSURANCE/`, `dlp/`, `SECURITY_CONTAINMENT_SC01_HR01/`.
- **Evidence State:** `BLOCKED` / `NOT_PERFORMED`
- **Critical Gaps:** 0 of 9 formal decisions (`AIG-DEC-001..008`, `AIG-GATE-03`) and 0 of 15 INC4 decisions (`DEC-INC4-01..15`) approved; all signatory authorities unassigned; DPIA/TIA, works-council/employee notice charter, independent penetration test, cryptographic ceremony audit, and browser extension store compliance review are unperformed.

---

## 3. Release Gates `G1–G12` Honest Readiness Ledger

Every release gate separates **Evidence Class** (`HUMAN_DECISION`, `EXECUTOR_ENGINEERING`, `THIRD_PARTY_ASSURANCE`, `ENVIRONMENT`) and uses conservative statuses only (`BLOCKED_BY_HUMAN_DECISION`, `NOT_MET`, `NOT_VERIFIABLE`, `NOT_ASSESSABLE`):

| Gate | Release Gate Title | Required Evidence Class(es) | Current Status | Blocking Findings / Missing Prerequisites |
| :---: | :--- | :--- | :---: | :--- |
| **`G1`** | Executive & Governance Authorization Unblock | `HUMAN_DECISION` | **`BLOCKED_BY_HUMAN_DECISION`** | `AIG-DEC-008`, `AIG-DEC-007`, `HA-1..HA-8` uncompleted (`NO_NEW_AUTHORIZATION_EVIDENCE_RECEIVED`). |
| **`G2`** | Critical Platform RBAC Containment (`P03-F-001`) | `HUMAN_DECISION` + `EXECUTOR_ENGINEERING` | **`BLOCKED_BY_HUMAN_DECISION`** | `server/rbac/permissions.ts:636-637` unresolved; regression suite does not invoke `mapLegacyRoleToCanonical`; awaiting `AIG-DEC-007`. |
| **`G3`** | Privacy, DPIA, Retention & Workplace Governance | `HUMAN_DECISION` + `THIRD_PARTY_ASSURANCE` | **`BLOCKED_BY_HUMAN_DECISION`** | `AIG-DEC-001`, `002`, `003`, `006`, `DEC-INC4-14` pending; `AIG-CAP-19` permanently barred. |
| **`G4`** | Approved Enterprise Architecture & ADRs | `HUMAN_DECISION` + `EXECUTOR_ENGINEERING` | **`NOT_MET`** | All 9 ADRs (`ADR-001..009`) remain `Proposed`; no `Approved architecture reference` supplied in Invocation. |
| **`G5`** | Cryptographic Trust, KMS/HSM & Key Ceremony | `HUMAN_DECISION` + `EXECUTOR_ENGINEERING` + `THIRD_PARTY_ASSURANCE` | **`BLOCKED_BY_HUMAN_DECISION`** | `AIG-DEC-004`, `AIG-GATE-03` pending; `KeyProvider` AKV adapter is mock-only; `tokenService` uses volatile local keys. |
| **`G6`** | PostgreSQL System-of-Record, RLS & Schema Cutover | `EXECUTOR_ENGINEERING` + `ENVIRONMENT` | **`NOT_MET`** | Runtime runs SQLite (`001..016`); `017` unallocated; `018..021` unapplied SQLite-syntax drafts; Stage G `023` non-existent; no cloud PG DB. |
| **`G7`** | Browser Extension Hardening, Parity & Packaging | `EXECUTOR_ENGINEERING` | **`NOT_MET`** | Missing `deepseek` adapter vs registry; no attachment WebWorker parser; mock-DOM tests only; no Chrome/Edge browser E2E or GPO/Intune verification. |
| **`G8`** | Backend Gateway, Policy Lifecycle & RTM E2E | `EXECUTOR_ENGINEERING` + `ENVIRONMENT` | **`NOT_MET`** | Distributed DPoP replay store & distributed activation lock unbuilt; no admin console UI (`src/` has landing badge only); integration tests fail stale DB hash check. |
| **`G9`** | Cloud Environments, IaC & CI/CD Pipeline | `EXECUTOR_ENGINEERING` + `ENVIRONMENT` | **`NOT_MET`** | Zero `.github/`, `infra/`, `terraform/`, `bicep/`, `Dockerfile`; Staging and Production environments do not exist. |
| **`G10`** | Observability, Performance & Capacity Targets | `HUMAN_DECISION` + `ENVIRONMENT` + `EXECUTOR_ENGINEERING` | **`NOT_ASSESSABLE`** | `Owner requirements` empty in Invocation (no approved SLA/RTO/RPO/EPS target); zero cloud telemetry stack or load harness. |
| **`G11`** | Independent Penetration Test & Security Assurance | `THIRD_PARTY_ASSURANCE` | **`NOT_VERIFIABLE`** | Zero independent external security assessment, extension store audit, or FIPS KMS ceremony witness log exists. |
| **`G12`** | Controlled Pilot & Activation Lock Disengagement | `HUMAN_DECISION` + `ENVIRONMENT` | **`BLOCKED_BY_HUMAN_DECISION`** | Depends on `G1..G11`; `AIG-DEC-005` (`ActivationLockGuard`) pending; public UI badge remains `Roadmap / In Development`. |

---

## 4. Capability Crosswalk (`AIG-CAP-01..23`)

Reconciled against [CAPABILITY_AUTHORIZATION_FREEZE.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/CAPABILITY_AUTHORIZATION_FREEZE.md):

| Capability ID(s) | Domain / Description | Workstream | Freeze Classification | Code / Test Observation | Effective Permission |
| :--- | :--- | :---: | :---: | :--- | :---: |
| **`AIG-CAP-01, 02, 04, 07..12`** | Core Local DLP, Classification, Interception & Policy Actions | `A`, `D` | `BLOCKED` (`01,02,04,07`) / `DESIGN_ONLY` (`08..12`) | `detectors.ts`, `compiler.ts`, `signingService.ts`, `policyService.ts` coded & unit-tested; gated by `P03-F-001` & `AIG-DEC-008`. | **NO** |
| **`AIG-CAP-03`** | Browser AI Adapters | `A` | `BLOCKED` | 5 adapters coded + `MockElement` tests pass; `deepseek` declared in `PLATFORM_REGISTRY` lacks adapter; M365 Copilot unreachable. | **NO** |
| **`AIG-CAP-05, 06`** | Attachment & Clipboard Deep Inspection | `A` | `DESIGN_ONLY` | Clipboard stub/paste types present in adapters; isolated WebWorker PDF/DOCX inspection unbuilt (`DEC-INC4-04/05/12` provisional). | **NO** |
| **`AIG-CAP-13, 16`** | Privacy-Safe Telemetry & Telemetry Schema v2 | `E`, `F`, `I` | `DESIGN_ONLY` | `privacyGuard.ts`, `ingestionService.ts` savepoint code exists; `021` unapplied; Stage G `023` spec-only; `AIG-DEC-001..003` pending. | **NO** |
| **`AIG-CAP-14`** | Device Enrollment & Management | `B`, `C`, `F` | `DESIGN_ONLY` | `deviceRoutes.ts`, `enrollmentService.ts`, `heartbeatService.ts` locked (`HTTP 423`) + unapplied `020`; volatile local DPoP/key store. | **NO** |
| **`AIG-CAP-15`** | Signed Policy Distribution | `C`, `D` | `DESIGN_ONLY` | `policyRoutes.ts` locked (`HTTP 423`), ES256 JWS + `extension/lib/policy/*` tested locally; lacks cloud KMS signing & admin UI. | **NO** |
| **`AIG-CAP-17, 18, 20`** | Real-Time Monitoring (RTM), Alerting & GRC Incident Sync | `E`, `G`, `H` | `DESIGN_ONLY` | Existing platform RTM runs telemetry separately; AI Guardian admin UI, incident entity (`ADR-003` Proposed), and alert pipelines absent. | **NO** |
| **`AIG-CAP-19`** | Employee Monitoring / Keystroke Surveillance | `I` | **`BLOCKED` (PERMANENT)** | Permanently prohibited by privacy boundary (`EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`). | **NO** |
| **`AIG-CAP-21, 23`** | Enterprise Intune/GPO Deployment & Extension Store Publish | `A`, `H`, `I` | `DESIGN_ONLY` | WXT manifest exists; no managed storage schema/GPO validation, no store submission, out of scope under `PROD-001`. | **NO** |
| **`AIG-CAP-22`** | Production Cryptographic Key Activation (KMS/HSM Unlock) | `C`, `I` | **`BLOCKED`** | `KeyProvider.ts` AKV adapter is mock-only; `tokenService.ts` rejects `PRODUCTION`; key ceremony & `AIG-GATE-03` unexecuted. | **NO** |

---

## 5. Dependency-Ordered Production Readiness Increment Plan

*(Zero fabricated durations, calendar dates, or effort numbers. Progression is strictly prerequisite-gated, aligning engineering increments with `DEPENDENCY_BASED_IMPLEMENTATION_ROADMAP.md`.)*

1. **Increment 0 — Human Governance & Decisions Unblock (`G1`, `G3`, `G4` entry):** Human authorities explicitly sign off on `AIG-DEC-007` (RBAC), `AIG-DEC-001..003/006` (Privacy/DPIA/Legal), `AIG-DEC-004`/`AIG-GATE-03` (KMS), `AIG-DEC-008` (Mode I unlock), and supply `Owner requirements` + `Approved architecture reference`.
2. **Increment 1 — Critical Security Containment (`G2`):** Fix `server/rbac/permissions.ts:636-637` under `AIG-DEC-007`, verify production user role impact, and replace masked assertions in `tests/aig-p01-rbac-containment.test.ts` with direct `mapLegacyRoleToCanonical` tests across all 10 input classes.
3. **Increment 2 — Architecture & Database Topology Ratification (`G4`, `G6` design):** Ratify `ADR-001..009`, allocate migration numbering cleanly (`017+`), design SQLite-to-PostgreSQL DDL/RLS parity + Stage G `aig_telemetry_events_v2`, and stand up IaC/CI baseline (`G9` Dev/Staging).
4. **Increment 3 — Production Cryptography & Distributed Session Integrity (`G5`):** Replace mock `AzureKeyVaultCandidateProvider` and volatile `LocalKeyProvider` with attested Cloud KMS/HSM provider, execute key ceremony, and back `ActivationLockGuard` + DPoP `jti` anti-replay with durable PostgreSQL storage.
5. **Increment 4 — Extension Parity, WebWorker DLP & Live Browser E2E (`G7`):** Reconcile `deepseek` adapter vs registry, implement isolated WebWorker attachment inspection (`DEC-INC4-04/05/12`), build Chromium Playwright extension E2E suite, and validate ADMX/Intune managed policy configuration.
6. **Increment 5 — Admin Console UI, RTM Linkage & Telemetry Cutover (`G8`):** Implement authenticated AI Guardian fleet/policy/incident console UI, SoD workflow UI, GRC incident linking, and Stage G telemetry v2 end-to-end persistence in Staging.
7. **Increment 6 — SRE Load Verification, External Security Audit & Pilot Lock Decision (`G10..G12`):** Run capacity tests against ratified owner SLA, obtain independent third-party penetration & cryptographic verification, verify `G1..G11`, evaluate `AIG-DEC-005` Activation Lock disengagement, and govern landing badge status.

---

## 6. Open Owner Decisions (Pointer-Only)

All pending human decisions (`AIG-DEC-001` through `AIG-DEC-008`, `AIG-GATE-03`, plus `DEC-INC4-01..15`) remain open. In strict compliance with non-duplication rules, no duplicate decision form is generated here. Decision authorities must execute intake via:
- Canonical Handoff Form: [HR01_HUMAN_DECISION_HANDOFF.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/SECURITY_CONTAINMENT_SC01_HR01/HR01_HUMAN_DECISION_HANDOFF.md) (SHA-256: `6FA630F119AE3883086CA387E63BFB60A0803C7FF8804FEBF34DB4A8C8BBC8E4`)
- Master Intake Template: [P03_DECISION_INTAKE_FORM.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_3_INDEPENDENT_ASSURANCE/P03_DECISION_INTAKE_FORM.md)
- INC4 Register: [INC4_DECISION_APPROVAL_REGISTER.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_DECISION_APPROVAL_REGISTER.md) (SHA-256: `081ABF957A50B1B007A4F74AFF856326AD958E8F473C7D9FE3734F66EFC136BC`)
