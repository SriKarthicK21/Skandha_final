# SKANDA AI GUARDIAN — INCREMENT 4
## CRITICAL RBAC SECURITY CONTAINMENT (SKANDA-AIG-SC01)
### SC01 HUMAN DECISION REQUEST: UNKNOWN-ROLE REMEDIATION AUTHORIZATION (`AIG-DEC-007`)

**Document Identifier:** `SKD-AIG-SC01-DOC-002`  
**Execution Reference:** `SKANDA-AIG-SC01`  
**Parent Directive:** `SKANDA-AIG-SC01 (v2)` Section 2, Section 9 & Section 12  
**Operating Mode:** `MODE D (Decision Pack & Governance Warrant)`  
**Target Decision Identifier:** `AIG-DEC-007`  
**Target Authority:** Platform Engineering Owner  
**Execution Date:** `2026-11-24`  
**Reviewer Status:** `AI_EXECUTOR_REVIEW – NOT_INDEPENDENT_CERTIFICATION`  
**Human Decision Status:** `PENDING_HUMAN_DECISION`  
**Implementation Authorization Status:** `NOT_GRANTED`  

---

## 1. PURPOSE OF THIS DECISION REQUEST

This document presents a structured, uncompleted decision request for the human **Platform Engineering Owner**.

It provides the necessary cryptographic signatures, scope options, operational impact analyses, prerequisite database audit specifications, and rollback safeguards required to formally review and sign decision **`AIG-DEC-007`**.

> [!IMPORTANT]
> This document contains **no pre-filled approval fields** and **no inferred consent**. In accordance with Section 0.2 and Section 15 of Directive v2, the AI executor cannot grant or assume authorization. Remediation code modifications will only be unlocked when a validly signed canonical Invocation block is submitted.

---

## 2. IN-SCOPE ASSETS & CRYPTOGRAPHIC SOURCE FINGERPRINTS

The following files represent the exact source, proposal, and test artifacts in scope for the proposed containment. All hashes were computed in the active working tree prior to execution:

| Asset Description | Repository File Path | Current SHA-256 Checksum |
|---|---|---|
| **Authoritative Remediation Proposal** | `docs/ai-guardian/P0_2_GOVERNANCE_DECISION_PACK/UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` | `1D972D2E719BF9AFF69398D9F27D1BBC95634BD2EC020E9907AA2D8CA4A7AAC4` |
| **Core RBAC Permissions & Mapping** | `server/rbac/permissions.ts` | `F1257D15F8BFA38FEED2A0621B2562AA669C4E043BDAC33886E6CDD2C6E2225C` |
| **Authentication Middleware** | `server/middleware/authMiddleware.ts` | `E5FF8AF039F5277F7F40C90B0D70B9DCEB649CB04D68943BE8C3A7A2B6BF81A1` |
| **RBAC Authorization Middleware** | `server/middleware/rbacMiddleware.ts` | `4236B0FAFC4533CDF8263EB04F0692CB4454106AB20D371C2F1A3C860EA7576B` |
| **RBAC Authorization Service** | `server/rbac/authorizationService.ts` | `F7D26BB2542B1EB1A882BEFECA731B3206A42E46FE8F0F3D3D58BE75E7BFECE2` |
| **Frontend Role & Permission Resolver** | `src/utils/rbacFrontend.ts` | `4171A84C73ABB917F9751E362478E1CB7309A077F5DCFEBA59CBD4A417BBB434` |
| **Live Monitoring API Client** | `src/services/liveMonitoring/liveMonitoringApiClient.ts` | `E6B2E030AB9FEACE847772E48A26D244492268C5EDDB9C5971A961DD7C90E95B` |
| **Primary RBAC Test Suite** | `tests/rbac-authorization.test.ts` | `5F82142B28B47C594CD0E331484C32DC02B51F9B9DFB531C824FE48892EC4A20` |
| **Authoritative Database (Protected)** | `data/skanda.sqlite` | `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` |

---

## 3. SCOPE OPTIONS FOR PLATFORM ENGINEERING OWNER REVIEW

The owner may authorize one of three containment scope options:

### Option 1: Minimal Backend Containment (Narrowest Scope)
- **Target Files:** `server/rbac/permissions.ts` and `tests/rbac-authorization.test.ts`.
- **Change:** Modifies `server/rbac/permissions.ts:636-638` so that `mapLegacyRoleToCanonical` returns `null` (or a dedicated `ROLES.UNKNOWN_ROLE` with zero permissions) instead of `ROLES.GRC_ANALYST`. Updates `tests/rbac-authorization.test.ts:309` to assert fail-closed rejection.
- **Risk / Limitations:** Frontend continues to fall back to `EXECUTIVE_VIEWER` at `src/utils/rbacFrontend.ts:423`. Discrepancy between UI presentation and backend authorization persists.

### Option 2: Full Backend & Service Containment (Recommended Backend Standard)
- **Target Files:** `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, `server/middleware/authMiddleware.ts`, `server/middleware/rbacMiddleware.ts`, and test files (`tests/rbac-authorization.test.ts`, `tests/aig-p01-rbac-containment.test.ts`, `tests/live-monitoring-rbac.test.ts`).
- **Change:** Replaces all backend defaults with typed fail-closed resolution (`RESOLVED`, `UNRECOGNIZED`, `INVALID`). Adds structured server-side security audit logging with sanitized role identifiers.
- **Risk / Limitations:** Frontend requires separate synchronization.

### Option 3: Fullstack End-to-End Alignment (Complete Platform Containment)
- **Target Files:** All files in Option 2 plus `src/utils/rbacFrontend.ts` and `src/services/liveMonitoring/liveMonitoringApiClient.ts`.
- **Change:** Harmonizes frontend fallback to fail-closed state (`ROLE_PERMISSIONS_FE['UNKNOWN_ROLE'] = []`). Ensures client preserves session on HTTP 403 without triggering sign-out loops. Full end-to-end regression testing.

---

## 4. PLAIN-TERMS OPERATIONAL IMPACT STATEMENT

### What Happens When This Fix is Applied:
Currently, any user account, token claim, or identity provider group whose role string does not exactly match one of the canonical roles or recognized aliases automatically inherits the permissions of **`ROLES.GRC_ANALYST`**.

This grants the unmapped principal **12 active write permissions** (including creating risks, modifying controls, uploading evidence, and managing AI systems) and **12 read permissions**.

**Post-Remediation Behavior:**
- Any principal with an unmapped, misspelled, malformed, or empty role string will receive **zero permissions**.
- When accessing protected platform endpoints, they will be authenticated but unauthorized, receiving **HTTP 403 Forbidden**.
- **User Impact:** Any legitimate user currently relying on the permissive fallback to perform work will immediately lose access. They must have their role record updated in the database to a valid canonical role (e.g., `INTERNAL_AUDITOR`, `CISO`, `GRC_ANALYST`) by an administrator.

---

## 5. PREREQUISITE OWNER-RUN DATABASE AUDIT SPECIFICATION

To prevent unintended lockouts of legitimate users or administrators, the Database Owner must execute the following read-only query against the database **before** approving deployment:

```sql
-- Read-Only Audit Query: Identify accounts relying on the permissive fallback
SELECT 
    role, 
    COUNT(*) AS user_count,
    CASE 
        WHEN UPPER(REPLACE(role, ' ', '_')) IN (
            'SUPER_ADMIN', 'SUPER_ADMINISTRATOR', 'PLATFORM_ADMIN',
            'COMPANY_ADMIN', 'CISO', 'TENANT_ADMIN', 'COMPLIANCE_MANAGER', 'GRC_MANAGER',
            'INTERNAL_AUDITOR', 'AUDITOR', 'PLATFORM_AUDITOR', 'EXTERNAL_AUDITOR',
            'GRC_ADMINISTRATOR', 'GRC_ADMIN', 'DEPARTMENT_CONTRIBUTOR', 'RISK_OWNER',
            'CONTROL_OWNER', 'GRC_ANALYST', 'EXECUTIVE_VIEWER', 'EXECUTIVE',
            'READ_ONLY', 'READ_ONLY'
        ) THEN 'CANONICAL_OR_EXPLICIT_ALIAS'
        ELSE 'AFFECTED_BY_FAIL_CLOSED_REMEDIATION (WILL LOSE ACCESS)'
    END AS classification
FROM users
GROUP BY role
ORDER BY classification DESC, user_count DESC;
```

### Action Criteria for Database Owner:
1. If `AFFECTED_BY_FAIL_CLOSED_REMEDIATION` count is **0**: Safe for immediate rollout.
2. If `AFFECTED_BY_FAIL_CLOSED_REMEDIATION` count is **> 0**: Platform administrators must remap affected accounts to explicit canonical roles prior to deploying the code change.

---

## 6. ROLLOUT, BREAK-GLASS & ROLLBACK CONSIDERATIONS

1. **Break-Glass Access Path:** Ensure at least one designated platform administrator account is verified to have an explicit canonical role (`SUPER_ADMINISTRATOR`) to guarantee emergency access.
2. **Session & Cache Invalidation:** The deployment plan must include an invalidation of cached JWT session tokens or server-side permission caches to immediately revoke elevated permissions held by active sessions.
3. **Rollback Plan:** If unexpected business disruption occurs, the remediation commit can be reverted via git hotfix within 5 minutes, returning to the documented baseline.

---

## 7. PROPOSED IMPLEMENTATION SEQUENCE (POST-AUTHORIZATION)

```mermaid
flowchart TD
    A["1. Verify Signed Invocation (AIG-DEC-007)"] --> B["2. Database Owner Executes Pre-Flight Audit Query"]
    B --> C["3. Remediate Any Discovered Unmapped Accounts"]
    C --> D["4. Execute Phase 3 Source Modification (Scratch Worktree)"]
    D --> E["5. Execute Phase 6 Regression & Red/Green Test Suites"]
    E --> F["6. Generate Patch & SHA-256 Checksum"]
    F --> G["7. Peer Review by CISO & Lead Test Engineer"]
    G --> H["8. Merge to Main & Deploy"]
```

---

## 8. CANONICAL HUMAN INVOCATION FORM (FOR PLATFORM ENGINEERING OWNER COMPLETION)

To authorize execution of the remediation under `SKANDA-AIG-SC01 (PATH A)`, complete the following block and submit it in-session:

```text
## INVOCATION – AIG-DEC-007 (canonical form)

HA-1 Signatory (the Platform Engineering Owner's name as recorded): [ ]
HA-2 Authority (designation and the source that establishes it, and the status of the delegation AIG-DEC-008): [ ]
HA-3 Artifact identity: `UNKNOWN_ROLE_REMEDIATION_PROPOSAL.md` path, version and SHA-256: [ ]
HA-4 Approval date and any expiry: [ ]
HA-5 Decision (APPROVE, APPROVE_WITH_CONDITIONS, REJECT, DEFER): [ ]
HA-6 Conditions (including any rollout or alias conditions): [ ]
HA-7 Authorized scope, tick each: 
     backend role resolution and its callers [ ]; 
     permission-equivalence property tests [ ]; 
     test files [ ]; 
     frontend role fallback [ ]; 
     Live Monitoring client 401 and 403 handling [ ]; 
     other: [ ]
HA-8 Authoritative programme record (path and SHA-256) and a statement that I entered this block: [ ]
Repository location and branch: [ c:\Users\karthikeyan.j\Downloads\Skandha on branch ai-guardian/gate-3b ]
Scratch copy of the working tree with the Section 3.5 exclusions and a lockfile-based install: [ allowed ]
Commit permission: [ none, patch export only ]
Normalization ambiguity ruling (if any): [ as found in the code ]
Session notes from me: [ ]
```
