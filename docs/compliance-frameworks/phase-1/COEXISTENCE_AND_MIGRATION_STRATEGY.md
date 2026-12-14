# SKANDA ENTERPRISE GRC — COEXISTENCE & CROSS-PROGRAMME INTERFACE STRATEGY

**Document ID:** `SKD-CF-P1-012`  
**Key Invariants:** Existing ISO 27001/27701/42001 modules keep working untouched; zero tenant data migration in Sprints 1–8; zero unapproved copying of other programmes' dirty WT files (`§2.1`).

---

## 1. Existing ISO Module Anti-Corruption Layer (`ACL`)

- Existing ISO endpoints (`server/iso42001Routes.ts`, `/api/v1/compliance/iso27001/*`, `server/governanceFoundationRoutes.ts`) and UI (`ISO42001Workbench`, `ComplianceWorkspace`) remain intact and covered by regression gates (`iso42001-compliance-revalidation.test.ts`, `governance-foundation.test.ts`, `cross-framework-compliance-engine.test.ts`).
- The Unified Framework Engine interacts with ISO modules read-only via an adapter interface (exposing framework activation summaries and control posture tags into read models without mutating ISO operational tables).
- Any future tenant data consolidation from legacy ISO tables into `ufe_*` requires a separate owner-approved data migration plan outside Sprints 1–8.

---

## 2. Dependencies on Uncommitted Real-Working-Tree Modules (`HEAD=false`, `WT=true`)

Per Section `0.3.b` and `2.1`, the following reused platform capabilities live ONLY in the dirty working tree (`336` entries) and were **never copied** into `scratch/cf-phase-0-2-integration/`:

| Dependency | WT Path | Integration Stance for Phase 1 |
| :--- | :--- | :--- |
| **UCME Domain Types & Readiness** | `server/services/controlMapping/types.ts`, `readinessEngine.ts` | Build Sprint 2/3 against recorded domain contract (`RelationshipType`, `MappingValidationStatus`, `CoverageBand`); layer only upon owner merge / `REPO-BLOCKER-01` resolution |
| **UCME API & Schema** | `server/controlMappingRoutes.ts`, `migrations/013..016` | Reference migration `015`/`016` table names (`cm_common_control_objectives`, `cm_business_activities`) via foreign-key target interface once `CF-DEC-07` & trunk landing complete |
| **RBAC Fix (`UNIT-06`) & Entitlements** | `server/rbac/permissions.ts`, `EntitlementPort.ts` | Consume via `Phase1PermissionContract.ts` (`PROPOSED_UNMERGED`) and read-only `entitlementReader` injection hook until shared owners approve |
