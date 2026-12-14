# PHASE 0.2 — CONTROLLED INTEGRATION EXECUTION PLAN

- **Target Worktree:** `scratch/cf-phase-0-2-integration/` (extracted cleanly from raw `HEAD` `eaa2b34d3d93b146103a89ae620033d7f239e9f8`)
- **Commit Permission:** `none` (integrated units remain `APPLIED_IN_INTEGRATION_WORKTREE` with clean re-derived patches)

| Sequence | Unit | Classification | Dependencies | Execution Gates (§13) | Owner & Rollback |
|---:|---|---|---|---|---|
| **1** | `UNIT-01` | **A** (`SAFE_TO_INTEGRATE`) | Clean `HEAD` baseline | Diff check, `tsc` (`delta 0`), `checkMigrationAllocation.cjs` | Programme Eng; rollback: revert `scripts/checkMigrationAllocation.cjs` & `src/types/frameworkFactoryTypes.ts` |
| **2** | `UNIT-02` | **A** (`SAFE_TO_INTEGRATE`) | `UNIT-01` | Diff check, `tsc` (`0` errors on new modules), standalone `RegulatedDataScreener` & `AuthoritativeFrameworkRegistry` assertions | Programme Eng; rollback: remove the 4 new files |
| **3** | `UNIT-03` | **B** (`INTEGRATE_AFTER_REVIEW`) | `UNIT-01`, `UNIT-02` | `tsc`, `vite build`, `seeded-attestations`, `cross-framework`, `phase-0-2-foundation.test.ts` + Named Human Reviewer before merge | Programme Eng + Named Reviewer; rollback: `unit-03-catalog-and-pci-stripping.patch -R` |
| **4** | `UNIT-04` | **B** (`INTEGRATE_AFTER_REVIEW`) | `UNIT-02`, `UNIT-03` | All per-unit gates (§13) + §7.5 existing-activation preservation check + Named Human Reviewer before merge | Programme Eng + Named Reviewer; rollback: `unit-04-registry-and-route-enforcement.patch -R` |
| **5** | `UNIT-05` | **C** (`HUMAN_APPROVAL_REQUIRED`) | `UNIT-02` + Quarantine Owner (`CF-DEC-08/10`) + `CR-P01-SECP-01` | **HOLD (`PATCH_ONLY`)** — Do NOT integrate into worktree until owner authorizes | Evidence Platform + Security Owners |
| **6** | `UNIT-06` | **C** (`HUMAN_APPROVAL_REQUIRED`) | `AIG-DEC-007` + `CF-DEC-01` | **HOLD (`PATCH_ONLY`)** — 11-case scratch tests on raw `HEAD`; revert `unit-06` commit if authorized later | Platform Eng Owner (`AIG-DEC-007`) |
| **7** | `UNIT-07..09` | **C / D / E** | Human / Legal / Dep / Env approvals | **NOT APPLIED / NOT AUTHORIZED** | Legal / Migration / CI / Product Owners |
