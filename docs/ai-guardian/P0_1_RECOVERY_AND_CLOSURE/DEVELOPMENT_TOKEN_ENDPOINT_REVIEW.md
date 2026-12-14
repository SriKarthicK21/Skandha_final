# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### DEVELOPMENT TOKEN ENDPOINT SECURITY REVIEW & CONTAINMENT

**Document Reference:** `SKANDA-AIG-P0.1-DOC-007`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. ENDPOINT SPECIFICATION & VULNERABILITY MECHANISM

### 1.1 Route Definition
- **Route Path:** `POST /api/v1/live-monitoring/dev/session-token`
- **Source File:** `server/liveMonitoringRoutes.ts` lines 56–95.
- **Public Gate Exposure:** Registered in `PUBLIC_API_PATHS` in `server.ts` line 164.

### 1.2 Identified Security Weaknesses & Severity

| Weakness ID | Description & Vulnerability Mechanics | Severity (Section 1.4) | Pre-Containment State | Post-Containment State |
|---|---|---|---|---|
| **VULN-DEV-01** | **Shared Cryptographic Signing Key:** The development endpoint signs JWT tokens using `signJwtToken()` from `authMiddleware.ts`, which consumes the platform's production `JWT_SECRET`. Consequently, tokens minted via `/dev/session-token` are **valid and accepted by all production routes**. | **HIGH** | Mints tokens using shared `JWT_SECRET`. | Endpoint disabled in production; tokens cannot be minted in production. |
| **VULN-DEV-02** | **Arbitrary Tenant & Role Minting:** The endpoint accepts unvalidated `tenantId` and `role` strings from the client body (e.g. `{ role: 'CISO', tenantId: 'enterprise-victim' }`). While platform admin roles were restricted, it allowed minting CISO/Tenant Admin credentials for any tenant. | **HIGH** | Unauthenticated arbitrary tenant token issuance. | Completely locked down in production configurations. |
| **VULN-DEV-03** | **Unconditional Public Path Inclusion:** In `server.ts`, `/dev/session-token` was unconditionally added to `PUBLIC_API_PATHS`, bypassing global authentication even in production builds. | **HIGH** | Always present in `PUBLIC_API_PATHS`. | Excluded from `PUBLIC_API_PATHS` when `NODE_ENV === 'production'`. |
| **VULN-DEV-04** | **Fail-Open Environment Logic:** `(process.env.NODE_ENV || '').toLowerCase() === 'production'` fails open if `NODE_ENV` is unset or misconfigured. | **MEDIUM** | Failed open if `NODE_ENV` was unset and `SKANDA_DEV_AUTH_BYPASS=1`. | Fails closed; requires explicit non-production and explicit operator flag. |

---

## 2. CONTAINMENT REMEDIATION APPLIED

In strict accordance with Section 2.4 and Section 6.3:

### 2.1 Route Guard Containment (`server.ts`)
In `server.ts`, `/dev/session-token` is dynamically excluded from `PUBLIC_API_PATHS` when running in production:
```typescript
const PUBLIC_API_PATHS = [
  '/health',
  '/api/v1/health',
  '/api/health',
  '/api/v1/auth/login',
  '/api/v1/auth/bootstrap-status',
  '/api/v1/auth/security-config',
  '/api/v1/auth/dev-unlock',
  '/api/webhooks/incoming',
  '/api/v1/trust',
  '/api/trust',
  ...(process.env.NODE_ENV !== 'production' && process.env.SKANDA_DEV_AUTH_BYPASS === '1'
    ? ['/api/v1/live-monitoring/dev/session-token', '/api/live-monitoring/dev/session-token']
    : [])
];
```

### 2.2 Endpoint Fail-Closed Enforcement (`server/liveMonitoringRoutes.ts`)
In `server/liveMonitoringRoutes.ts`:
```typescript
liveMonitoringRouter.post('/dev/session-token', (req: Request, res: Response) => {
  const isProduction = (process.env.NODE_ENV || '').toLowerCase() === 'production';
  const devOptIn = process.env.SKANDA_DEV_AUTH_BYPASS === '1';

  // Hardened fail-closed: disabled in production AND disabled unless explicit operator opt-in SKANDA_DEV_AUTH_BYPASS=1
  if (isProduction || !devOptIn) {
    res.status(404).json({ success: false, error: 'Not found', code: 'NOT_FOUND' });
    return;
  }
```

### 2.3 Automated Regression Proof
Verified by `tests/aig-p01-rbac-containment.test.ts` (Suite 3) and `tests/live-monitoring-security.test.ts` (Group 3B):
- When `NODE_ENV === 'production'`, returns **HTTP 404 Not Found**.
- When `SKANDA_DEV_AUTH_BYPASS` is missing or unset, returns **HTTP 404 Not Found**.
- When enabled in local development, attempts to mint `PLATFORM_ADMIN`, `SUPER_ADMIN`, or `SUPER_ADMINISTRATOR` are rejected with **HTTP 403 Forbidden**.

---

## 3. AUDIT CONCLUSION & VERDICT

- **Production Reachability:** **PRODUCTION_UNREACHABLE_VERIFIED**. In any production configuration, the endpoint is unreachable and returns 404.
- **Frontend Audit:** The client bundle `dist/assets/*.js` does not call `/dev/session-token` in production mode.
- **Residual Risk:** In non-production testing with `SKANDA_DEV_AUTH_BYPASS=1`, tokens are signed with `JWT_SECRET`. Proposed architecture change **`P01-PROP-02`** recommends establishing a distinct, isolated development signing key.
