# SKANDA AI GUARDIAN — INCREMENT 4
## P0.3 INDEPENDENT GOVERNANCE ASSURANCE & AUTHORIZATION READINESS
### INDEPENDENT RBAC SECURITY ASSURANCE REPORT

**Document Reference:** `SKD-AIG-P0.3-DOC-003`  
**Document Version:** `1.0`  
**Execution Date:** `2026-11-24`  
**Parent Directive:** `SKANDA-AIG-P0.3 (v2)` Phase B  
**Target Codebase Baseline:** `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, `server/middleware/authMiddleware.ts`  
**Related Incident:** `INC-RBAC-LMR-002`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Approval Status:** `PENDING` (Assigned Owner: `AIG-DEC-007`, Platform Engineering Owner)  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. Executive Security Assessment & Vulnerability Confirmation

This report presents the independent, read-only security evaluation of the platform's Role-Based Access Control (RBAC) engine.

### Confirmed Vulnerability: Permissive Unknown-Role Fallback (`P03-F-001`)
- **Vulnerability ID:** `P03-F-001` (Predecessor: `AIG-RR-001`)
- **Severity Rating:** **`CRITICAL`**
- **Vulnerable Code Location:** `server/rbac/permissions.ts:636-638`
- **Root Cause Mechanism:**
  ```typescript
  export function mapLegacyRoleToCanonical(role: string): RbacRole {
    const normalized = role.toUpperCase().replace(/ /g, '_');
    switch (normalized) {
      // ... known mappings ...
      default:
        return ROLES.GRC_ANALYST; // safest non-admin default
    }
  }
  ```
- **Confirmed Behavior:** Any unrecognized, malformed, empty, or prototype-polluting string passed into `mapLegacyRoleToCanonical` silently resolves to `ROLES.GRC_ANALYST`.
- **Status in Repository:** **`UNREMEDIATED IN CORE SOURCE`**. The remediation proposed in P0.2 (`UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md`) remains unapplied because P0.2 and P0.3 carry zero source-modification authority.

---

## 2. Quantitative Permission Analysis & Reconciliation

Predecessor record `SKD-AIG-P0.2-DOC-006` asserted that `ROLES.GRC_ANALYST` confers "23 active write permissions". A primary code audit of the canonical permission registry (`server/rbac/permissions.ts:402-432` and Gate 3b-1 augmentation at line 564) establishes the following authoritative counts:

- **Total Effective Permissions Conferred to `GRC_ANALYST`:** **`25`**
- **Read / View Permissions (13):**
  1. `grc.task.read`
  2. `grc.risk.read`
  3. `grc.control.read`
  4. `grc.evidence.read`
  5. `grc.assessment.read`
  6. `grc.finding.read`
  7. `grc.remediation.read`
  8. `evidence.read`
  9. `evidence.download`
  10. `reports.read`
  11. `ztna.viewer`
  12. `ztna.analyst`
  13. `ai_governance.read`
- **Write / Mutating Permissions (12):**
  1. `grc.task.execute` (Work item execution)
  2. `grc.risk.create` (Risk record creation)
  3. `grc.risk.update` (Risk record modification)
  4. `grc.control.manage` (Control modification)
  5. `grc.evidence.submit` (Evidence record upload)
  6. `grc.assessment.execute` (Assessment execution)
  7. `grc.finding.create` (Finding creation)
  8. `grc.remediation.execute` (Remediation task execution)
  9. `evidence.upload` (Direct evidence file upload)
  10. `ai_governance.manage` (AI Governance policy configuration)
  11. `ai_system.manage` (AI System registry management)
  12. `ai_assistant.use` (Interactive AI copilot invocation)

### Discrepancy Reconciliation
The claim in P0.2 that `GRC_ANALYST` held "23 write permissions" conflated the total permission list (originally 24 items prior to Gate 3b-1) with the subset of write permissions. The true count is **12 write permissions out of 25 total permissions**. While smaller than 23, granting 12 active write permissions (including AI system management and control management) to an unmapped identity constitutes a **CRITICAL** privilege escalation hazard.

---

## 3. Systematic Invariant Verification (Section 5.3)

| Invariant Check | Verified Repository Behavior | Evidence / Code Reference | Status |
| :--- | :--- | :--- | :---: |
| **a. Unknown roles cannot inherit privileged permissions** | Partially mitigated at authentication layer (`authMiddleware.ts:404` returns `[]`), but breached in `permissions.ts:637` and `authorizationService.ts`. | `authMiddleware.ts:404` vs `permissions.ts:637` | **PARTIALLY CONTRADICTED** |
| **b. Unknown roles never silently become GRC_ANALYST** | `mapLegacyRoleToCanonical` explicitly defaults to `ROLES.GRC_ANALYST`. | `server/rbac/permissions.ts:637` | **CONTRADICTED (Vulnerability Confirmed)** |
| **c. Permission equivalence is directional and acyclic** | Evaluated via script `analyze_equivalence.cjs`. 0 cycles, 0 inter-map edges. Direct and acyclic. | `server/middleware/rbacMiddleware.ts:46-64` | **VERIFIED** |
| **d. Read permissions cannot imply write permissions** | Checked all 10 write requirements against providers. Zero read permissions satisfy write actions. | `scratch/analyze_equivalence.cjs` | **VERIFIED** |
| **e. No generic `admin.all` shortcut cross-tenant** | `admin.all` check evaluates `req.tenantContext.permissions`, which is strictly scoped to the token tenant. | `rbacMiddleware.ts:86` | **VERIFIED** |
| **f. Tenant identity cannot be overridden by client** | Token claims strictly govern tenant context; conflicting headers or queries return HTTP 403 `TENANT_SPOOFING_BLOCKED`. | `authMiddleware.ts:524-539` | **VERIFIED** |
| **g. HTTP 403 does not invalidate a valid session** | Client evaluates strictly `res.status === 401` to clear session; 403 preserves session without logout loops. | `src/services/liveMonitoring/liveMonitoringApiClient.ts:131` | **VERIFIED** |
| **h. HTTP 401 handled with single refresh / clear** | Eviction triggers single clearing of session store without retry storms. | `liveMonitoringApiClient.ts:132` | **VERIFIED** |
| **i. Legacy aliases cause no escalation** | Legacy mappings (`AUDITOR` $\rightarrow$ `INTERNAL_AUDITOR`, `READ_ONLY` $\rightarrow$ `EXECUTIVE_VIEWER`) grant equivalent or narrower scopes. | `permissions.ts:606-635` | **VERIFIED** |

---

## 4. Reachability & Blast Radius Analysis

### Reachability Matrix
1. **Direct JWT Ingestion Path:** If a JWT contains an explicit `role: "UNKNOWN"` and a pre-populated `permissions` array, `authMiddleware.ts` preserves the explicit array. If `permissions` is omitted, `authMiddleware.ts:404` returns `[]` (fail-closed).
2. **Database Role Hydration Path:** If an identity provider provisions a user with an unmapped role string into SQLite `users.role`, and an application module queries `getEffectivePermissions(user.role)`, the module receives the full 25 `GRC_ANALYST` permissions.
3. **Module Access Check Path (`canAccessModule`):** `canAccessModule` checks `forbiddenRoles.includes(userRole)`. An unmapped role is not recognized as a forbidden role, bypassing module restrictions.
4. **Development Endpoint Path (`/dev/session-token`):** Excluded from production routes in `server.ts:165` and fails closed (HTTP 404) in `liveMonitoringRoutes.ts:61`. Zero production reachability.

### Overall Reachability Verdict
**`CONDITIONALLY REACHABLE`**. The vulnerability is mitigated at the default token decoding layer by `authMiddleware.ts`, but remains reachable whenever backend services, legacy components, or internal services invoke `mapLegacyRoleToCanonical` or `getEffectivePermissions` directly.

---

## 5. Architectural Remediation & Database Owner Audit Query

### Proposed Fix Design (Unapplied, Awaiting Human Approval `AIG-DEC-007`)
1. In `server/rbac/permissions.ts:636`, replace `default: return ROLES.GRC_ANALYST;` with `default: return null;` or an explicit `ROLES.UNKNOWN`.
2. Update `getEffectivePermissions` to return `[]` when `mapLegacyRoleToCanonical` returns `null`.
3. Emit a structured security audit warning log whenever an unmapped role is encountered.

### Read-Only Inspection Query for Database Owner
To verify zero user disruption prior to activating the fix, the database administrator may run:

```sql
SELECT id, email, role, tenant_id, created_at 
FROM users 
WHERE UPPER(REPLACE(role, ' ', '_')) NOT IN (
    'SUPER_ADMIN', 'SUPER_ADMINISTRATOR', 'PLATFORM_ADMIN',
    'COMPANY_ADMIN', 'CISO', 'TENANT_ADMIN', 'COMPLIANCE_MANAGER', 'GRC_MANAGER',
    'INTERNAL_AUDITOR', 'AUDITOR', 'PLATFORM_AUDITOR', 'EXTERNAL_AUDITOR',
    'GRC_ADMINISTRATOR', 'GRC_ADMIN', 'DEPARTMENT_CONTRIBUTOR', 'RISK_OWNER',
    'CONTROL_OWNER', 'GRC_ANALYST', 'EXECUTIVE_VIEWER', 'EXECUTIVE', 'READ_ONLY'
);
```

---

## 6. Implementation Status & Next Action

- **Implementation Authorization:** **`NOT_GRANTED`**
- **Remediation State:** **`PROPOSED – NOT APPLIED`**
- **Action Required:** Human Platform Engineering Owner must review and sign off on Decision `AIG-DEC-007`. Zero source modifications authorized until formal approval is granted.
