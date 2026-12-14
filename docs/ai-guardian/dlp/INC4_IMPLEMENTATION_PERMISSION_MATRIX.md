# SKANDA ENTERPRISE AI GUARDIAN – IMPLEMENTATION PERMISSION MATRIX
## Evaluation of Activity Authorizations (Rows 1 through 19) and Workstream Dependency Mapping

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-003` (Sections 5, 8)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Audit Timestamp:** `2026-11-20T08:35:00.000Z`
- **Standing Rule:** In accordance with Section 5, any unpopulated permission field defaults to **NO**. A value of YES authorizes only the stated activity within Increment 4 scope. Rows 13 through 19 are strictly outside Increment 4 scope and are never performed by the executor.

---

## 1. Permission Matrix Evaluation Table

| # | Activity Scope | Enforced Constraint | Human Value | Evaluated Status | Operational & Workstream Effect |
|:---|:---|:---|:---|:---|:---|
| **1** | Modify application source (`server/**`, `extension/lib/**`, `src/**`) | Required for MODE I | Blank `[ ]` | **NO (DEFAULT)** | **MANDATES MODE D**. Zero application source changes permitted. |
| **2** | Add `packages/dlp-engine` workspace package | Required for MODE I | Blank `[ ]` | **NO (DEFAULT)** | **MANDATES MODE D**. Shared package creation blocked. |
| **3** | Add or remove extension dependencies | Blocks parser workstream if NO | Blank `[ ]` | **NO (DEFAULT)** | Blocks new parser library installation (`extension/package.json`). |
| **4** | Update lockfiles (`package-lock.json`) | Requires Row 2 or 3 | Blank `[ ]` | **NO (DEFAULT)** | Lockfiles remain 100% frozen. |
| **5** | Modify extension manifest (`wxt.config.ts`) | Offscreen permission only | Blank `[ ]` | **NO (DEFAULT)** | Offscreen document manifest permission blocked. |
| **6** | Add Chrome Offscreen Document entrypoint | Requires Row 5 | Blank `[ ]` | **NO (DEFAULT)** | Offscreen parsing entrypoint blocked. |
| **7** | Dynamic tests in throwaway Chromium profile | Required for PASS gate | Blank `[ ]` | **NO (DEFAULT)** | Dynamic browser fixture tests blocked. |
| **8** | Public web retrieval for official specs/advisories | Retrieval scope only | Blank `[ ]` | **NO (DEFAULT)** | External network retrieval blocked; local specs only. |
| **9** | Migrations on disposable test databases | Fresh disposable DBs only | Blank `[ ]` | **NO (DEFAULT)** | Migration rehearsals on disposable DBs blocked. |
| **10**| Disposable PostgreSQL instance for RLS | Name by reference | Blank `[ ]` | **NO (DEFAULT)** | PostgreSQL RLS verification remains `NOT_VERIFIED`. |
| **11**| Git commit on `ai-guardian/gate-3b` | BRANCH-ONLY, own files | Blank `[ ]` | **NO (DEFAULT)** | Working tree only; zero commits permitted. |
| **12**| Access to live commercial AI platforms | Human-only task | Blank `[ ]` | **NO (DEFAULT)** | Real-world platform testing prohibited for AI agent. |
| **13**| Modify authoritative database (`data/skanda.sqlite`)| Prohibited | Blank `[ ]` | **NO (DEFAULT)** | Database is read-only and preserved bit-identically. |
| **14**| Apply persistent database migrations | Prohibited | Blank `[ ]` | **NO (DEFAULT)** | No database schema migrations executed. |
| **15**| Deploy to staging environment | Outside Increment 4 | Blank `[ ]` | **NO (DEFAULT)** | Staging deployment prohibited. |
| **16**| Deploy to production environment | Outside Increment 4 | Blank `[ ]` | **NO (DEFAULT)** | Production deployment prohibited. |
| **17**| Unlock server-side capabilities | Two-person governance | Blank `[ ]` | **NO (DEFAULT)** | All capabilities remain strictly `LOCKED`. |
| **18**| Publish extension externally / to store | Outside Increment 4 | Blank `[ ]` | **NO (DEFAULT)** | External publication prohibited. |
| **19**| Git push to remote repository | Outside Increment 4 | Blank `[ ]` | **NO (DEFAULT)** | Remote git push prohibited. |

---

## 2. Workstream Dependency Impact Analysis

Under Section 5:
1. **Absence of YES on Rows 1 and 2:** Directly enforces **MODE D (Design Only)**. No code changes, package creations, or test additions may occur.
2. **Absence of YES on Rows 3, 5, and 6:** The attachment inspection workstream (WS-8) is **`BLOCKED_BY_DEPENDENCY`** for implementation.
3. **Absence of YES on Row 7:** Precludes executing browser fixture tests in a throwaway profile. The ultimate acceptance gate for implementation cannot achieve `PASS` until dynamic fixture tests are authorized.
4. **Rows 13 to 19:** Re-affirmed as non-negotiable prohibitions. Even if a human were to enter YES on rows 13 through 19, the executor cannot act upon them under this directive.
