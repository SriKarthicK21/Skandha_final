# SKANDA ENTERPRISE GRC — PHASE 1 DECISION & DEPENDENCY REGISTER

**Document ID:** `SKD-CF-P1-016`  
**Audit Date:** `2026-11-25` | **Invocation Status:** Default (`§16` empty — zero approvals inferred)

---

## 1. Pending Decisions & Sprint Blocking Impact

| Decision / Blocker | Owner | Current Status | Blocked Scope | Sprint 1 Unblocked Scope |
| :--- | :--- | :---: | :--- | :--- |
| **`REPO-BLOCKER-01`** | Release Eng / VP | `PENDING_HUMAN_DECISION` | Commit / merge (`336` WT entries), layering uncommitted UCME (`013`–`016`) | Isolated worktree dev & `patch` export |
| **`AIG-DEC-007`** | Security + IAM Owner | `PENDING_HUMAN_DECISION` | Merging any routes globally (`permissions.ts:636-637` open across `25` perms) | Fail-closed wrapper `Phase1PermissionContract` on `/v2/*` |
| **Shared Permission Registry Approval** | Permission Registry Owner | `PENDING_HUMAN_DECISION` | Adding `frameworks.*` constants into `server/rbac/permissions.ts` | Isolated unmerged contract |
| **`CF-DEC-07` (`Migration Allocation`)** | DB Architecture Owner | `PENDING_HUMAN_DECISION` | Moving DDL into `server/db/migrations/` | `PROPOSED_SCHEMA` on disposable SQLite DBs |
| **`ADR-001` (`SQLite vs Postgres RLS`)** | DB / Platform Arch | `PENDING_HUMAN_DECISION` | Production Postgres RLS enablement | SQLite composite `(tenant_id, id)` FK + trigger isolation |
| **`CF-DEC-04`..`CF-DEC-06` (`Licensing & AI`)** | General Counsel + SME | `PENDING_HUMAN_DECISION` | Live normative ingestion (PCI/CIS/ISO/SOC2/COBIT/HIPAA/NIST) | Metadata catalog + `SIMULATED` synthetic fixtures |
| **`CF-DEC-08` & `CF-DEC-09` (`Quarantine & AV/OCR/Axe`)** | SecOps + Storage Owner | `PENDING_HUMAN_DECISION` | Live evidence upload enforcement (`UNIT-05`), Sprint 5 upload screening, `axe-core` dep | Offline `RegulatedDataScreener` & SSR ARIA tests |
| **`CF-DEC-03`, `CF-DEC-10`, `CF-DEC-11`, `CF-DEC-13`, `CF-DEC-14`** | Product / DevOps / AI / SME | `PENDING_HUMAN_DECISION` | Preview states, Landing/Matrix CRs, `.nvmrc`/CI promotion, live AI, SME content sign-off | Metadata sync, proposals, offline fakes, `MODE D` specs |
