# PHASE 0.3 — INTEGRATION CANDIDATE INVENTORY

- **Integration Candidate Directory:** `scratch/cf-phase-0-2-integration/` (`16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`)
- **Base Anchor:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`

## 1. Integrated Patch Units (`APPLIED_IN_INTEGRATION_WORKTREE`)

| Unit | Files Touched | Recomputed Patch SHA-256 | Current Lifecycle State | Merge Conflict Against Real WT |
|---|---|---|---|---|
| `UNIT-01` | `scripts/checkMigrationAllocation.cjs`, `src/types/frameworkFactoryTypes.ts` | `7F288BE2...7762F` | Implemented + Self-Reviewed; NOT committed/merged | `src/types/frameworkFactoryTypes.ts` (`CrossFrameworkMappingEdge` non-overlapping WT diff) |
| `UNIT-02` | `AuthoritativeFrameworkRegistry.ts`, `RegulatedDataScreener.ts`, `TruthfulProviderReadiness.ts`, `phase-0-2-foundation.test.ts` | `64B6037C...6576D` | Implemented + Self-Reviewed; NOT committed/merged | None (`new files on HEAD`) |
| `UNIT-03` | `frameworkMasterCatalogData.ts`, `frameworkRequirementsMasterData.ts`, `FrameworkLibrary.ts` | `A6A65692...446E7` | Implemented + Self-Reviewed; Needs Human Review | `frameworkMasterCatalogData.ts` (`MASTER_CROSS_FRAMEWORK_MAPPINGS` non-overlapping WT diff) |
| `UNIT-04` | `FrameworkFactoryEngine.ts`, `frameworkFactoryRoutes.ts`, `grcCoreRoutes.ts` | `63000FD3...718BB` | Implemented + Self-Reviewed; Needs Human Review | `server/frameworkFactoryRoutes.ts` (overlaps uncommitted `authenticateTenant` WT diff) |

## 2. Held Approval-Gated & Deferred Units (`PATCH_ONLY` / Unapplied)

| Unit | Files Targeted | Patch SHA-256 | Blocking Decisions |
|---|---|---|---|
| `UNIT-05` | `SecureEvidencePipelineService.ts`, `grcCoreRoutes.ts` (`/evidence/upload`), `apiV1Routes.ts`, `implementationRoutes.ts`, `crossFrameworkComplianceRoutes.ts`, `controlMappingRoutes.ts`, `server.ts` | Ref: `FF9362D2...` (`grcCoreRoutes` hunk) + `CR-P01-SECP-01` | `CF-DEC-08`, `CF-DEC-10`, `CF-DEC-12` (Quarantine Owner + Security sign-off) |
| `UNIT-06` | `server/rbac/permissions.ts` (+ callers) | `DA72E99F...C19B8` (`unit-06-rbac-head-rederived-CLASS-C.patch`) | `AIG-DEC-007`, `CF-DEC-01` |
| `UNIT-07..09` | Existing activation hard block; Commercial licensing & Sprint 1–4 importers; Migration/CI/Runtime/Deps | N/A | `CF-DEC-02..14`, Legal & DB Owners |
