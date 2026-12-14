# PHASE 0.2 — AUTHORITATIVE INTEGRATION REPORT (§14.1)

- **Authoritative Branch & `HEAD`:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)
- **Integration Workspace:** `scratch/cf-phase-0-2-integration/` (`git archive HEAD` clean base; fingerprint `16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`)
- **Commit / Merge Posture:** Commit permission = `none`; Named Reviewer = `NONE`; Human Merger = `NONE`
- **Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Per-Unit Integration Ledger

| Unit ID | Class | Integration Status (§1.2) | Patch File & SHA-256 (`scratch/cf-p02-patches/`) | Commit ID | Review & Merge State |
|---|---|---|---|---|---|
| **`UNIT-01`** | **A** | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `unit-01-tooling-and-types.patch` (`7F288BE2E4FEF2ECA64A365DD57C9B4C5AFE305464D504F3C7809E5A8A57762F`) | *None (commit=none)* | Self-reviewed; not committed; merge conflict note on `frameworkFactoryTypes.ts` |
| **`UNIT-02`** | **A** | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `unit-02-standalone-modules-and-tests.patch` (`64B6037C0717DE45AD374FB17186D55915D40C7D8ABF2430D7C16E91DF86576D`) | *None* | Self-reviewed; clean on `HEAD` |
| **`UNIT-03`** | **B** | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `unit-03-catalog-and-pci-stripping.patch` (`A6A656923A20DB4DEAFACFDF524A4323CEE5B01C83A4399864F59143A1A446E7`) | *None* | Needs named human reviewer; merge note on `frameworkMasterCatalogData.ts` |
| **`UNIT-04`** | **B** | **`APPLIED_IN_INTEGRATION_WORKTREE`** | `unit-04-registry-and-route-enforcement.patch` (`63000FD3F1375D9E33DF9125DBDCD73D87232DAF319228B7F285AD1967D718BB`) | *None* | Needs named human reviewer; merge conflict on `frameworkFactoryRoutes.ts` (`authenticateTenant`) |
| **`UNIT-05`** | **C** | **`PATCH_ONLY`** *(upload-outcome screening withheld)* | Ref: `cf-f-02-04-09-10-backend-governance.patch` (`grcCoreRoutes.ts` hunk) + `CR-P01-SECP-01` | *Unapplied* | **BLOCKED_ON_HUMAN_APPROVAL** (Quarantine Owner + `CR-P01-SECP-01`) |
| **`UNIT-06`** | **C** | **`PATCH_ONLY`** *(RBAC `AIG-DEC-007` withheld)* | `unit-06-rbac-head-rederived-CLASS-C.patch` (`DA72E99F6B0DB40BC2DD1C0DE1E675FE9BE7558AE59BBEF689B82C49B57C19B8`) | *Unapplied* | **BLOCKED_ON_HUMAN_APPROVAL** (`AIG-DEC-007` + `CF-DEC-01`) |
| **`UNIT-07`** | **C** | **`PATCH_ONLY`** *(existing-activation hard block)* | — | *Unapplied* | **BLOCKED_ON_HUMAN_APPROVAL** (`CF-DEC-02`) |
| **`UNIT-08`** | **D** | Not applied (Licensing / Legal) | — | *Unapplied* | **BLOCKED_ON_LEGAL_APPROVAL** (`CF-DEC-04/05`) |
| **`UNIT-09`** | **E** | Not applied (CI / Migration / Runtime / Deps) | — | *Unapplied* | **BLOCKED_ON_DEPENDENCY** |

---

## 2. Modified & Added File Checksums (`scratch/cf-phase-0-2-integration/`)

| Path | SHA-256 in Integration Worktree |
|---|---|
| `scripts/checkMigrationAllocation.cjs` | `F053EE856A6A363D281699F9C809AAC95413097302767D209C679B3E46C47F42` |
| `src/types/frameworkFactoryTypes.ts` | `7CC1771AAD9C316A3D6B8B9F2B7F6D3290C41CEA64D71406E4E2289F7A8312EB` |
| `server/services/regulatory/AuthoritativeFrameworkRegistry.ts` | `5D834638694004FAA625AB1AE0DB94B322F8A1457D1CA3DD6567F1D0976F61AD` |
| `server/services/regulatory/RegulatedDataScreener.ts` | `88FA4EDA2492CF800C1A105160603B6B954B4F7528319459CC90958E8B5CB9CF` |
| `server/services/ai/TruthfulProviderReadiness.ts` | `469F2896E1DCBBF4AE06CBBF0FB28E59208BB6A8D6436CCC5A7F87ADF7BEB18B` |
| `tests/compliance-frameworks/phase-0-2-foundation.test.ts` | `0727DEC494EA95520E3DE845007159F1BCE98969FCC9F6C61C2C057032A0E18E` |
| `src/data/frameworkMasterCatalogData.ts` | `0F40B46B0B15A726F642017E337DF8468FC635E7D51C29CC1DAB404A7862C971` |
| `src/data/frameworkRequirementsMasterData.ts` | `B962D777D226222A872C87D1A445B52375F4D77E585CC6484D7A68D0B9D1DA22` |
| `src/services/grc/FrameworkLibrary.ts` | `1887BCB95A2E55D2E0CA9C23CA3B1F72483998B52D7A34069E2AA5F8BF0AAB4C` |
| `server/services/regulatory/FrameworkFactoryEngine.ts` | `EC73C197CF3EB9BB199FD5D75106B70B532AF465C45EFB1A367E75A07C6AA448` |
| `server/frameworkFactoryRoutes.ts` | `917AABE2BD6D8B12AC137327E2B2836A030454202F501BEA8B52FC81BEC4165E` |
| `server/grcCoreRoutes.ts` | `7645503B6E2E2DC39776D40E795F7851A488D954EA913803CA574A64CE6590A4` |
