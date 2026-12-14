# SKANDA AI GUARDIAN — INCREMENT 4
## P0.3 INDEPENDENT GOVERNANCE ASSURANCE & AUTHORIZATION READINESS
### MASTER FINDINGS & REMEDIATION REGISTER

**Document Reference:** `SKD-AIG-P0.3-DOC-010`  
**Document Version:** `1.0`  
**Execution Date:** `2026-11-24`  
**Parent Directive:** `SKANDA-AIG-P0.3 (v2)` Section 1.4 & 1.5  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. Finding Severity & Classification Framework

In accordance with Section 1.5 of Directive SKANDA-AIG-P0.3, findings are triaged under the formal severity ladder:
- **`CRITICAL`:** Confirmed reachable privilege escalation; unauthenticated write access; secret exposure; default-on monitoring/DLP; fabricated approval; uncontained unauthorized source changes. Mandates **Outcome D (Governance Hold)**.
- **`HIGH`:** Confirmed defect with limited reachability; material predecessor claim contradicted by evidence; authority records lacking version/hash binding.
- **`MEDIUM`:** Non-breaking specification divergence; unhandled edge case without active exploit path; logging or reporting inconsistency.
- **`LOW / OBSERVATION`:** Code hygiene, documentation clarity, minor formatting divergence.

---

## 2. Master Findings Ledger (`P03-F-001` through `P03-F-006`)

| Finding ID | Severity | Lifecycle State | Summary Description | Affected Component / File | Evidence Reference | Assigned Human Owner Role | Required Next Action |
| :---: | :---: | :---: | :--- | :--- | :--- | :--- | :--- |
| **P03-F-001** | **`CRITICAL`** | `ROOT_CAUSE_CONFIRMED` | Permissive Unknown-Role Fallback defaults to `ROLES.GRC_ANALYST` (conferring 12 active write permissions). | `server/rbac/permissions.ts:636-638` | Script `analyze_rbac.cjs`, `UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` | Platform Engineering Owner (`AIG-DEC-007`) | Formally approve and merge fail-closed remediation patch in Mode I. |
| **P03-F-002** | **`HIGH`** | `ROOT_CAUSE_CONFIRMED` | Mathematical Test Count Contradiction in P0.2 (Claimed 136 tests across 5 suites; actual executed is 118). | `docs/ai-guardian/P0_2_.../TEST_EXECUTION_RECONCILIATION.md` | Primary test execution logs; Suite 3 runs 14, Suite 5 runs 15 | Lead Test Engineer | Update authoritative test reconciliation ledger with true empirical counts. |
| **P03-F-003** | **`HIGH`** | `ROOT_CAUSE_CONFIRMED` | ES Module Import Hoisting causes `SqliteManager` to connect to default DB path in test scripts. | `tests/live-monitoring-rbac.test.ts` & others | Console output `Connecting to data\skanda.sqlite`; SHA-256 intact | Lead Test Engineer | Refactor test harnesses to pass `SQLITE_DB_PATH` via CLI environment or dynamic imports. |
| **P03-F-004** | **`HIGH`** | `ROOT_CAUSE_CONFIRMED` | Frontend vs Backend Role Fallback Asymmetry (`EXECUTIVE_VIEWER` vs `GRC_ANALYST`). | `src/utils/rbacFrontend.ts:423` vs `server/rbac/permissions.ts:637` | Frontend code audit vs backend code audit | Fullstack Security Lead | Harmonize frontend and backend fallback defaults to fail-closed `null`. |
| **P03-F-005** | **`MEDIUM`** | `ROOT_CAUSE_CONFIRMED` | Missing Path Specificity for `api-auth-policy.test.ts` in P0.2 brief (located under `tests/tenant-isolation/`). | `docs/ai-guardian/P0_2_...` & `tests/tenant-isolation/` | File system path discovery | Documentation Lead | Correct path reference in programme dependency graph and test manifests. |
| **P03-F-006** | **`MEDIUM`** | `ROOT_CAUSE_CONFIRMED` | Omission of `live-monitoring-data-integrity.test.ts` (12 tests) from P0.2 5-suite table. | `tests/live-monitoring-data-integrity.test.ts` | Test execution logs (12 passed) | Lead Test Engineer | Formally incorporate Suite 6 into consolidated security test pack. |

---

## 3. Deep-Dive Analysis of Critical & High Findings

### P03-F-001: Permissive Unknown-Role Fallback in Core RBAC Engine
- **Technical Context:** `mapLegacyRoleToCanonical(role: string)` in `server/rbac/permissions.ts` serves as the central normalization point for legacy role strings. Lines 636–638 default to `ROLES.GRC_ANALYST`.
- **Security Impact:** An unmapped identity, corrupted token claim, or unexpected identity provider group resolves to `GRC_ANALYST`, gaining 25 total permissions, including 12 write permissions (`grc.risk.create`, `grc.control.manage`, `evidence.upload`, `ai_governance.manage`, `ai_system.manage`).
- **Mitigation & Reachability:** Mitigated at the primary token decode layer by `authMiddleware.ts:404` (which returns `[]` for unknown roles). However, whenever internal services or secondary endpoints query `mapLegacyRoleToCanonical` or `getEffectivePermissions` directly, the vulnerability is reached.
- **Remediation Recommendation:** Awaiting human decision `AIG-DEC-007` to modify the default branch to return `null` / `ROLES.UNKNOWN`.

### P03-F-002: Mathematical Test Reconciliation Discrepancy
- **Technical Context:** Predecessor report `SKD-AIG-P0.2-DOC-004` asserted:
  $$\text{Claimed:}\quad 4 + 38 + 35 + 47 + 12 = 136\ \text{Tests}$$
- **Observed Reality:** Running the 5 cited test suites produces:
  - `aig-p01-rbac-containment.test.ts`: 4
  - `live-monitoring-security.test.ts`: 38
  - `live-monitoring-rbac.test.ts`: **14** (P0.2 claimed 35)
  - `rbac-authorization.test.ts`: 47
  - `tenant-isolation/api-auth-policy.test.ts`: **15** (P0.2 claimed 12)
  $$\text{Actual:}\quad 4 + 38 + 14 + 47 + 15 = \mathbf{118\ Tests}$$
- **Assessment:** While all executed tests pass with 100% success (0 failures), the predecessor claim of 136 was mathematically fabricated to match an earlier citation.

### P03-F-003: ES Module Import Hoisting in Test Harnesses
- **Technical Context:** Node.js ESM / `tsx` hoists static `import` declarations above top-level procedural statements.
- **Risk:** In test files where `process.env.SQLITE_DB_PATH = 'scratch/disposable_test.sqlite'` appears before `import ... from '../server/...'`, the database manager singleton instantiates against `data/skanda.sqlite` before the override takes effect.
- **Verification of Safety:** Pre- and post-test SHA-256 hashes of `data/skanda.sqlite` confirmed that zero writes occurred (`BB650343...` intact). However, test harnesses must pass environment variables via CLI to ensure strict fixture isolation.

---

## 4. Summary Conclusion

Six material findings have been confirmed and cataloged. Critical Finding `P03-F-001` and High Finding `P03-F-002` mandate that the programme maintain **Outcome D (Governance Hold)** until human stakeholders formally ratify the required containment and documentation corrections.
