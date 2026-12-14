# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### SESSION AUTHENTICATION & ERROR HANDLING REVIEW

**Document Reference:** `SKANDA-AIG-P0.1-DOC-006`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. ARCHITECTURAL INVARIANT: HTTP 401 VS HTTP 403

The platform architecture establishes strict segregation between authentication failures (401) and authorization denials (403):

| HTTP Status Code | Semantic Meaning | Required Client Behavior | Required Server Behavior |
|---|---|---|---|
| **HTTP 401 Unauthorized** | Identity is missing, unverified, signature invalid, or token expired. | Evict invalid credentials (`clearMonitoringSession()`). Redirect user to sign-in or trigger token refresh. | Log unauthenticated access attempt. Return `UNAUTHENTICATED`. |
| **HTTP 403 Forbidden** | Identity is verified and valid, but caller lacks required permissions for the target action. | **PRESERVE SESSION**. Keep user authenticated; display safe error toast/modal without clearing session storage. | Log denial with correlation ID in server audit ledger. Do NOT disclose permission identifier. |

---

## 2. REGRESSION DISCOVERY & FORENSIC ATTRIBUTION

### 2.1 The Discrepancy
In `docs/live-monitoring/LMR_002_REMEDIATION_REGISTER.md`, the executor recorded:
> *"LMR-002-F-03: Confined clearMonitoringSession() strictly to HTTP 401 Unauthorized. Kept valid session active on 403 while surfacing error."*

However, forensic code inspection of `src/services/liveMonitoring/liveMonitoringApiClient.ts` revealed:
```typescript
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    if (res.status === 401 || res.status === 403) {
      clearMonitoringSession();
    }
    throw new LiveMonitoringApiError(...);
```
**Impact:** A validly logged-in auditor who attempted any mutating action (or clicked a restricted control) had their entire browser session instantly deleted, forcing an unexpected re-login loop.

### 2.2 Reproduction (Red Phase)
The regression was verified and reproduced by automated test in `tests/aig-p01-rbac-containment.test.ts` (Suite 1):
```
[SUITE 1] Session Integrity on HTTP 401 vs 403
  ✗ FAIL [TEST 1]: REGRESSION REPRODUCED: liveMonitoringApiClient clears session on HTTP 403 Forbidden! Must clear strictly on 401.
```

---

## 3. CONTAINMENT REMEDIATION (GREEN PHASE)

### 3.1 Code Correction
Under Section 2.4 containment authority, `src/services/liveMonitoring/liveMonitoringApiClient.ts` was edited to eliminate the 403 eviction:
```typescript
  const payload = await res.json().catch(() => ({}));
  if (!res.ok || payload.success === false) {
    if (res.status === 401) {
      clearMonitoringSession();
    }
    throw new LiveMonitoringApiError(...);
```

### 3.2 Verification
Running `tests/aig-p01-rbac-containment.test.ts` confirmed the fix:
```
[SUITE 1] Session Integrity on HTTP 401 vs 403
  ✓ Client preserves session on HTTP 403 and restricts eviction strictly to 401
```

### 3.3 Cryptographic Source Hash Tracking
- **Pre-Containment Hash:** `452C4E007040C246FF5C9A423366824D33F94DFA5EBD3CA42135AD019F0459F5` (10,990 bytes)
- **Post-Containment Hash:** `E6B2E030AB9FEACE847772E48A26D244492268C5EDDB9C5971A961DD7C90E95B` (10,968 bytes)
- **Diff:** Exactly 1 line modified (`- if (res.status === 401 || res.status === 403)`, `+ if (res.status === 401)`).
