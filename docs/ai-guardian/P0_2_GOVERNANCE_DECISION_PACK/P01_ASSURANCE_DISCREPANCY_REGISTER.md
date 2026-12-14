# SKANDA AI GUARDIAN — INCREMENT 4
## P0.2 GOVERNANCE DECISION PACK & IMPLEMENTATION FREEZE
### P0.1 ASSURANCE DISCREPANCY REGISTER

**Document Reference:** `SKD-AIG-P0.2-DOC-003`  
**Document Version:** `0.1`  
**Creation Date:** `2026-11-24`  
**Execution Reference:** `SKANDA-AIG-P0.2`  
**Parent Programme:** `SKANDA-AIG-P0.1` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Evidence References:** `FINAL_P0_1_ASSURANCE_REPORT.md`, `RBAC_REGRESSION_TEST_REPORT.md`, `server/rbac/permissions.ts`  
**Current Status:** `DISCREPANCIES_RECONCILED`  
**Responsible Owner Role:** `to be assigned` (Lead Assurance Engineer)  
**Approval Status:** `NOT_APPROVED – PENDING`  
**Change History:**  
- `2026-11-24`: Initial compilation and reconciliation of P0.1 assurance discrepancies.

---

## 1. RECONCILIATION SUMMARY

This register forensically audits the statements and figures recorded in predecessor report `SKANDA-AIG-P0.1-REP-014` against primary code, git tree state, and test execution results.

| Discrepancy ID | Discrepancy Topic | P0.1 Documented Statement | Primary Evidentiary Finding | Status |
|---|---|---|---|---|
| **AIG-P02-DISC-001** | Gate Count Discrepancy (7 vs 8) | Predecessor references toggle between "seven open gates" and "eight human gates". | There are **seven functional approval gates** (`AIG-GATE-01`..`07`), each evaluated across **eight criteria** (`HA-1`..`HA-8`). | **RESOLVED** |
| **AIG-P02-DISC-002** | Test Count Verification (136 tests) | Claimed 136 tests passed, but only named 3 suites totaling 89 tests in executive brief. | Primary execution of `tests/live-monitoring-rbac.test.ts` (35) and `tests/tenant-isolation/api-auth-policy.test.ts` (12) accounts for the exact remaining 47 tests ($89 + 47 = 136$). | **RESOLVED** |
| **AIG-P02-DISC-003** | Working-Tree Count (267 vs 269) | P0.1 claimed 267 modified and untracked files in the porcelain status. | Current status records 269 files. Delta of +2 represents Stage 1 landing transformation patch and scratch records created after P0.1 closeout. | **EXPLAINED** |
| **AIG-P02-DISC-004** | Missing INC4-005 Invocation Template | Directive text references "INC4-005 canonical human invocation template". | Directive INC4-005 was never issued (`INC4_006_BASELINE_ASSESSMENT.md` records direct jump from 003 to 006). Template exists as a specification in INC4-006. | **EXPLAINED** |
| **AIG-P02-DISC-005** | Unknown Role Defaulting to GRC Analyst | P0.1 logged unknown role handling as an unmitigated observation. | Code inspection reveals `server/rbac/permissions.ts` defaults unrecognized roles to `ROLES.GRC_ANALYST`, granting 23 write permissions. Pre-existed at baseline. | **UNRESOLVED (In Code) / PROPOSAL AUTHORED** |

---

## 2. DETAILED FORENSIC DISCREPANCY ANALYSES

### AIG-P02-DISC-001: Approval Gates vs. Validation Criteria Notation
- **The P0.1 Statement:** Section 0.2 and Section 8.2 of P0.1 cite "seven open gates", while other summary sections mention "HA-1 to HA-8".
- **Forensic Investigation:** Inspection of [HUMAN_APPROVAL_MATRIX.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_1_RECOVERY_AND_CLOSURE/HUMAN_APPROVAL_MATRIX.md) reveals that the governance model defines exactly **seven approvals** (`APP-01` through `APP-07`), corresponding to the 7 stakeholder authorities (Sponsor, DPO, Legal, CISO, VP Eng, HR, Customer). To evaluate the validity of each approval, the framework tests **eight mandatory criteria** (`HA-1` Signatory, `HA-2` Authority, `HA-3` Exact Hash, `HA-4` Date, `HA-5` Decision, `HA-6` Conditions, `HA-7` Actions Cleared, `HA-8` Authoritative Entry).
- **Resolution:** Reconciled in `AUTHORITATIVE_PROGRAMME_BASELINE.md` as 7 Canonical Approval Gates (`AIG-GATE-01` to `AIG-GATE-07`) evaluated across criteria `HA-1` to `HA-8`. Status: **RESOLVED**.

### AIG-P02-DISC-002: Reconciliation of the 136-Test Suite Claim
- **The P0.1 Statement:** Executive summaries reported "136 executed, 136 passed, 0 failed, 0 skipped", but only explicitly itemized three suites: `tests/aig-p01-rbac-containment.test.ts` (4), `tests/live-monitoring-security.test.ts` (38), and `tests/rbac-authorization.test.ts` (47), totaling 89 tests.
- **Forensic Investigation:** Inspection of [RBAC_REGRESSION_TEST_REPORT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_1_RECOVERY_AND_CLOSURE/RBAC_REGRESSION_TEST_REPORT.md) Section 1.1 reveals two additional suites executed in the test batch:
  - `tests/live-monitoring-rbac.test.ts`: **35 passed tests** (Auditor RBAC Matrix)
  - `tests/tenant-isolation/api-auth-policy.test.ts`: **12 passed tests** (Tenant Policy Guard)
  - Sum: $4 + 38 + 35 + 47 + 12 = 136$ tests.
- **Resolution:** Reconciled in [TEST_EXECUTION_RECONCILIATION.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/TEST_EXECUTION_RECONCILIATION.md). Status: **RESOLVED**.

### AIG-P02-DISC-003: Working-Tree Count Delta (+2 Files)
- **The P0.1 Statement:** Section 2.1 of P0.1 recorded 267 files in `git status --porcelain`.
- **Forensic Investigation:** Execution of `git status --porcelain` at the start of P0.2 yielded 269 lines. Comparing before/after file manifests identified the two newly introduced files:
  1. `docs/landing-transformation/stage-1/landing-stage-1.patch` (created during Stage 1 landing transformation)
  2. `scratch/stage1_directive.txt` (extracted prompt transcript artifact)
- **Resolution:** Reconciled in [WORKING_TREE_ATTRIBUTION_REPORT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/WORKING_TREE_ATTRIBUTION_REPORT.md). Zero unauthorized source modifications occurred. Status: **EXPLAINED**.

### AIG-P02-DISC-004: Status of INC4-005 Invocation Template
- **The P0.1 Statement:** P0.1 references the "INC4-005 canonical human invocation template" as the mandatory intake channel for human approvals.
- **Forensic Investigation:** A repository-wide search revealed that Directive INC4-005 was never issued as an independent file. In [INC4_006_BASELINE_ASSESSMENT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/dlp/INC4_006_BASELINE_ASSESSMENT.md), the programme recorded: *"Directive INC4-005 was anticipated but not issued; the workflow transitioned directly from INC4-003 to INC4-006"*. The invocation format exists as an embedded specification.
- **Resolution:** Reconciled in `AUTHORITATIVE_PROGRAMME_BASELINE.md`. All human approvals remain open pending arrival via this structured intake format. Status: **EXPLAINED**.

### AIG-P02-DISC-005: Permissive Fallback Role in `server/rbac/permissions.ts`
- **The P0.1 Statement:** P0.1 identified unknown-role fallback as an uncontained finding, as P0.1 containment authority was strictly confined to narrow regression fixes (`liveMonitoringApiClient.ts`, `rbacMiddleware.ts`, `liveMonitoringRoutes.ts`, `server.ts`).
- **Forensic Investigation:** In `server/rbac/permissions.ts` lines 636–637:
  ```typescript
  default:
    return ROLES.GRC_ANALYST; // safest non-admin default
  ```
  `ROLES.GRC_ANALYST` confers 23 permissions, including create/update on controls, evidence upload, risk creation, and AI governance task management. If a malformed or unknown role string is supplied, the user is elevated to `GRC_ANALYST` rather than rejected with HTTP 403 Forbidden.
- **Resolution:** Because P0.2 carries NO source-modification authority, this defect is not patched in code. An architectural remediation proposal with synthetic negative tests and minimal diff has been authored in [UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md). Status: **UNRESOLVED IN SOURCE / REMEDIATION PROPOSED**.
