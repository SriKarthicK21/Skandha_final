# SKANDA AI GUARDIAN — INCREMENT 4
## P0.2 GOVERNANCE DECISION PACK & IMPLEMENTATION FREEZE
### WORKING TREE ATTRIBUTION & FILE FORENSICS REPORT

**Document Reference:** `SKD-AIG-P0.2-DOC-005`  
**Document Version:** `0.1`  
**Creation Date:** `2026-11-24`  
**Execution Reference:** `SKANDA-AIG-P0.2`  
**Parent Programme:** `SKANDA-AIG-P0.1` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Evidence References:** `WORKING_TREE_INVENTORY.csv`, `git status --porcelain`  
**Current Status:** `ATTRIBUTION_INVENTORY_COMPLETED`  
**Responsible Owner Role:** `to be assigned` (Configuration Manager & DevOps Lead)  
**Approval Status:** `NOT_APPROVED – PENDING`  
**Change History:**  
- `2026-11-24`: Initial compilation and programme attribution of the 269 working tree files.

---

## 1. WORKING TREE SUMMARY & FORENSIC METRICS

Execution of `git status --porcelain` in the main repository identified **269 uncommitted files** (63 modified, 188 untracked, 9 staged).

- **Companion CSV File:** [WORKING_TREE_INVENTORY.csv](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/WORKING_TREE_INVENTORY.csv)  
  Records exact relative paths, git status, file category, programme attribution, AI Guardian relevance, authorization evidence, inclusion risk, byte size, and SHA-256 digest for every file.

---

## 2. BREAKDOWN BY WORKSTREAM ATTRIBUTION

| Programme / Workstream | File Count | AI Guardian Relevance | Authorization Directive Evidence | Primary File Path Areas |
|---|---|---|---|---|
| **AI Guardian (P0 / P0.1)** | **54** | `DIRECT` | `SKANDA-AIG-P0`, `SKANDA-AIG-P0.1` | `docs/ai-guardian/`, `server/services/aiGuardian/`, `tests/aig-p01-rbac-containment.test.ts` |
| **Shared Platform Core** | **7** | `SHARED_PLATFORM` | Cross-Programme Infrastructure | `server/middleware/rbacMiddleware.ts`, `server/rbac/permissions.ts`, `server.ts`, `index.html` |
| **Live Monitoring & Compliance** | **9** | `SHARED_PLATFORM` | `SKANDA-LMR-002`, `SKANDA-LMR-003` | `server/services/liveMonitoring/`, `server/liveMonitoringRoutes.ts`, `docs/live-monitoring/` |
| **Policy Generation** | **6** | `UNRELATED` | `SKANDA-PPG-001` through `PPG-003` | `server/policyGenerationRoutes.ts`, `server/services/PolicyAiGeneratorService.ts` |
| **Landing Transformation** | **8** | `UNRELATED` | `SKANDA-LPT-STAGE-0`, `STAGE-1` | `docs/landing-transformation/`, `docs/landing-transformation/stage-1/landing-stage-1.patch` |
| **Unattributed / Platform Scaffolding** | **185** | `UNDETERMINED` | `NONE_FOUND` (Pre-existing untracked work) | `docs/design/`, `reports/`, legacy drafts, untracked docs |
| **Total Inventory** | **269** | — | — | — |

---

## 3. BREAKDOWN BY CHANGE CATEGORY

| Category | Count | Description |
|---|---|---|
| **Source Files (`.ts`, `.tsx`, `.js`)** | 81 | Application business logic, controllers, and components. |
| **Documentation (`.md`)** | 67 | Governance reports, architecture designs, threat models. |
| **Test Suites (`*.test.ts`, `tests/`)** | 28 | Unit, integration, and security regression test files. |
| **Configuration (`.json`, `.yaml`)** | 13 | Package configs, linter configs, tsconfig. |
| **Database Migrations (`.sql`)** | 4 | Schema migrations (e.g. `013_cross_framework.sql`). |
| **Generated Assets (`.png`, `.patch`)** | 2 | Patch deliverable and screenshot artifacts. |
| **Other / Binary Data** | 74 | Word documents, PDF references, untracked binaries. |
| **Total** | **269** | — |

---

## 4. INCLUSION RISK IN UNRELATED RELEASES

In accordance with Section 4 A3 of Directive v2:
- **`HIGH RISK` (70 files):** Contains AI Guardian source (`server/services/aiGuardian/`), capability locks (`activationLock.ts`), database migrations, and shared platform RBAC/authentication modules (`server/middleware/rbacMiddleware.ts`, `server/rbac/permissions.ts`). Accidental inclusion in an unrelated production release could expose unvetted endpoints.
- **`MEDIUM RISK` (6 files):** Shared policy generation services and test helpers.
- **`LOW RISK` (193 files):** Standalone documentation files, audit reports, landing transformation records, and unreferenced design notes.

---

## 5. UNATTRIBUTED FILES ANALYSIS

185 files could not be definitively linked to an active directive due to missing commit authorship records and absent change-request registers.
- **Required Evidence for Attribution:** Git commit history reconciliation, developer interview, or retrofitted change request (CR) numbering.
- **Action Taken:** In strict compliance with Section 4 A3, **zero files were deleted, reset, stashed, or moved**. All files remain preserved in the host working tree.
