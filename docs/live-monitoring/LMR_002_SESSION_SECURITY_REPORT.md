# SKANDA ENTERPRISE GRC – LIVE MONITORING SECURITY HARDENING
# LMR_002_SESSION_SECURITY_REPORT.md

**Execution Reference:** SKANDA-LMR-002 | **Module:** Live Monitoring and Continuous Compliance  
**Author:** Principal Security Architect & Lead Assurance Engineer (Executor Self-Review)  
**Date:** 2026-11-24T10:54:00+05:30 | **Status:** CONTROLLED TECHNICAL RECORD  
**Scope:** JWT Validation, Session State Integrity, Storage Trade-Offs, and Client Recovery  

---

## 1. JWT Implementation & Verification Architecture

Cryptographic token validation is implemented in `server/middleware/authMiddleware.ts` (`verifyJwtToken`).

### Technical Assessment:
1. **Algorithm Restriction:**
   - Supported algorithm is strictly restricted to `HS256` (`header.alg === 'HS256' && header.typ === 'JWT'`).
   - Tokens bearing `alg: 'none'` or unsupported asymmetric types are rejected with HTTP 401 `AUTH_TOKEN_INVALID`.
2. **Cryptographic Signature Verification:**
   - Signatures are evaluated using constant-time comparison via `crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)`.
   - Prevents timing attacks on HMAC digests.
3. **Claims Validation:**
   - **Issuer:** Must strictly equal `JWT_ISSUER` (`skanda-security-gateway`).
   - **Audience:** Must strictly equal `JWT_AUDIENCE` (`skanda-enterprise-platform`).
   - **Expiration (`exp`):** Reject tokens where `claims.exp < Math.floor(Date.now() / 1000)`.
   - **Clock Skew:** Enforces 5-second skew allowance on `nbf` (not before).
4. **Active Session Revocation (`sid`):**
   - Valid signature is necessary but not sufficient: `isSessionActive(claims.sid)` verifies that the session identifier has not been revoked by logout, timeout, or administrative suspension.
   - Revoked sessions fail closed with HTTP 401 `SESSION_REVOKED`.

---

## 2. Storage Architecture & Threat Model Trade-Offs

The Live Monitoring client stores short-lived session tokens in `window.sessionStorage` under the key `skanda.livemonitoring.session`.

### Storage Security Evaluation:

| Security Vector | `sessionStorage` (Current Design) | `httpOnly` Cookie (Alternative) | `localStorage` (Prohibited) |
| :--- | :--- | :--- | :--- |
| **XSS Exposure** | **Vulnerable:** JavaScript can read `sessionStorage` if an XSS vulnerability exists. | **Protected:** Inaccessible to JavaScript; prevents automated token theft. | **Vulnerable:** JavaScript can read token from any script. |
| **CSRF Exposure** | **Immune:** Transmitted only via explicit `Authorization: Bearer` header, not automatically attached by browser. | **Vulnerable:** Requires anti-CSRF tokens, SameSite attribute, and CORS preflight protections. | **Immune:** Requires explicit header attachment. |
| **Tab Isolation** | **Enforced:** Tokens are scoped strictly to the active browser tab; closing tab purges memory. | Shared across tabs in the same origin session. | Shared across all tabs, windows, and persistent across reboots. |
| **Persistence** | Volatile: Purged upon tab close. | Managed by cookie expiry. | Indefinite persistence until explicitly cleared. |

### Architectural Conclusion:
Under the platform's multi-tenant threat model, `sessionStorage` provides strict tab isolation and zero CSRF exposure without persistent disk residency. Upgrading to `httpOnly` cookies would require platform-wide anti-CSRF infrastructure and cookie middleware. LocalStorage persistence is strictly prohibited. The current `sessionStorage` architecture is retained and confirmed.

---

## 3. Client Session Error Handling & Recovery

### 3.1 Defect Remediated (LMR-002-F-03)
In the previous implementation of `liveMonitoringApiClient.ts`:
```ts
if (res.status === 401 || res.status === 403) {
  clearMonitoringSession();
}
```
**Defect:** Evicting the session upon receiving HTTP 403 Forbidden is a security and operational defect. HTTP 403 indicates that the authenticated user's session is **valid**, but the principal lacks permission for that specific action. Clearing the session upon a 403 causes the client to lose its entire authenticated state when attempting an unauthorized action, creating unexpected re-authentication loops.

### 3.2 Remediated Behavior
The client now enforces strict differentiation between authentication failures and authorization failures:
1. **HTTP 401 (Unauthorized / Expired):**
   - Calls `clearMonitoringSession()` to purge invalid credentials from `sessionStorage`.
   - Halts further authenticated requests until a fresh token is minted or the user re-authenticates.
2. **HTTP 403 (Forbidden / Access Denied):**
   - Retains the valid session in `sessionStorage`.
   - Throws `LiveMonitoringApiError` with status 403 and the backend permission error message.
   - Surfaces the permission denial directly in the UI without wiping the session.
3. **Manual Session Refresh:**
   - The "Refresh" action button invokes `refreshAll({ clearSession: true })`, which explicitly calls `clearMonitoringSession()` to force credential re-issuance upon operator request.
