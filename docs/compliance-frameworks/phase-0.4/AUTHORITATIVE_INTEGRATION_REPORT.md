# SKANDA ENTERPRISE GRC — AUTHORITATIVE INTEGRATION PLAN & REPORT

**Document ID:** `SKD-CF-P04-007`  
**Integration Worktree:** `scratch/cf-phase-0-2-integration/` (`APPLIED_IN_INTEGRATION_WORKTREE`)  
**Pre-Edit Phase 0.3 Fingerprint:** `16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`  
**Post-Edit Phase 0.4 Fingerprint:** `BD8A43DE94F240B51BD7138088869A5DBE3FF36E5B5AEE58C02929A1F46A158A`  
**Base Commit:** `HEAD` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8` on `ai-guardian/gate-3b`)  
**Commit / Merge Status:** **`NONE`** (Commit permission = `none`; Named reviewer/merger = `none`; real WT untouched)

---

## 1. Integration Ladder Disposition by Unit

| Unit | Title & Scope | Safety Class | Ladder Step | Patch Apply Check (`git apply --check` on `HEAD`) |
| :--- | :--- | :---: | :--- | :--- |
| **`UNIT-01`** | Tooling (`checkMigrationAllocation.cjs` upgraded with duplicate stem, `DEPENDS_ON`, `--strict-sequence`, checksum manifests; `validateRuntimeEnv.cjs` added) & types | `CLASS A` | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `PASS` (`phase-0-4-integrated-units-01-to-04-plus-p04.patch`) |
| **`UNIT-02`** | Standalone `RegulatedDataScreener` (`BLOCK`/`QUARANTINE`) & `TruthfulProviderReadiness` + tests | `CLASS A` | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `PASS` |
| **`UNIT-03`** | Honest catalog cleanup, placeholder SHA-256 blocking, PCI SSC text stripping (`frameworkMasterCatalogData`, `frameworkRequirementsMasterData`, `FrameworkLibrary`) | `CLASS A/B` | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `PASS` |
| **`UNIT-04` + P0.4** | `AuthoritativeFrameworkRegistry.exportCapabilityManifest`, `GET /api/v1/frameworks/capabilities`, `GET /:id/capability`, `FrameworkFactoryWorkspace` guards, `FrameworkMarketplaceView` ARIA/WCAG UI honesty, Phase 0.4 gates test | `CLASS A/B` | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `PASS` |
| **`UNIT-05`** | Live upload/analysis/OCR route screening & quarantine workflow (`grcCoreRoutes`, `apiV1Routes`, `implementationRoutes`, `crossFrameworkComplianceRoutes`, `server.ts`, `SecureEvidencePipelineService`) | `CLASS C` | **`APPROVAL_REQUIRED` (NOT APPLIED)** | Deferred pending `CF-DEC-08` & `CF-DEC-09` |
| **`UNIT-06`** | Fail-closed unknown role remediation (`server/rbac/permissions.ts:636-637`, `25` permissions) | `CLASS C` | **`PATCH_ONLY` (`APPROVAL_REQUIRED`)** | **`true`** (`unit-06-rbac-head-rederived-CLASS-C.patch`, SHA-256 `DA72E99F...C19B8`) |

---

## 2. Changed & Added Files Inventory (`16` Total in Integration Worktree)

- **Added (`7`):**
  1. `scripts/checkMigrationAllocation.cjs`
  2. `scripts/validateRuntimeEnv.cjs`
  3. `server/services/ai/TruthfulProviderReadiness.ts`
  4. `server/services/regulatory/AuthoritativeFrameworkRegistry.ts`
  5. `server/services/regulatory/RegulatedDataScreener.ts`
  6. `tests/compliance-frameworks/phase-0-2-foundation.test.ts`
  7. `tests/compliance-frameworks/phase-0-4-capability-and-gates.test.ts`
- **Modified (`9` relative to `HEAD`):**
  1. `server/frameworkFactoryRoutes.ts`
  2. `server/grcCoreRoutes.ts`
  3. `server/services/regulatory/FrameworkFactoryEngine.ts`
  4. `src/components/framework-factory/FrameworkFactoryWorkspace.tsx`
  5. `src/components/framework-factory/FrameworkMarketplaceView.tsx`
  6. `src/data/frameworkMasterCatalogData.ts`
  7. `src/data/frameworkRequirementsMasterData.ts`
  8. `src/services/grc/FrameworkLibrary.ts`
  9. `src/types/frameworkFactoryTypes.ts`

Combined export patch: `cf-p04-patches/phase-0-4-integrated-units-01-to-04-plus-p04.patch` (`127,866` bytes, SHA-256 `F27E9093984F2F09873D7A0F454F6047CB81511ACEE29B619327BBD8E767F4AE`, `git apply --check` on `HEAD`: **`true`**).
