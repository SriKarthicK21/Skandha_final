# SKANDA ENTERPRISE GRC – LIVE MONITORING SECURITY HARDENING
# LMR_002_ROLE_AUTHORIZATION_MATRIX.md

**Execution Reference:** SKANDA-LMR-002 | **Module:** Live Monitoring and Continuous Compliance  
**Author:** Principal Security Architect & Lead Assurance Engineer (Executor Self-Review)  
**Date:** 2026-11-24T10:53:00+05:30 | **Status:** CONTROLLED TECHNICAL RECORD  
**Scope:** Actual Role Effective Permissions, Capability Behavior, and Expectation Classes  

---

## 1. Actual Roles & Capability Behavior Matrix

This matrix evaluates all actual roles discovered in the repository against the six core Live Monitoring capabilities.
- **Expectation Classes:**
  - `DENY_EXPECTED`: Hard criteria (Auditor cannot mutate; unprivileged roles denied).
  - `SCOPE_EXPECTED`: Permitted within authenticated tenant scope.
  - `NOT_APPLICABLE`: Feature not present in domain model.
  - `EXPECTATION_NOT_DEFINED`: Unspecified policy marked for human governance (`[REQUIRES ACTUAL HUMAN INPUT]`).

| Role Identifier | Role Family | Actual Effective Permissions | Capability 1: Read Monitoring | Capability 2: Read Findings | Capability 3: Read Controls | Capability 4: Manage Rules | Capability 5: Modify Findings | Capability 6: Identity Reveal | Expectation Status |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| `SUPER_ADMINISTRATOR` | Platform Governance | All platform + tenant permissions (`admin.all`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `CISO` | Security Leadership | 75 canonical permissions (`ciso.*`, `control.manage`, `capa.manage`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `INTERNAL_AUDITOR` | Independent Assurance | 29 canonical permissions (`audit.*`, `grc.*.read`, `evidence.verify`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Read-only guarantee verified) |
| `AUDITOR` | Legacy Audit Persona | 29 canonical permissions (aliased to `INTERNAL_AUDITOR`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Read-only guarantee verified) |
| `EXTERNAL_AUDITOR` | Third-Party Audit | 12 canonical permissions (`external_auditor.*`, `evidence.read`) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Scoped to formal audit engagements) |
| `PLATFORM_AUDITOR` | Platform Oversight | 12 canonical permissions (aliased to `EXTERNAL_AUDITOR`) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Scoped to formal audit engagements) |
| `GRC_ADMINISTRATOR` | Tenant Operations | 42 canonical permissions (`admin.users.*`, `grc.*`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `GRC_ANALYST` | Operations Analyst | 26 canonical permissions (`grc.task.*`, `grc.control.manage`) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `CONTROL_OWNER` | Line Contributor | 30 canonical permissions (aliased to `GRC_ANALYST` base) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `RISK_OWNER` | Risk Management | 30 canonical permissions (aliased to `GRC_ANALYST` base) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | PERMITTED (200) | N/A (No PII) | `SCOPE_EXPECTED` |
| `EXECUTIVE_VIEWER` | Executive Oversight | 10 canonical permissions (`executive.*`, `reports.read`) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `EXPECTATION_NOT_DEFINED` |
| `READ_ONLY` | Read-Only Viewer | 10 canonical permissions (`executive.*`, `reports.read`) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `EXPECTATION_NOT_DEFINED` |
| `EMPLOYEE` | Standard Employee | 26 canonical permissions (standard contributor) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Remediated F-01: no live monitoring access) |
| `VENDOR` | External Contractor | 26 canonical permissions (standard contributor) | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | **DENIED (403)** | N/A (No PII) | `DENY_EXPECTED` (Remediated F-01: no live monitoring access) |
| Unknown Role | Unregistered String | 0 permissions (Fail-Closed) | **DENIED (401/403)**| **DENIED (401/403)**| **DENIED (401/403)**| **DENIED (401/403)**| **DENIED (401/403)**| N/A (No PII) | `DENY_EXPECTED` (Remediated F-02: zero permissions) |

---

## 2. Hard Criteria Evaluation

1. **Auditor Read-Only Guarantee:**
   - Both `INTERNAL_AUDITOR` and `AUDITOR` possess read permissions (`control.read` satisfied via `audit.control.read` and `grc.control.read`).
   - Neither role holds `control.manage`, `capa.manage`, or `capa.close`.
   - **Verification:** `tests/live-monitoring-security.test.ts` (Group 4) confirmed that all 10 mutating endpoints return HTTP 403 Forbidden.
2. **Employee & Vendor Containment:**
   - Prior to remediation, `EMPLOYEE` and `VENDOR` were granted `control.read` via unconditional base hydration.
   - Post-remediation, `EMPLOYEE` and `VENDOR` do not receive `control.read`. They are rejected with HTTP 403.
3. **Identity Reveal Analysis:**
   - The Live Monitoring domain model (`src/types/liveMonitoringTypes.ts`) contains telemetry signals, control evaluations, drift records, and dead letters. It does **not** process, track, or disclose employee identities or end-user PII.
   - Status: `NOT_APPLICABLE` (verified by static route inspection and signal schema validation).
4. **Alias Analysis: `AUDITOR` vs `INTERNAL_AUDITOR`:**
   - In `server/rbac/permissions.ts`, `AUDITOR` maps to `ROLES.INTERNAL_AUDITOR`.
   - Before this mapping at HEAD, `AUDITOR` defaulted to `ROLES.GRC_ANALYST`, which possessed operational write permissions (`grc.risk.create`, `grc.control.manage`, `evidence.upload`).
   - Mapping `AUDITOR` to `INTERNAL_AUDITOR` effectively revoked 13 write/manage capabilities and enforced strict audit read-only status.
   - Distinction between internal vs external auditor: An external auditor should be assigned `EXTERNAL_AUDITOR`, which is strictly engagement-scoped and cannot access continuous live monitoring.
   - Confirmation requirement: Marked for human governance decision: `[REQUIRES ACTUAL HUMAN INPUT]`.
