# SKANDA ENTERPRISE GRC — MANAGEMENT DECISION DOSSIER

**Document ID:** `SKD-CF-P04-003`  
**Purpose:** Executive decision-ready dossiers for all `15` outstanding human governance decisions (`AIG-DEC-007` + `CF-DEC-01`..`CF-DEC-14`) plus the `1` repository-level uncommitted working-tree blocker. Zero decisions are pre-filled; each item documents verified technical evidence, options, blast radius, and reversible vs irreversible consequences.

---

## 0. REPO-BLOCKER-01 — Cross-Programme Uncommitted Working Tree & Branch Strategy

- **Verified Evidence:** `git status` shows **`336`** uncommitted modifications/untracked files across `aiGuardian (66)`, `corePlatform (76)`, `docs (58)`, `ztna (53)`, `policyGen (20)`, `complianceFrameworks (10)`, `landingStage (8)`, `onboarding (6)`, `controlMapping (4)`, `other (35)` on `ai-guardian/gate-3b` (`eaa2b34d`). Live SQL migrations `013`–`016` and `server/controlMappingRoutes.ts` exist only in the dirty WT (`HEAD: false`).
- **Options:**
  - *(A Recommended)* Establish clean programme-isolated release branches off a verified baseline (`main`/rebased trunk), landing shared platform PRs (`server/rbac/permissions.ts`, migrations `013`–`016`, core middleware) before feature branches (`compliance-frameworks`, `ztna`, `onboarding`).
  - *(B)* Attempt monolithic commit from dirty `ai-guardian/gate-3b` WT (rejected: mixes unverified cross-programme WIP and breaks atomic revertability).
- **Reversibility:** Branch isolation is cleanly reversible prior to merge; monolithic merge creates irreversible history entanglements.

---

## 1. Critical Security & Shared Platform Decisions

### `AIG-DEC-007` — Unknown Legacy Role Fail-Closed Remediation (`server/rbac/permissions.ts`)
- **Decision Delta:** `mapLegacyRoleToCanonical()` (`server/rbac/permissions.ts:636-637`) currently hits `default: return ROLES.GRC_ANALYST;`, silently granting **25 permissions** (**11 mutating/write/governance** + **14 read/viewer/assistant**) to any unknown, blank, malformed, or legacy string (`"AUDITOR"` -> `UNRECOGNIZED` once fixed if unaliased, wait—`AUDITOR` IS explicitly aliased to `INTERNAL_AUDITOR` at line 57 of `permissions.ts`, whereas unknown variants like `"AUDITOR_TRAINEE"` or `"GUEST"` fall through).
- **Evidence:** `unit-06-rbac-head-rederived-CLASS-C.patch` (`3,928` bytes on `HEAD`), verified across 16 scenarios (`p03_rbac_independent_suite.ts`, `EXIT=0`).
- **Options:** *(A Recommended)* Authorize fail-closed `resolveLegacyRole()` returning `UNRECOGNIZED` / `null` (fail HTTP `403`), paired with caller audit across `authRoutes.ts`, `scimRoutes.ts`, and `userManagementRoutes.ts`. *(B)* Temporary deny-with-telemetry audit period.
- **Owner / Blast Radius:** Security Lead + Platform Identity Owner; affects every authentication/SCIM provisioning path across all programmes.

### `CF-DEC-01` — Global Platform Authoritative Governance Framework
- **Decision Delta:** Ratify `AuthoritativeFrameworkRegistry` + 12-condition `verifyReleaseReadinessConditions` (requiring segregation of duties between Engineering and Release Authority) as the binding platform release gate.
- **Owner:** Engineering VP + Head of GRC & Compliance.

### `CF-DEC-02` — Disposition of Pre-Existing Tenant Framework Activations
- **Decision Delta:** Unreleased frameworks (`HIPAA`, `NIST SP 800-53`, `PCI DSS`, `CIS Controls`) cannot accept NEW tenant activations (`403 FRAMEWORK_NOT_RELEASED`). Existing seeded/active tenant records currently pass `evaluateActivationGate(..., true)` with `EXISTING_ACTIVATION_FLAGGED` warnings (default Phase 0.4 behavior).
- **Options:** *(A)* Maintain read-only / flagged grace window with automated migration warning; *(B Recommended)* Freeze new writes/assessments immediately while exporting tenant evidence intact; *(C)* Hard suspend pre-existing activations.
- **Irreversible Impact:** Hard suspension mid-audit breaks customer SLA commitments unless coordinated via Product Ops.

### `CF-DEC-03` — Public Product Status Vocabulary (`AVAILABLE_FOR_PREVIEW` Policy)
- **Decision Delta:** Phase 0.4 keeps `allowPreview = false` (`previewEnabledByPolicy: false`); only `AVAILABLE`, `IN_DEVELOPMENT`, `BLOCKED`, `PLANNED` emit publicly. UI renders `BLOCKED — LICENCE REQUIRED` and `IN DEVELOPMENT`.
- **Owner:** Product Management + Legal (Claims Integrity).

---

## 2. Regulatory Licensing, Content Sourcing & Legal Decisions

### `CF-DEC-04` — Commercial & Statutory Licensing Clearances (PCI SSC, CIS, ISO, HHS/NIST)
- **Decision Delta:** `PCI_DSS_V4_0_1` (`PCI SSC`), `CIS_CONTROLS_V8` (`CIS`), and ISO `27001/27701:2025/42001` carry `COMMERCIAL_LICENSE_REQUIRED` / `BLOCKED_ON_LICENSED_SOURCE`; `HIPAA_SECURITY_PRIVACY` and `NIST_SP_800_53_R5` (Release `5.2.0`) carry `LEGAL_REVIEW_REQUIRED` awaiting formal legal clearance to flip to `PUBLIC_DOMAIN_VERIFIED`.
- **Risk if Deferred:** Statutory copyright/trademark infringement or unauthorized redistribution of copyrighted control prose.

### `CF-DEC-05` — Customer-Supplied Licensed Content Workflow (`BYOL`)
- **Decision Delta:** Whether tenants holding their own PCI SSC / CIS / ISO licences may upload an attested copy isolated per `tenant_id` (`CUSTOMER_SUPPLIED_AUTHORIZED_SOURCE`).
- **Owner:** General Counsel + Enterprise Product Architecture.

### `CF-DEC-06` — AI Copilot / RAG Retrieval Licensing Boundary
- **Decision Delta:** `frameworkFactoryRoutes.ts` (`POST /ai-copilot`) and `FrameworkFactoryEngine.queryCopilot()` fail closed (`403 LICENCE_BLOCKED`) whenever queried framework codes lack `AI_RETRIEVAL` in `permittedUses`. Decide long-term indexing boundary (SKANDA-authored guidance vs verbatim control text).

---

## 3. Data, Upload Security, Quarantine & Database Decisions

### `CF-DEC-07` — Migration Numbering Allocation (`017+`) Across Programmes
- **Decision Delta:** Real WT occupies `001`–`016`; `docs/policy-procedure-remediation/PPG_003` and `docs/skanda-onboarding` both claim `017`; `docs/ai-guardian` and `docs/skanda-onboarding` both claim `018` (`checkMigrationAllocation.cjs` exits `1` on collision scan!).
- **Options:** *(A Recommended)* Database Architecture Owner assigns sequential canonical slots (`017` PPG, `018` AI Guardian, `019`–`020` Onboarding, `021` Checksum Tracking metadata, `022+` Compliance Frameworks).

### `CF-DEC-08` — Evidence Quarantine Owner, Storage Isolation & Upload Screening Activation (`UNIT-05`)
- **Decision Delta:** `RegulatedDataScreener` (`UNIT-02`) blocks PAN/ePHI/SSN and binaries offline, while live upload endpoints (`grcCoreRoutes.ts:92`, `apiV1Routes.ts:1347`, `implementationRoutes.ts:246`, `crossFrameworkComplianceRoutes.ts:85`, `server.ts:2549`, `server.ts:6825`) remain Class C `APPROVAL_REQUIRED` because quarantine storage bucket, retention TTL, and human release officer role are unassigned.
- **Critical Constraint:** Observe-only upload screening is prohibited; hard fail-closed + quarantine workflow required before enabling.

### `CF-DEC-09` — Malware Scanning, OCR & Encryption Tooling Dependencies
- **Decision Delta:** Zero new packages permitted in Phase 0.4. Currently `SecureEvidencePipelineService.ts` checks EICAR string + magic bytes only (`Simulated ClamAV`); `DocumentExtractionService.ts` uses regex heuristics only. Decide licensed SaaS/AV engine + real OCR + envelope KMS/CMK key management.

---

## 4. Runtime, CI/CD, Cross-Programme & Live AI Verification Decisions

### `CF-DEC-10` — Cross-Programme UI & Matrix Reconciliation (`landingContent.ts` & `SKANDA_Framework_Support_Matrix.md`)
- **Decision Delta:** Align Marketing Landing claims and `SKANDA_Framework_Support_Matrix.md` directly to `/api/v1/frameworks/capabilities` derived states. Owned by Landing/Marketing & Product Owners.

### `CF-DEC-11` — Runtime Pinning (`Node 22 LTS` + `.nvmrc` + CI Workflow Promotion)
- **Decision Delta:** Approve `proposals/proposed.nvmrc` (`22`) and `proposals/proposed-ci-workflow.yml` to enforce `validateRuntimeEnv.cjs` + `checkMigrationAllocation.cjs --strict-sequence` and resolve Vitest `EPERM` in CI Linux runners / Developer setups.

### `CF-DEC-12` — Telemetry Simulator Isolation & Connector Readiness Labelling
- **Decision Delta:** Ensure all 11 mock telemetry connectors in `TelemetryConnectors.ts` are strictly isolated from tenant production scoring until backed by real authenticated ingestion.

### `CF-DEC-13` — Live AI Verification Authorization & Budgeted Test Key
- **Decision Delta:** Authorize dedicated sandboxed `GEMINI_API_KEY` / model budget (`NOT` production tenant data) under outbound PII screening tests (`TruthfulProviderReadiness` currently reports `NOT_CONFIGURED` / `UNAVAILABLE`).

### `CF-DEC-14` — Domain SME Sign-Off Protocol for Four-Eyes Crosswalk Publishing
- **Decision Delta:** Designate named external/internal compliance SMEs (distinct from Engineering authors) to approve `VALIDATED` regulatory mappings before any framework sprint advances past `CONTENT_VALIDATED`.
