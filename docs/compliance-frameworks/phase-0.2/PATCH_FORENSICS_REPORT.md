# PHASE 0.2 — PATCH FORENSICS, OVERLAP MAP & HEAD RE-DERIVATION REPORT

- **Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.2 (v2)` (§5)
- **Raw Base Commit Verified:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`)

---

## 1. Forensics of the Four Phase 0.1 Patch Files

| Phase 0.1 Patch | Recomputed SHA-256 (vs Recorded) | Line Endings / Binary | Files Modified / Added | Applicability on Raw `HEAD` (`git apply --check` & `--3way`) | Forensic Finding |
|---|---|---|---|---|---|
| `cf-f-01-catalog-stripping.patch` | `D1F25D224C2DA72BACC8916BA41795DAE3BA040C4DDB9B6C0870D8B7699F615A` (**MATCH**) | LF (`crlf=0`, `354` LF), no binary | `frameworkFactoryTypes.ts`, `frameworkMasterCatalogData.ts`, `frameworkRequirementsMasterData.ts`, `FrameworkLibrary.ts` | `plainExit: 0`, `threeWayExit: 0` | Applies to `HEAD`, **but** `frameworkFactoryTypes.ts` (`6 +/-`) & `frameworkMasterCatalogData.ts` (`51 +/-`) have uncommitted WT edits by another team -> merge conflict risk. |
| `cf-f-02-04-09-10-backend-governance.patch` | `FF9362D2040B4D2562DDBCCA6C6AAD9AF391F9009B6FFB813E1A9046F0C14BBA` (**MATCH**) | LF (`crlf=0`, `350` LF), no binary | `FrameworkFactoryEngine.ts`, `frameworkFactoryRoutes.ts`, `grcCoreRoutes.ts` | **`plainExit: 1`**, **`threeWayExit: 1`** (`frameworkFactoryRoutes.ts:25` does not apply) | **CONFLICT & CLASS MIX:** Targets uncommitted `authenticateTenant` WT edit on `frameworkFactoryRoutes.ts` AND mixes Class B registry enforcement with Class C upload-outcome blocking (`grcCoreRoutes.ts`). **Rejected as monolith; split & re-derived.** |
| `cf-f-03-rbac-proposed.patch` | `F10F0AC254A7B15837A6F26BE22D78504ED147567404E3C7BB8ECAE2D97BF7EF` (**MATCH**) | LF (`crlf=0`, `94` LF), no binary | `server/rbac/permissions.ts` | **`plainExit: 1`**, **`threeWayExit: 1`** (`permissions.ts:601` does not apply) | **CONFLICT:** Derived over uncommitted WT line (`case 'AUDITOR':`) in `permissions.ts`. Re-derived on raw `HEAD` as `unit-06-rbac-head-rederived-CLASS-C.patch` (`PATCH_ONLY`). |
| `cf-p01-new-modules-and-tests.patch` | `ECCCA873BE630F8D1DC4DA9D4978DCF7FDDE0BC9F05D2654DDA9437CA7DD5AC6` (**MATCH**) | LF (`crlf=0`, `1,342` LF), no binary | `checkMigrationAllocation.cjs`, `TruthfulProviderReadiness.ts`, `AuthoritativeFrameworkRegistry.ts`, `RegulatedDataScreener.ts`, `phase-0-1-remediation.test.ts` | `plainExit: 0`, `threeWayExit: 0` | **BUILD DEFECT ON `HEAD`:** `TruthfulProviderReadiness.ts` imported `./gateway/types.js`, which is **untracked** at raw `HEAD` -> `TS2307` compile failure until re-derived inline cleanly on `HEAD` (`UNIT-02`). Zero unpatched files in `cf-phase-0-1-worktree/` (`unpatchedExtraFilesInP01Worktree: []`). |

---

## 2. File Overlap & Merge-Conflict Map (`HEAD` vs Real Working Tree)

| File Touched by Integration | Units | Real WT Uncommitted Diff vs `HEAD` | Merge Guidance for Human Integrator |
|---|---|---|---|
| `src/types/frameworkFactoryTypes.ts` | `UNIT-01` | `CrossFrameworkMappingEdge` optional `validationStatus` (`6 +/-`) | Cleanly merges with `UNIT-01` (`FrameworkRecord` `sourceHash: string \| null`, lines 117–122); no hunk overlap. |
| `src/data/frameworkMasterCatalogData.ts` | `UNIT-03` | `MASTER_CROSS_FRAMEWORK_MAPPINGS` provenance (`51 +/-`, lines 1117–1255) | Cleanly merges with `UNIT-03` (lines 300–845); non-overlapping regions. |
| `server/frameworkFactoryRoutes.ts` | `UNIT-04` | `authenticateTenant` + `req.tenantContext?.tenantId` (`12 +/-`, lines 26–39) | Direct hunk overlap near imports (`lines 26–39`); `UNIT-04` re-derived for `HEAD` preserves `HEAD`'s `resolveTenantId`; re-preserve `authenticateTenant` when merging alongside auth PR. |
| `server/rbac/permissions.ts` | `UNIT-06` (`PATCH_ONLY`) | `case 'AUDITOR':` (`1 +`, line 618) | Both `HEAD` (`unit-06-rbac-head-rederived-CLASS-C.patch`) and WT (`cf-f-03-rbac-proposed.patch`) variants preserved pending `AIG-DEC-007`. |

---

## 3. Re-Derived Clean `HEAD` Patches (`scratch/cf-p02-patches/`)

Every unit patch applies sequentially on raw `HEAD` (`git apply` exit `0`):
1. `unit-01-tooling-and-types.patch` — `4,935` bytes — SHA-256: `7F288BE2E4FEF2ECA64A365DD57C9B4C5AFE305464D504F3C7809E5A8A57762F` (**Class A**, applied)
2. `unit-02-standalone-modules-and-tests.patch` — `47,130` bytes — SHA-256: `64B6037C0717DE45AD374FB17186D55915D40C7D8ABF2430D7C16E91DF86576D` (**Class A**, applied)
3. `unit-03-catalog-and-pci-stripping.patch` — `21,903` bytes — SHA-256: `A6A656923A20DB4DEAFACFDF524A4323CEE5B01C83A4399864F59143A1A446E7` (**Class B**, applied)
4. `unit-04-registry-and-route-enforcement.patch` — `14,127` bytes — SHA-256: `63000FD3F1375D9E33DF9125DBDCD73D87232DAF319228B7F285AD1967D718BB` (**Class B**, applied)
5. `unit-06-rbac-head-rederived-CLASS-C.patch` — `3,928` bytes — SHA-256: `DA72E99F6B0DB40BC2DD1C0DE1E675FE9BE7558AE59BBEF689B82C49B57C19B8` (**Class C**, `PATCH_ONLY`)
