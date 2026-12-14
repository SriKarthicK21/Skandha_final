# SKANDA ENTERPRISE GRC — SPRINT ACCEPTANCE RECORDS

**Document ID:** `SKD-CF-P1-015`  
**Current Sprint Gate:** **Sprint 1 (`Domain Foundation`) Completed in Integration Worktree (`APPLIED_IN_INTEGRATION_WORKTREE`); Sprints 2–8 `NOT_STARTED / AWAITING_HUMAN_DECISION`**

---

## Sprint 1 — Domain Foundation (`Framework Catalog`, `Requirement Management`, `Regulatory Source Governance` & `Release Governance`)

- **Authorization Basis:** Default Invocation (`§16`: Sprint 1 only).
- **Acceptance Criteria Met (Testable):**
  1. Extended `AuthoritativeFrameworkRegistry` (without replacing it) to cover all `12` Section 5.1 initial frameworks (`ISO_27001_2022`, `ISO_27701_2019`, `ISO_42001_2023`, `HIPAA_SECURITY_PRIVACY`, `PCI_DSS_V4_0_1`, `NIST_SP_800_53_R5`, `CIS_CONTROLS_V8` [`8.1`], `MAS_TRM`, `DPDP_ACT_2023`, `GDPR`, `SOC_2`, `COBIT`) with verified publisher/dates/licence status and canonical alias preservation; cleaned 8 legacy placeholder hashes in `frameworkMasterCatalogData.ts` after RED guard catch.
  2. Implemented `UnifiedFrameworkFoundationService` + `Phase1PermissionContract` (`PROPOSED_UNMERGED`) + `/api/v1/frameworks/v2/*` routes with fail-closed auth (`authenticateTenant`), permission guard, uniform `404` cross-tenant responses, keyset pagination, idempotency keys, atomic transactional outbox + audit log, N-level generic requirement tree (`queryCount: 1`), supersession history, and SoD release approvals.
  3. Authored & rehearsed `PROPOSED_SCHEMA` SQLite DDL (`cf_phase1_proposed_schema.sql` & `.rollback.sql`) outside `server/db/migrations/`, proving DB-level composite `(tenant_id, id)` FK & trigger isolation + tamper-evident triggers + rollback cleanly removing all `ufe_*` tables.
- **Files Modified/Added (`21` total vs `HEAD` in integration WT; exact hashes in `PHASE_1_EXECUTION_REPORT.md`):**
  - Core Sprint 1 additions/updates: `AuthoritativeFrameworkRegistry.ts`, `UnifiedFrameworkFoundationService.ts`, `Phase1PermissionContract.ts`, `frameworkFactoryRoutes.ts`, `frameworkMasterCatalogData.ts`, `cf_phase1_proposed_schema.sql`, `cf_phase1_proposed_schema.rollback.sql`, `phase-1-sprint-1-foundation.test.ts` (+ Phase 0.2/0.4 units).
- **Tests & Regression Comparison:** `24/24` integration suites PASS + `11/11` real-WT suites PASS (`0` regressions vs Phase 0.x baseline on ISO modules, risk, audit, onboarding, ZTNA, AI Guardian); `tsc --noEmit` `146` (`delta 0`, `0` Phase 1 errors); `vite build` `exit 0`.
- **Schema Proposal Delta:** `10` proposed `ufe_*` tables + `14` SQLite triggers (`PROPOSED_SCHEMA`, zero runner-path migrations).
- **Open Findings & Blocking Dependencies:**
  - `AIG-DEC-007`: Shared RBAC `permissions.ts:636-637` fallback open (`SHARED_FALLBACK_OPEN_AWAITING_AIG-DEC-007`).
  - `CF-DEC-07`: Authoritative migration number allocation required before leaving `PROPOSED_SCHEMA`.
  - Permission Registry Owner approval required for `PROPOSED_PHASE1_PERMISSIONS`.
  - `CF-DEC-04`..`CF-DEC-06` licensing/legal clearances required before non-synthetic normative content import.
- **Ladder Step:** **`APPLIED_IN_INTEGRATION_WORKTREE`** (Commit permission = `none`; awaiting human Sprint 1 review & Sprint 2 authorization).

---

## Sprints 2–8 — Acceptance Ledger Status

| Sprint | Title | Status | Blocking Prerequisites |
| :---: | :--- | :---: | :--- |
| Sprint 2 | Unified Control Engine | `NOT_STARTED` | Human acceptance of Sprint 1 + UCME uncommitted-WT layer decision |
| Sprint 3 | Cross-Framework Mapping | `NOT_STARTED` | Sprint 2 accepted + Content Authority (`CF-DEC-14`) + AI policy (`CF-DEC-06`) |
| Sprint 4 | Applicability | `NOT_STARTED` | Sprint 3 accepted |
| Sprint 5 | Assessment & Evidence | `NOT_STARTED` | Sprint 4 accepted + `CF-DEC-08` Quarantine Owner/Workflow |
| Sprint 6 | Version Management | `NOT_STARTED` | Sprint 5 accepted |
| Sprint 7 | Enterprise UI (12 Screens) | `NOT_STARTED` | Sprint 6 accepted + `CF-DEC-03` Preview Policy + Product/Legal review |
| Sprint 8 | Integration & Assurance | `NOT_STARTED` | Sprints 2–7 accepted + `AIG-DEC-007` merged + Named Independent Reviewer |
