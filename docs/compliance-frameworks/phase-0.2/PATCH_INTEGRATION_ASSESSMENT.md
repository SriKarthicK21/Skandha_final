# PHASE 0.2 — PATCH INTEGRATION ASSESSMENT & CLASSIFICATION SUMMARY

- **Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.2 (v2)` (§4.2, §5)
- **Base Commit:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`)

---

## 1. Disposition of Phase 0.1 Patch Bundle

Three of the four monolithic Phase 0.1 patches could not be integrated verbatim onto `HEAD`:
1. **`cf-f-02-04-09-10-backend-governance.patch`:** **REJECTED as monolithic patch (Class F as bundled)** for two reasons: (a) fails to apply to raw `HEAD` at `server/frameworkFactoryRoutes.ts:25` (`authenticateTenant` uncommitted context mismatch); (b) bundles Class B framework gating with **Class C upload-outcome blocking** (`grcCoreRoutes.ts` `/evidence/upload`) and **Class C existing-activation breaking** (§7.5 & §9.3). Re-derived cleanly onto `HEAD` by splitting into `UNIT-04` (Class B) and `UNIT-05` (Class C `PATCH_ONLY`).
2. **`cf-f-03-rbac-proposed.patch`:** **BLOCKED / STALE against raw `HEAD` (`server/rbac/permissions.ts:601` mismatch due to uncommitted `AUDITOR` alias in real WT)** -> Re-derived cleanly onto `HEAD` as `unit-06-rbac-head-rederived-CLASS-C.patch` (Class C, `PATCH_ONLY`).
3. **`cf-f-01-catalog-stripping.patch` + `cf-p01-new-modules-and-tests.patch`:** Re-scoped cleanly onto `HEAD` as **`UNIT-01`** (Class A), **`UNIT-02`** (Class A, fixing `gateway/types.js` raw-HEAD dependency cleanly), and **`UNIT-03`** (Class B).

---

## 2. Classification & Integration Matrix

| Unit | Description | Class | Integration Status | Human Merge Conflict Risk vs Real WT |
|---|---|---|---|---|
| `UNIT-01` | `checkMigrationAllocation.cjs` + `frameworkFactoryTypes.ts` `sourceHash: string \| null` | **A (`SAFE_TO_INTEGRATE`)** | `APPLIED_IN_INTEGRATION_WORKTREE` | `src/types/frameworkFactoryTypes.ts` (uncommitted `CrossFrameworkMappingEdge` edits in WT) |
| `UNIT-02` | Standalone `AuthoritativeFrameworkRegistry.ts` (§7.5 safe helper), `RegulatedDataScreener.ts`, `TruthfulProviderReadiness.ts` (HEAD-safe `ProviderStatus`), `phase-0-2-foundation.test.ts` | **A (`SAFE_TO_INTEGRATE`)** | `APPLIED_IN_INTEGRATION_WORKTREE` | None (`new files on HEAD`) |
| `UNIT-03` | Static catalog downgrades (`HIPAA`, `PCI`, `NIST`, `CIS`) & PCI statement stripping | **B (`INTEGRATE_AFTER_REVIEW`)** | `APPLIED_IN_INTEGRATION_WORKTREE` | `src/data/frameworkMasterCatalogData.ts` (uncommitted mapping edge provenance edits in WT) |
| `UNIT-04` | Backend licence blocks (`403`), §7.5 new-activation blocking + existing-activation flagging, public snapshot & truthful AI readiness routes | **B (`INTEGRATE_AFTER_REVIEW`)** | `APPLIED_IN_INTEGRATION_WORKTREE` | `server/frameworkFactoryRoutes.ts` (uncommitted `authenticateTenant` in WT) |
| `UNIT-05` | Upload-outcome screening integration (`POST /evidence/upload`, `SecureEvidencePipelineService.ts`, etc.) | **C (`HUMAN_APPROVAL_REQUIRED`)** | `PATCH_ONLY` (not applied) | High (shared routes + `server.ts` staged/WT) |
| `UNIT-06` | `server/rbac/permissions.ts` fail-closed resolver (`AIG-DEC-007`) | **C (`HUMAN_APPROVAL_REQUIRED`)** | `PATCH_ONLY` (re-derived on `HEAD`) | Uncommitted `case 'AUDITOR':` in real WT `permissions.ts` |
| `UNIT-07` | Hard blocking pre-existing tenant activations | **C (`HUMAN_APPROVAL_REQUIRED`)** | `PATCH_ONLY` (not applied) | Pending `CF-DEC-02` |
| `UNIT-08` | Source licensing & Sprint 1–4 ingestion | **D (`LEGAL_APPROVAL_REQUIRED`)** | Not applied | Pending `CF-DEC-04/05` |
| `UNIT-09` | CI wiring, migration number reassignment, Node 22 rebuild, deps | **E (`BLOCKED_BY_DEPENDENCY`)** | Not applied | Pending owner & Invocation approvals |
