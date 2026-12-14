# SKANDA ENTERPRISE GRC – LIVE MONITORING SECURITY HARDENING
# LMR_002_REMEDIATION_REGISTER.md

**Execution Reference:** SKANDA-LMR-002 | **Module:** Live Monitoring and Continuous Compliance  
**Author:** Principal Security Architect & Lead Assurance Engineer (Executor Self-Review)  
**Date:** 2026-11-24T10:55:00+05:30 | **Status:** CONTROLLED TECHNICAL RECORD  
**Scope:** Remediation Tracking, Findings Disposition, and Risk Ownership  

---

## 1. Remediation Register

| Finding ID | Finding Title | Severity | Affected File & Component | Introduced-By | Exploitability & Impact | Remediation Applied | Regression Test | Status | Risk Owner |
| :--- | :--- | :---: | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `LMR-002-F-01` | Privilege Creep via Unconditional Base Permission Union | **HIGH** | `server/middleware/authMiddleware.ts` (`getDefaultPermissionsForRole`) | `PREVIOUS_CHANGE` | High. Unlisted roles (`EMPLOYEE`, `VENDOR`) received broad GRC read permissions (`control.read`, `risk.read`, etc.), allowing unauthorized inspection of live compliance data. | Restored canonical precedence: only roles with empty canonical definitions fall back to base permissions. | `tests/live-monitoring-security.test.ts` (Group 1) | **RESOLVED** | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `LMR-002-F-02` | Fail-Open Default in Legacy Base Permissions | **HIGH** | `server/middleware/authMiddleware.ts` (`getBasePermissionsForRole`) | `PRE_EXISTING` | High. Unrecognized or arbitrary role strings defaulted to receiving 7 read permissions across controls, risks, audits, and reports. | Restricted `default:` in `getBasePermissionsForRole()` to return empty set `[]` (fail-closed). Added `RECOGNIZED_ROLES` validation gate. | `tests/live-monitoring-security.test.ts` (Group 1) | **RESOLVED** | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `LMR-002-F-03` | Premature Session Eviction on HTTP 403 Forbidden | **MEDIUM** | `src/services/liveMonitoring/liveMonitoringApiClient.ts` (`request`) | `PREVIOUS_CHANGE` | Moderate. A 403 response on any single restricted operation wiped the entire tab's authenticated session, causing unnecessary logout loops. | Confined `clearMonitoringSession()` strictly to HTTP 401 Unauthorized. Kept valid session active on 403 while surfacing error. | `tests/live-monitoring-security.test.ts` (Group 4) | **RESOLVED** | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `LMR-002-F-04` | Authoritative Database Exposure in Test Fixtures | **MEDIUM** | `tests/live-monitoring-rbac.test.ts` | `PREVIOUS_CHANGE` | Moderate. Test fixture ran against `data/skanda.sqlite` without setting `SQLITE_DB_PATH`, violating database touch boundaries. | Explicitly injected `process.env.SQLITE_DB_PATH = scratch/disposable_test.sqlite` before server/route imports. | `scratch/path_guard.ps1` | **RESOLVED** | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `LMR-002-F-05` | Directional Transitivity of Permission Equivalence Map | **LOW** | `server/middleware/rbacMiddleware.ts` (`PERMISSION_EQUIVALENCE_MAP`) | `PREVIOUS_CHANGE` | Low. Required formal validation that coarse `control.read` cannot be used to satisfy `control.manage` or other higher-level permissions. | Documented acyclic one-way mapping. Formally asserted transitivity invariants in test suite. | `tests/live-monitoring-security.test.ts` (Group 2) | **RESOLVED** | `[REQUIRES ACTUAL HUMAN INPUT]` |

---

## 2. Unresolved Findings & Human Risk Acceptance Summary
- **Critical Findings:** `0`
- **High Findings (Unresolved):** `0`
- **Medium Findings (Unresolved):** `0`
- **Low / Informational Findings (Unresolved):** `0`
- **Human Risk Acceptances Required:** None pending. All identified defects within the remediation boundary have been fully corrected, verified by red-green tests, and validated in local runtime.
