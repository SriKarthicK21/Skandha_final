# PHASE 0.3 — INTEGRATION UNIT ASSURANCE REVIEW (§4)

- **Reviewer Designation:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION` (Human independent review & merge remain `PENDING`)

---

## 1. Per-Unit Independent Security & Architecture Assessment

### `UNIT-01` — Migration Check Tooling & Framework Record Type Widening
- **Files Changed:** `scripts/checkMigrationAllocation.cjs`, `src/types/frameworkFactoryTypes.ts`
- **Security / API / DB Impact:** Zero tenant behavior change; widens `FrameworkRecord.sourceHash` from `string` to `string | null` and adds optional `publicStatus` / `sourceIntegrityStatus`. CLI checker flags prefix duplicates & missing rollbacks without modifying `package.json` or CI files.
- **Test Evidence:** `checkMigrationAllocation.cjs --live-only` (`exit 0` on 12 `HEAD` SQL files); real WT full-dir invocation (`exit 1` detecting `017` & `018` collisions); `tsc` error delta = `0`.
- **Dependencies / Conflicts:** Minor non-overlapping WT diff in `frameworkFactoryTypes.ts` (`CrossFrameworkMappingEdge`).
- **Rollback:** `git apply -R unit-01-tooling-and-types.patch`
- **Classification:** **`READY_FOR_REVIEW`** *(Class A technical safe integration inside integration workspace; awaits named human reviewer before merge)*

### `UNIT-02` — Standalone Governance Modules & Verification Tests
- **Files Changed:** `AuthoritativeFrameworkRegistry.ts`, `RegulatedDataScreener.ts`, `TruthfulProviderReadiness.ts`, `tests/compliance-frameworks/phase-0-2-foundation.test.ts`
- **Architecture Audit:** Single authoritative `AuthoritativeFrameworkRegistry` enforces 5 axes without adding duplicate competing frameworks; `TruthfulProviderReadiness.ts` defines inline `ProviderStatus` structurally matching Policy Generation's untracked `gateway/types.ts` (avoiding `TS2307` on raw `HEAD` without inventing a new status vocabulary). `RegulatedDataScreener` documents negative-screen limitations honestly.
- **Security / API / DB Impact:** Zero live upload or route side effects by itself; fail-closed primitives ready for gated callers.
- **Test Evidence:** `phase-0-2-foundation.test.ts` passed `3/3` on Node `v26.13.0` & `1/1` on `Node v22.23.5`; `tsc` `0` errors.
- **Rollback:** `git apply -R unit-02-standalone-modules-and-tests.patch`
- **Classification:** **`READY_FOR_REVIEW`**

### `UNIT-03` — Static Catalog Honesty & Bundled PCI Content Stripping (+ Cross-Surface Audit)
- **Files Changed:** `src/data/frameworkMasterCatalogData.ts`, `src/data/frameworkRequirementsMasterData.ts`, `src/services/grc/FrameworkLibrary.ts`
- **Verification Findings:** Placeholder hashes (`8f7e...`, `123456...`, `5e4d...`, `a0b1...`), unearned `ACTIVE` / `LEVEL_5` / `LEVEL_6` flags, fake metrics, and bundled `Req 8.4.2`, `Req 3.4.1`, `PCI-DSS-3.5` statement strings are completely removed for the 4 target frameworks (`HIPAA`, `PCI_DSS`, `NIST_800_53`, `CIS_CONTROLS`). No certified modules (`ISO 27001/27701/42001`, `EU DORA`, `SOC 2`) were altered (`iso42001` & `cross-framework` tests pass).
- **CRITICAL CROSS-SURFACE AUDIT GAP NOTED (Out-of-Scope Files):** Non-owned product files remain unaligned pending `CR-P01-*` owner approvals (`CF-DEC-12`): [landingContent.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/landing/landingContent.ts#L325-L359) & [SKANDA_Framework_Support_Matrix.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/landing-transformation/SKANDA_Framework_Support_Matrix.md) still show `PCI-DSS` & `CIS` as `IN_DEVELOPMENT` (rather than `BLOCKED`); Stage 1.5 review labels HIPAA/PCI `Available`; `EntitlementPort.ts` still checks `HIPAA` / `ENTERPRISE` purely on billing tier; [FrameworkFactoryWorkspace.tsx](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/framework-factory/FrameworkFactoryWorkspace.tsx#L62-L81) runs `FrameworkFactoryEngine` client-side with hardcoded `PCI_DSS_V4_0_1` in `reuseMetrics` rather than fetching `/registry/public-snapshot`.
- **Rollback:** `git apply -R unit-03-catalog-and-pci-stripping.patch`
- **Classification:** **`READY_FOR_REVIEW`** *(for this programme's catalog files; cross-surface reconciliation requires `CF-DEC-12` owner PRs)*

### `UNIT-04` — Backend Registry, Licence & Assessment Route Governance
- **Files Changed:** `server/services/regulatory/FrameworkFactoryEngine.ts`, `server/frameworkFactoryRoutes.ts`, `server/grcCoreRoutes.ts`
- **Verification Findings:** `POST /import`, `POST /ai-copilot`, `GET /:id/requirements`, `GET /api/grc/frameworks/:code*`, and new `POST /:id/assess` fail closed HTTP `403` for `PCI_DSS_V4_0_1` (and `PCI_DSS_V4_0` alias) and `CIS_CONTROLS_V8`, regardless of `ENTERPRISE` subscription claims. `HIPAA` & `NIST` block new activations (`403 FRAMEWORK_NOT_RELEASED`) while preserving recorded pre-existing tenant activations with explicit warning flag (`§7.5`). Exposed read-only `/registry/public-snapshot`, `/:id/governance`, and `/ai/provider-readiness`.
- **Residual Gap:** Overlaps uncommitted `authenticateTenant` auth diff on `frameworkFactoryRoutes.ts` in real WT — human integrator must merge carefully. Platform-wide Copilot & non-GRC routes await owner integration (`CR-P01-COPILOT-01`).
- **Rollback:** `git apply -R unit-04-registry-and-route-enforcement.patch`
- **Classification:** **`READY_FOR_REVIEW`**

### `UNIT-05` — Regulated Data Screening Upload Enforcement
- **Files Targeted:** `SecureEvidencePipelineService.ts`, `grcCoreRoutes.ts` (`/evidence/upload`), `apiV1Routes.ts`, `implementationRoutes.ts`, `crossFrameworkComplianceRoutes.ts`, `controlMappingRoutes.ts`, `canonicalGrcRoutes.ts`, `server.ts`
- **Independent Audit Result:** Unapplied due to missing Quarantine Review Owner/workflow (`CF-DEC-08`) and explicit Prohibition of observe-only screening in Invocation. 8+ bypass routes exist outside `SecureEvidencePipelineService.ts` (`REGULATED_DATA_SECURITY_ASSURANCE.md`).
- **Classification:** **`APPROVAL_REQUIRED`**

### `UNIT-06` — RBAC Unknown-Role Remediation (`permissions.ts`)
- **Patch:** `unit-06-rbac-head-rederived-CLASS-C.patch` (`DA72E99F...`)
- **Classification:** **`APPROVAL_REQUIRED`** (`BLOCKED` awaiting `AIG-DEC-007` & `CF-DEC-01`)

### `UNIT-07` — Migration Identifier Allocation & Retroactive Activation Enforcement
- **Classification:** **`BLOCKED`** (Migration allocations require `CF-DEC-07` DB Owner approval; breaking existing framework activations requires `CF-DEC-02` Product/Legal decision).
