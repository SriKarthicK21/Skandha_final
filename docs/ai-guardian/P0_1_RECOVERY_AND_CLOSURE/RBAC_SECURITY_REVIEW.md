# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### RBAC SECURITY REVIEW & BLAST RADIUS ASSESSMENT

**Document Reference:** `SKANDA-AIG-P0.1-SEC-001`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. INVESTIGATION OF `PERMISSION_EQUIVALENCE_MAP`

### 1.1 Genesis & Architecture
During SKANDA-LMR-002, `PERMISSION_EQUIVALENCE_MAP` was introduced in `server/middleware/rbacMiddleware.ts` to bridge the architectural discrepancy between:
- Coarse-grained legacy permissions requested by route guards (e.g., `'control.read'`).
- Fine-grained canonical permissions held by authenticated users in their JWT tokens (e.g., `'audit.control.read'`, `'grc.control.read'`).

### 1.2 Evaluation Mechanism
The equivalence check executes strictly at HTTP request time within the `requirePermission(permission)` middleware:
```typescript
const equivalents = PERMISSION_EQUIVALENCE_MAP[permission] || [permission];
const hasPerm =
  equivalents.some(p => permissions.includes(p)) ||
  permissions.includes(permission) ||
  permissions.includes('admin.all') ||
  req.tenantContext.isPlatformAdmin;
```
- **Check-Time Only:** The mapping evaluates whether an authenticated caller holds at least one permission $S \in \text{equivalents}$ that satisfies check $T$.
- **No Token Expansion:** The user's JWT token payload and cached session permissions are **never expanded or mutated**.
- **Information Leakage Containment:** Pre-containment, `res.status(403)` returned `requiredPermission: permission` and an error string explicitly naming the missing permission. Under P0.1 containment, this leakage was eliminated, returning a generic `'Forbidden: Insufficient permissions for this action.'` without disclosing the underlying permission name.

---

## 2. ROLE NORMALIZATION & LEAST-PRIVILEGE ANALYSIS

### 2.1 Canonical Role Registry
The platform enforces 7 canonical roles defined in `server/rbac/permissions.ts`:
1. `ROLES.SUPER_ADMINISTRATOR` (Platform Super Admin)
2. `ROLES.CISO` (Tenant Security & Executive Leadership)
3. `ROLES.INTERNAL_AUDITOR` (Internal Audit Lead / Assurance Officer)
4. `ROLES.EXTERNAL_AUDITOR` (Restricted Third-Party Auditor)
5. `ROLES.GRC_ADMINISTRATOR` (Tenant GRC Platform Admin)
6. `ROLES.GRC_ANALYST` (Operational Contributor / Risk & Control Owner)
7. `ROLES.EXECUTIVE_VIEWER` (Executive Read-Only Consumer)

### 2.2 Role Precedence in `authMiddleware.ts`
In `server/middleware/authMiddleware.ts`:
- `getDefaultPermissionsForRole(role: string)` strictly validates `RECOGNIZED_ROLES.has(role.toUpperCase())`.
- For unlisted personas (`EMPLOYEE`, `VENDOR`), or unknown/malformed roles, `getDefaultPermissionsForRole` returns empty set `[]` (fail-closed).
- Automated test proof: `tests/aig-p01-rbac-containment.test.ts` (Suite 4) asserts that `EMPLOYEE`, `VENDOR`, and arbitrary role strings receive exactly 0 permissions.

### 2.3 Pre-Existing Baseline Weakness in `permissions.ts` (CR-P01-01)
In `server/rbac/permissions.ts`:
- Function `mapLegacyRoleToCanonical(role: string): RbacRole` includes:
  ```typescript
  default:
    return ROLES.GRC_ANALYST; // safest non-admin default
  ```
- **Vulnerability Analysis:** When called directly (e.g. by `getPermissionsForRole`), an unknown or tampered role string falls back to `ROLES.GRC_ANALYST`, which carries 26 operational permissions.
- **Baseline Invariant Check (Section 2.4c):** Forensic git inspection proves that `default: return ROLES.GRC_ANALYST` was **pre-existing in baseline commit `eaa2b34d3d93b146103a89ae620033d7f239e9f8`**.
- **Governance Action:** Under Section 2.4(c), pre-existing weaknesses must NOT be modified during containment. This item is formally logged as Change Request **`P01-PROP-01`** for scheduled engineering remediation.

---

## 3. AUDITOR BOUNDARY VERIFICATION

The platform enforces a strict read-only boundary for the `AUDITOR` and `INTERNAL_AUDITOR` personas across Live Monitoring:

| Endpoint | HTTP Method | Required Permission | Auditor Result | Security Enforcement Proof |
|---|---|---|---|---|
| `/api/v1/live-monitoring/rules` | `GET` | `control.read` | **200 OK** | Satisfied via `audit.control.read` |
| `/api/v1/live-monitoring/overview` | `GET` | `control.read` | **200 OK** | Satisfied via `audit.control.read` |
| `/api/v1/live-monitoring/controls` | `GET` | `control.read` | **200 OK** | Satisfied via `audit.control.read` |
| `/api/v1/live-monitoring/findings` | `GET` | `control.read` | **200 OK** | Satisfied via `audit.control.read` |
| `/api/v1/live-monitoring/signals` | `GET` | `control.read` | **200 OK** | Satisfied via `audit.control.read` |
| `/api/v1/live-monitoring/integrations` | `POST` | `control.manage` | **403 FORBIDDEN** | Blocked; Auditor lacks `control.manage` |
| `/api/v1/live-monitoring/signals` | `POST` | `control.manage` | **403 FORBIDDEN** | Blocked; Auditor cannot inject signals |
| `/api/v1/live-monitoring/freshness/sweep` | `POST` | `control.manage` | **403 FORBIDDEN** | Blocked; Mutation locked |
| `/api/v1/live-monitoring/reconcile` | `POST` | `control.manage` | **403 FORBIDDEN** | Blocked; Mutation locked |
| `/api/v1/live-monitoring/findings/:id/close-without-verification` | `POST` | `capa.close` | **403 FORBIDDEN** | Blocked; Auditor cannot bypass verification |

**Auditor Boundary Status:** **VERIFIED INTACT**. Zero mutating routes are reachable by an auditor.

---

## 4. BLAST RADIUS ASSESSMENT & AI GUARDIAN ISOLATION

### 4.1 Shared Code Analysis
The modified components (`server/middleware/rbacMiddleware.ts`, `server.ts`) are shared across all server routes.

### 4.2 Cross-Module Inspection
1. **Live Monitoring Routes:** Fully re-verified via `tests/live-monitoring-security.test.ts` (38/38 passing).
2. **Policy Generation Routes (`server/policyGenerationRoutes.ts`):** Evaluated against `requirePermission('policy.generate')`. The elimination of 403 permission leakage preserves policy generation authorization without widening access.
3. **AI Guardian Routes (`server/routes/telemetryRoutes.ts`, `server/routes/deviceRoutes.ts`, `server/routes/policyRoutes.ts`):**
   - AI Guardian routes enforce dedicated token authentication (`authenticateAiTenant` or device mutual auth).
   - **Verification Finding:** The Live Monitoring RBAC remediation did NOT widen access on any AI Guardian route.
   - **Capability Locks:** All AI Guardian capability locks (`ACTIVATION_LOCK: ENGAGED`) remain 100% active.
   - **Blast Radius Verdict:** **`NONE_VERIFIED`** (zero unintended privilege expansion or lock modification across AI Guardian).
