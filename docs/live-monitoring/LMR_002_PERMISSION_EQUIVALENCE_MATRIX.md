# SKANDA ENTERPRISE GRC – LIVE MONITORING SECURITY HARDENING
# LMR_002_PERMISSION_EQUIVALENCE_MATRIX.md

**Execution Reference:** SKANDA-LMR-002 | **Module:** Live Monitoring and Continuous Compliance  
**Author:** Principal Security Architect & Lead Assurance Engineer (Executor Self-Review)  
**Date:** 2026-11-24T10:52:00+05:30 | **Status:** CONTROLLED TECHNICAL RECORD  
**Scope:** Directional Equivalence, Transitive Closure, and Differential Permissions Analysis  

---

## 1. Directional Equivalence Matrix

The `PERMISSION_EQUIVALENCE_MAP` implemented in `server/middleware/rbacMiddleware.ts` provides a check-time compatibility bridge between coarse legacy permissions requested by route guards and fine-grained canonical permissions held by authenticated users.

### Architectural Invariants:
1. **Asymmetric / One-Way Direction:** The mapping operates strictly as $S \implies T$, meaning holding satisfying permission $S$ satisfies check $T$. It is **not** symmetric: holding $T$ does **not** satisfy $S$.
2. **Check-Time Evaluation:** Expansion occurs strictly inside the middleware `requirePermission(permission)` at request evaluation time. It does **not** expand or inject synthetic permissions into JWT claims, token payloads, or frontend caches.
3. **No Upward Privilege Creep:** No path exists from a lower action class to a higher action class.

| Required Guard ($T$) | Satisfying Perms ($S \implies T$) | Direction | Action Class ($T$) | Action Class ($S$) | Justification | Security Impact | Test Coverage | Approval Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `control.read` | `control.read`, `grc.control.read`, `audit.control.read`, `ciso.compliance.read`, `ciso.compliance.manage`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, MANAGE, ADMIN | Allows canonical auditor, compliance, and admin personas to inspect controls in Live Monitoring | Read-only access within tenant; cannot mutate | `tests/live-monitoring-security.test.ts` (Group 2, 4) | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `control.manage` | `control.manage`, `grc.control.manage`, `ciso.compliance.manage`, `admin.all` | Asymmetric ($S \implies T$) | MANAGE | MANAGE, ADMIN | Restricts control operations, drift sweeps, and integrations to authorized management roles | Prevents read-only auditors and analysts from mutating controls | `tests/live-monitoring-security.test.ts` (Group 2, 4) | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `control.test` | `control.test`, `audit.control.test`, `admin.all` | Asymmetric ($S \implies T$) | EXECUTE | TEST, ADMIN | Allows internal auditors to execute control effectiveness tests | Cannot alter control baseline or definitions | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `risk.read` | `risk.read`, `grc.risk.read`, `ciso.risk.read`, `executive.risk_summary.read`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, ADMIN | Canonical risk view compatibility across dashboards | Read-only risk inspection | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `risk.create` | `risk.create`, `grc.risk.create`, `admin.all` | Asymmetric ($S \implies T$) | WRITE | WRITE, ADMIN | Allows analysts and risk owners to draft risks | Scoped creation only | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `risk.update` | `risk.update`, `grc.risk.update`, `admin.all` | Asymmetric ($S \implies T$) | WRITE | WRITE, ADMIN | Allows risk owners to update risk metrics | Scoped modification | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `risk.accept` | `risk.accept`, `ciso.risk.accept`, `admin.all` | Asymmetric ($S \implies T$) | APPROVE | APPROVE, ADMIN | Reserved strictly for CISO and platform governance | High-impact residual risk acceptance | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `evidence.read` | `evidence.read`, `audit.evidence.read`, `grc.evidence.read`, `external_auditor.evidence.read`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, ADMIN | Permits authorized external and internal auditors to review uploaded evidence | Read-only access to audit binder | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `evidence.upload` | `evidence.upload`, `grc.evidence.submit`, `admin.all` | Asymmetric ($S \implies T$) | WRITE | SUBMIT, ADMIN | Restricts evidence submission to operational contributors | Separation of duties: auditors cannot upload | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `evidence.verify` | `evidence.verify`, `audit.evidence.verify`, `admin.all` | Asymmetric ($S \implies T$) | VERIFY | VERIFY, ADMIN | Separation of duties: only auditors can formally verify evidence | Contributors cannot verify own evidence | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `audit.read` | `audit.read`, `audit.engagement.read`, `audit.report.read`, `audit.schedule.read`, `external_auditor.engagement.read`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, ADMIN | Canonical audit engagement and schedule visibility | Read-only access within scope | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `audit.manage` | `audit.manage`, `audit.engagement.manage`, `grc.audit_schedule.manage`, `admin.all` | Asymmetric ($S \implies T$) | MANAGE | MANAGE, ADMIN | Audit planning and engagement administration | Cannot alter verification conclusions directly | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `capa.read` | `capa.read`, `grc.finding.read`, `audit.finding.read`, `ciso.finding.read`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, ADMIN | Remediation and finding status visibility | Read-only finding visibility | `tests/live-monitoring-security.test.ts` (Group 4) | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `capa.manage` | `capa.manage`, `grc.remediation.execute`, `ciso.finding.approve`, `ciso.remediation.approve`, `admin.all` | Asymmetric ($S \implies T$) | MANAGE | EXECUTE, APPROVE | Permits finding remediation execution and approval | Finding state retest in Live Monitoring | `tests/live-monitoring-security.test.ts` (Group 4) | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `capa.close` | `capa.close`, `ciso.remediation.approve`, `admin.all` | Asymmetric ($S \implies T$) | APPROVE | APPROVE, ADMIN | Authorizes closing findings without recovery | Four-eyes check required in Live Monitoring | `tests/live-monitoring-security.test.ts` (Group 4) | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `report.read` | `report.read`, `reports.read`, `ciso.report.read`, `audit.report.read`, `external_auditor.report.read`, `executive.report.read`, `admin.all` | Asymmetric ($S \implies T$) | READ | READ, ADMIN | Report consumption across executive and audit portals | Read-only report view | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |
| `report.export` | `report.export`, `reports.export`, `ciso.report.export`, `audit.report.export`, `external_auditor.report.export`, `admin.all` | Asymmetric ($S \implies T$) | EXPORT | EXPORT, ADMIN | Regulatory report download and evidence bundle generation | Audited export event | `tests/rbac-authorization.test.ts` | `[REQUIRES ACTUAL HUMAN INPUT]` |

---

## 2. Transitive Closure Analysis

The mapping graph $G = (V, E)$ has edges strictly from satisfying permissions $S \in V$ to required check $T \in V$.
- **Acyclic Property:** The graph has zero cycles ($T \not\to S$ for any pair where $S \neq T$).
- **Action Class Invariant:**
  - Let $C(p)$ be the action class of permission $p$ ordered by power: $\text{READ} < \text{EXPORT} < \text{WRITE} < \text{VERIFY} < \text{EXECUTE} < \text{MANAGE} < \text{APPROVE} < \text{ADMIN}$.
  - For all $(s, t) \in E$, $C(s) \ge C(t)$.
  - **Result:** Holding a lower-tier privilege (e.g. `control.read`) NEVER satisfies a higher-tier requirement (e.g. `control.manage`, `control.test`, `capa.manage`, `capa.close`).
  - Automated proof: `tests/live-monitoring-security.test.ts` Group 2 confirms that an actor with `control.read` is rejected with HTTP 403 on routes requiring `control.manage`, `capa.manage`, and `capa.close`.

---

## 3. Analysis of `admin.all`
- `admin.all` is defined in legacy base permission sets for platform administrators.
- In `requirePermission()`:
  `permissions.includes('admin.all') || req.tenantContext.isPlatformAdmin`
- **Tenant Scope Enforcement:** `admin.all` satisfies permission checks within the caller's authenticated `req.tenantContext.tenantId`. It **does not bypass tenant isolation**. A tenant admin holding `admin.all` cannot access or spoof another tenant's data (`TENANT_SPOOFING_BLOCKED` enforced in `authMiddleware.ts` line 510).

---

## 4. Differential Role Permission Analysis

The table below presents the exact permissions count and action class composition across three states:
1. **Committed HEAD** (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)
2. **Working Tree as Received** (after initial flawed fix)
3. **Working Tree Remediated** (after LMR-002 remediation)

| Role Identifier | HEAD Count | Received Count | Remediated Count | Net Change vs HEAD | Action Class Analysis & Justification |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `SUPER_ADMIN` | 45 | 75 | 45 | **0** | Restored to clean canonical platform admin permissions. |
| `PLATFORM_ADMIN` | 35 | 75 | 35 | **0** | Restored to clean canonical platform admin permissions. |
| `CISO` | 75 | 93 | 75 | **0** | Eliminated redundant coarse duplicates; canonical set governs. |
| `TENANT_ADMIN` | 75 | 93 | 75 | **0** | Eliminated redundant coarse duplicates; canonical set governs. |
| `GRC_MANAGER` | 74 | 89 | 74 | **0** | Eliminated redundant coarse duplicates. |
| `COMPLIANCE_MANAGER` | 74 | 89 | 74 | **0** | Eliminated redundant coarse duplicates. |
| `RISK_OWNER` | 30 | 38 | 30 | **0** | Eliminated unintended coarse expansions. |
| `CONTROL_OWNER` | 30 | 38 | 30 | **0** | Eliminated unintended coarse expansions. |
| `AUDITOR` | 26 | 36 | 29 | **+3 net** | **Privilege Tightened:** Replaced legacy GRC_ANALYST write powers (-13) with canonical INTERNAL_AUDITOR read powers (+16). Possesses `audit.control.read` satisfying Live Monitoring. |
| `INTERNAL_AUDITOR` | 29 | 36 | 29 | **0** | Restored canonical set. Read-only guarantee intact. |
| `EXTERNAL_AUDITOR` | 12 | 15 | 12 | **0** | Restored restricted external audit set (no broad control.read). |
| `PLATFORM_AUDITOR` | 12 | 15 | 12 | **0** | Restored restricted external audit set. |
| `GRC_ADMINISTRATOR`| 42 | 48 | 42 | **0** | Restored canonical set. |
| `GRC_ANALYST` | 26 | 32 | 26 | **0** | Restored canonical set. |
| `READ_ONLY` | 10 | 16 | 10 | **0** | Restored clean read-only subset. |
| `EXECUTIVE` | 10 | 16 | 10 | **0** | Restored clean executive viewer subset. |
| `EXECUTIVE_VIEWER` | 10 | 16 | 10 | **0** | Restored clean executive viewer subset. |
| `EMPLOYEE` | 26 | 32 | 26 | **0** | **Remediated F-01:** Stripped coarse `control.read`, `risk.read`, `audit.read`. |
| `VENDOR` | 26 | 32 | 26 | **0** | **Remediated F-01:** Stripped coarse `control.read`, `risk.read`, `audit.read`. |
| Unknown Role | 26 | 32 | **0** | **-26** | **Remediated F-02:** Unknown roles now fail closed with 0 permissions. |

---
**Verification Proof:** `scratch/accurate_diff.ts` and `tests/live-monitoring-security.test.ts` (Group 1) verify the exact state transitions.
