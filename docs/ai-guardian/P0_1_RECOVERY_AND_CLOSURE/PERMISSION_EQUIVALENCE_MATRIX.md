# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### FORMAL PERMISSION EQUIVALENCE MATRIX & TRANSITIVE CLOSURE MODEL

**Document Reference:** `SKANDA-AIG-P0.1-DOC-004`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. FORMAL DIRECTIONAL EQUIVALENCE MATRIX

The table below catalogs every entry in `PERMISSION_EQUIVALENCE_MAP` located in `server/middleware/rbacMiddleware.ts`:

| Guard Permission ($T$) | Satisfying Permissions ($S \implies T$) | Direction | Action Class ($T$) | Action Class ($S$) | Architectural Justification | Roles Benefiting | Automated Regression Test | Governance Verdict |
|---|---|---|---|---|---|---|---|---|
| `control.read` | `control.read`, `grc.control.read`, `audit.control.read`, `ciso.compliance.read`, `ciso.compliance.manage`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `MANAGE`, `ADMIN` | Allows canonical auditor, compliance, and admin roles to inspect controls in Live Monitoring | `AUDITOR`, `INTERNAL_AUDITOR`, `CISO`, `GRC_ADMIN` | `tests/live-monitoring-security.test.ts` (Group 2, 4) | **JUSTIFIED** (Pending Human Ratification) |
| `control.manage` | `control.manage`, `grc.control.manage`, `ciso.compliance.manage`, `admin.all` | Asymmetric ($S \implies T$) | `MANAGE` | `MANAGE`, `ADMIN` | Restricts control operations, drift sweeps, and integrations to authorized management roles | `CISO`, `GRC_ADMIN`, `TENANT_ADMIN` | `tests/live-monitoring-security.test.ts` (Group 2, 4) | **JUSTIFIED** (Pending Human Ratification) |
| `control.test` | `control.test`, `audit.control.test`, `admin.all` | Asymmetric ($S \implies T$) | `EXECUTE` | `TEST`, `ADMIN` | Allows internal auditors to execute control effectiveness tests | `INTERNAL_AUDITOR`, `SUPER_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `risk.read` | `risk.read`, `grc.risk.read`, `ciso.risk.read`, `executive.risk_summary.read`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `ADMIN` | Canonical risk visibility across dashboards | `AUDITOR`, `EXECUTIVE`, `CISO`, `ANALYST` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `risk.create` | `risk.create`, `grc.risk.create`, `admin.all` | Asymmetric ($S \implies T$) | `WRITE` | `WRITE`, `ADMIN` | Scoped risk creation for operational contributors | `GRC_ANALYST`, `GRC_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `risk.update` | `risk.update`, `grc.risk.update`, `admin.all` | Asymmetric ($S \implies T$) | `WRITE` | `WRITE`, `ADMIN` | Scoped risk modification for risk owners | `GRC_ANALYST`, `GRC_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `risk.accept` | `risk.accept`, `ciso.risk.accept`, `admin.all` | Asymmetric ($S \implies T$) | `APPROVE` | `APPROVE`, `ADMIN` | High-impact residual risk acceptance reserved for executive leadership | `CISO`, `SUPER_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `evidence.read` | `evidence.read`, `audit.evidence.read`, `grc.evidence.read`, `external_auditor.evidence.read`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `ADMIN` | Permits auditors and reviewers to inspect evidence items | `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `CISO` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `evidence.upload` | `evidence.upload`, `grc.evidence.submit`, `admin.all` | Asymmetric ($S \implies T$) | `WRITE` | `SUBMIT`, `ADMIN` | Restricts evidence upload to operational contributors (SoD: auditors cannot upload) | `GRC_ANALYST`, `BUSINESS_OPERATOR` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `evidence.verify` | `evidence.verify`, `audit.evidence.verify`, `admin.all` | Asymmetric ($S \implies T$) | `VERIFY` | `VERIFY`, `ADMIN` | Separation of duties: only independent auditors can formally verify evidence | `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `audit.read` | `audit.read`, `audit.engagement.read`, `audit.report.read`, `audit.schedule.read`, `external_auditor.engagement.read`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `ADMIN` | Canonical audit engagement and schedule visibility | `INTERNAL_AUDITOR`, `CISO`, `EXTERNAL_AUDITOR` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `audit.manage` | `audit.manage`, `audit.engagement.manage`, `grc.audit_schedule.manage`, `admin.all` | Asymmetric ($S \implies T$) | `MANAGE` | `MANAGE`, `ADMIN` | Audit planning and engagement administration | `INTERNAL_AUDITOR`, `GRC_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `capa.read` | `capa.read`, `grc.finding.read`, `audit.finding.read`, `ciso.finding.read`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `ADMIN` | Remediation and finding status visibility | `INTERNAL_AUDITOR`, `GRC_ANALYST`, `CISO` | `tests/live-monitoring-security.test.ts` (Group 4) | **JUSTIFIED** (Pending Human Ratification) |
| `capa.manage` | `capa.manage`, `grc.remediation.execute`, `ciso.finding.approve`, `ciso.remediation.approve`, `admin.all` | Asymmetric ($S \implies T$) | `MANAGE` | `EXECUTE`, `APPROVE` | Permits finding remediation execution and approval | `GRC_ANALYST`, `CISO` | `tests/live-monitoring-security.test.ts` (Group 4) | **JUSTIFIED** (Pending Human Ratification) |
| `capa.close` | `capa.close`, `ciso.remediation.approve`, `admin.all` | Asymmetric ($S \implies T$) | `APPROVE` | `APPROVE`, `ADMIN` | Authorizes closing findings without retest; requires four-eyes check | `CISO`, `SUPER_ADMIN` | `tests/live-monitoring-security.test.ts` (Group 4) | **JUSTIFIED** (Pending Human Ratification) |
| `report.read` | `report.read`, `reports.read`, `ciso.report.read`, `audit.report.read`, `external_auditor.report.read`, `executive.report.read`, `admin.all` | Asymmetric ($S \implies T$) | `READ` | `READ`, `ADMIN` | Cross-portal reporting consumption | `EXECUTIVE_VIEWER`, `AUDITOR`, `CISO` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |
| `report.export` | `report.export`, `reports.export`, `ciso.report.export`, `audit.report.export`, `external_auditor.report.export`, `admin.all` | Asymmetric ($S \implies T$) | `EXPORT` | `EXPORT`, `ADMIN` | Regulatory report download and evidence pack generation | `CISO`, `INTERNAL_AUDITOR`, `GRC_ADMIN` | `tests/rbac-authorization.test.ts` | **JUSTIFIED** (Pending Human Ratification) |

---

## 2. TRANSITIVE CLOSURE & MATHEMATICAL INVARIANTS

### 2.1 Graph Structure
The mapping represents a directed bipartite relation $R \subseteq \mathcal{P}_{\text{held}} \times \mathcal{P}_{\text{guard}}$ where edge $(s, t) \in R$ signifies that holding permission $s$ satisfies check $t$.
- **Transitive Depth:** $\text{depth} = 1$. No chaining or expansion rules are evaluated recursively.
- **Acyclicity:** The relation is strictly acyclic: $\forall s \neq t, (s, t) \in R \implies (t, s) \notin R$.
- **Action Class Strict Monotonicity:**
  - Defining the partial order of privilege:
    $$\text{READ} \prec \text{EXPORT} \prec \text{WRITE} \prec \text{VERIFY} \prec \text{EXECUTE} \prec \text{MANAGE} \prec \text{APPROVE} \prec \text{ADMIN}$$
  - Invariant: For all $(s, t) \in R$, $\text{Class}(s) \succeq \text{Class}(t)$.
  - **Deduction:** Under no circumstances can a lower-tier privilege (e.g. `control.read`) satisfy a higher-tier requirement (e.g. `control.manage`, `capa.close`). This mathematical invariant is verified by automated assertion in `tests/live-monitoring-security.test.ts` Group 2.

---

## 3. OBJECT-LEVEL ENFORCEMENT & `admin.all`

- **Tenant Scope Guarding:** `admin.all` is checked inside `requirePermission`:
  `permissions.includes('admin.all') || req.tenantContext.isPlatformAdmin`
- **Tenant Boundary Invariant:** `admin.all` grants access to all modules *within the caller's authorized tenant*. It does **NOT** bypass tenant isolation:
  - Route handlers invoke `requireTenant(req, res)` or `authorizeTenantObject()`.
  - Header or query parameter attempts to cross tenant boundaries trigger `TENANT_SPOOFING_BLOCKED` with HTTP 403.
