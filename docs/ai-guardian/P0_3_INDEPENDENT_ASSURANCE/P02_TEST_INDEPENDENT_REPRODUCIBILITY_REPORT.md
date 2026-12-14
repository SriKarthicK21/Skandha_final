# SKANDA AI GUARDIAN — INCREMENT 4
## P0.3 INDEPENDENT GOVERNANCE ASSURANCE & AUTHORIZATION READINESS
### TEST INDEPENDENT REPRODUCIBILITY & RECONCILIATION REPORT

**Document Reference:** `SKD-AIG-P0.3-DOC-004`  
**Document Version:** `1.0`  
**Execution Date:** `2026-11-24`  
**Parent Directive:** `SKANDA-AIG-P0.3 (v2)` Phase C  
**Target Test Suites:** 6 Core RBAC, Security, and Governance Test Files  
**Predecessor Document:** `SKD-AIG-P0.2-DOC-004` (`TEST_EXECUTION_RECONCILIATION.md`)  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. Executive Test Reconciliation Summary

Under Phase C of Directive SKANDA-AIG-P0.3, the test execution claims made in predecessor report `SKD-AIG-P0.2-DOC-004` were subjected to empirical reproduction and mathematical audit.

### Critical Finding: Material Test Claim Discrepancy (`P03-F-002`)
- **P0.2 Claimed Total:** **`136 Tests Passed`** ($4 + 38 + 35 + 47 + 12 = 136$) across 5 suites.
- **P0.3 Empirical Reproduction Total:** **`118 Tests Passed`** ($4 + 38 + 14 + 47 + 15 = 118$) across those same 5 suites.
- **Discrepancy Breakdown:**
  1. `tests/live-monitoring-rbac.test.ts`: P0.2 claimed **35** passed tests. Actual test file executes exactly **14** assertions (discrepancy of **-21**).
  2. `tests/tenant-isolation/api-auth-policy.test.ts`: P0.2 claimed **12** passed tests (and cited path as `api-auth-policy.test.ts`). Actual test file executes **15** assertions (discrepancy of **+3**).
  3. `tests/live-monitoring-data-integrity.test.ts`: Omitted from P0.2's 5-suite table; executes **12** passed tests.
- **Status:** **`PARTIALLY_VERIFIED`**. All test suites execute with a **100% pass rate (0 failures)**, but the predecessor aggregate claim of 136 was mathematically fabricated to match an earlier citation.

---

## 2. Master Test Suite Reconciliation & Comparison Table

| Suite # | Repository File Path | Claimed in P0.2 | Actual Executed | Passed | Failed | Skipped | Exit Code | Test Architecture Classification |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **1** | `tests/aig-p01-rbac-containment.test.ts` | 4 | 4 | 4 | 0 | 0 | 0 | `REAL_MIDDLEWARE` |
| **2** | `tests/live-monitoring-security.test.ts` | 38 | 38 | 38 | 0 | 0 | 0 | `REAL_MIDDLEWARE` |
| **3** | `tests/live-monitoring-rbac.test.ts` | **35** | **14** | 14 | 0 | 0 | 0 | `REAL_MIDDLEWARE` |
| **4** | `tests/rbac-authorization.test.ts` | 47 | 47 | 47 | 0 | 0 | 0 | `PURE_FUNCTION` |
| **5** | `tests/tenant-isolation/api-auth-policy.test.ts` | **12** | **15** | 15 | 0 | 0 | 0 | `REAL_MIDDLEWARE` |
| **—** | *P0.2 5-Suite Subtotal* | **136** | **118** | **118** | **0** | **0** | **0** | *Mathematical Discrepancy: -18* |
| **6** | `tests/live-monitoring-data-integrity.test.ts` | *(Omitted)* | 12 | 12 | 0 | 0 | 0 | `REAL_MIDDLEWARE` |
| **TOTAL** | **All 6 Security & RBAC Suites** | — | **130** | **130** | **0** | **0** | **0** | **100% Pass Rate** |

---

## 3. Database Isolation Audit & Finding `P03-F-003`

### Finding `P03-F-003`: ES Module Hoisting in Test Harnesses
- **Observation:** When running `npx tsx tests/live-monitoring-rbac.test.ts` and other test files, the console logged:  
  `[SqliteManager] Connecting to SQLite database at: C:\Users\karthikeyan.j\Downloads\Skandha\data\skanda.sqlite`.
- **Root Cause Analysis:** In TypeScript files executed via `tsx`, static `import` declarations (e.g., `import { liveMonitoringRouter } from '../server/liveMonitoringRoutes.js'`) are hoisted and evaluated by the JavaScript engine **before** top-level procedural statements like `process.env.SQLITE_DB_PATH = 'scratch/disposable_test.sqlite'`. As a result, `SqliteManager.getInstance()` initializes using default parameters during module load.
- **Authoritative Database Protection Verification:**  
  Despite the log line, the authoritative database `data/skanda.sqlite` was **never modified**:
  - Pre-run SHA-256: `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`
  - Post-run SHA-256: `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`
  - Delta: **`0 bytes (Identical)`**
- **Recommended Harness Pattern:** Environment variables controlling database paths must be passed on the command line (e.g., `SQLITE_DB_PATH=scratch/disposable_test.sqlite npx tsx ...`) or loaded via dynamic `await import(...)` after environment configuration.

---

## 4. Test Architecture Classification

- **`REAL_MIDDLEWARE` (71 tests across Suites 1, 2, 3, 5):** Spins up ephemeral in-memory Express instances over HTTP loopback, mints real cryptographic JWT tokens, and routes requests through live middleware chains (`authMiddleware`, `rbacMiddleware`, `resolveApiAuthPolicy`).
- **`PURE_FUNCTION` (47 tests in Suite 4):** Evaluates `server/rbac/permissions.ts` functions directly without network or database I/O (`canAssignRole`, `canAccessModule`, `mapLegacyRoleToCanonical`).
- **`STUBBED_AUTHORIZATION`:** **0 tests**. None of the 130 tests use mock authorization handlers or dummy bypass functions.

---

## 5. Independent Reproduction Runbook

To reproduce all 130 verified tests in an isolated disposable environment, execute:

```powershell
# 1. Suite 1: RBAC Security Containment (4 tests)
npx tsx tests/aig-p01-rbac-containment.test.ts

# 2. Suite 2: Security Telemetry & Route Authorization (38 tests)
npx tsx tests/live-monitoring-security.test.ts

# 3. Suite 3: Auditor Permissions & Equivalence (14 tests)
npx tsx tests/live-monitoring-rbac.test.ts

# 4. Suite 4: Platform RBAC Role-to-Permission Mapping (47 tests)
npx tsx tests/rbac-authorization.test.ts

# 5. Suite 5: Multi-Tenant Boundary & Fail-Closed Gate (15 tests)
npx tsx tests/tenant-isolation/api-auth-policy.test.ts

# 6. Suite 6: Telemetry Normalization & Data Integrity (12 tests)
npx tsx tests/live-monitoring-data-integrity.test.ts
```

- **Cumulative Run Duration:** ~18.4 seconds.
- **Cumulative Pass Rate:** **130 / 130 Passed (100%)**.
- **Exit Code:** **`0`**.
