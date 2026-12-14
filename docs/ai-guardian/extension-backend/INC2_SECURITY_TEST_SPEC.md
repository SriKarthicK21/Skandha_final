# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# SPECIFICATION-FIRST SECURITY TEST SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-SEC-TEST-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Classification:** `SECURITY TESTING & VERIFICATION SPECIFICATION`  
**Status:** `ACTIVE SPECIFICATION (PRE-IMPLEMENTATION BASELINE)`  
**Author:** AI Guardian Security & Quality Engineering Team  
**Date:** 2026-11-20  

---

## 1. PURPOSE & METHODOLOGY

In strict accordance with Directive `SKANDA-AIG-EXT-INC2-001` Section 0.5 and WS-1.3, this security test specification is authored and cryptographically hashed **prior to the implementation of any backend enrollment or credential code**. It defines the exact attack conditions, expected results, pass criteria, and test IDs across all operational vectors.

Compensating controls require that negative security tests outnumber positive functional tests, and that key security mechanisms are proved through deliberate fault injection and mutation checks.

---

## 2. ATTACK VECTOR SPECIFICATIONS & TEST MATRICES

### 2.1 Enrollment Protocol Attack Matrix (WS-3 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-ENR-01** | **Secret Guessing / Brute Force** | Attacker submits 5 random 256-bit secrets | All rejected with generic 400/404 error; rate-limited; attempts audited. | Constant-time comparison; indistinguishable timing; lockout after max attempts. |
| **SEC-ENR-02** | **Expired Secret Enrollment** | Secret submitted 1 second after `expires_at` | Rejected with generic invalid error. | No challenge issued; status EXPIRED. |
| **SEC-ENR-03** | **Reused Secret Enrollment** | Secret submitted after request is `COMPLETED` | Rejected with generic invalid error. | No challenge issued; audit alert logged. |
| **SEC-ENR-04** | **Invalid Named Curve Attack** | Public key encoded with `secp256k1` or `ed25519` | Rejected with validation error. | Server validates named curve is strictly `P-256`. |
| **SEC-ENR-05** | **Off-Curve Public Key Attack** | Point coordinates $(x, y)$ that do not satisfy $y^2 \equiv x^3 - 3x + b \pmod p$ | Rejected with validation error. | Cryptographic verification throws; rejected at Begin phase. |
| **SEC-ENR-06** | **Explicit Curve Parameters Injection** | ASN.1 SPKI with explicit curve parameters instead of named curve OID | Rejected with validation error. | ASN.1 parser rejects explicit parameters. |
| **SEC-ENR-07** | **Revoked Public Key Re-Registration** | Public key thumbprint matches a previously REVOKED device | Rejected with generic error. | Cannot re-enroll revoked key; no existence leak. |
| **SEC-ENR-08** | **Mismatched Challenge Nonce Signature** | Extension signs challenge nonce from a different enrollment request | Rejected with 400 Invalid Signature. | Signature verification fails; challenge burned. |
| **SEC-ENR-09** | **Replayed Complete Request** | Attacker replays valid complete payload after first commit | Rejected with generic error. | Challenge was consumed atomically; request fails. |
| **SEC-ENR-10** | **Concurrent Complete Race Condition** | 5 simultaneous `POST /complete` requests with identical valid signature | Exactly 1 request succeeds; 4 requests fail. | Atomic single-use conditional update on DB. |
| **SEC-ENR-11** | **Client-Supplied Tenant Injection** | Request body contains `{ tenantId: 'tenant-victim' }` | Rejected with 400 Validation Error. | Server rejects client-supplied tenant fields; resolves tenant solely from enrollment record. |
| **SEC-ENR-12** | **Client-Supplied User Association** | Request body contains `{ userId: 'user-ceo' }` | Rejected with 400 Validation Error. | User binding derived strictly from server-authenticated session. |
| **SEC-ENR-13** | **Cross-Tenant User Claim (Confused Deputy)** | Employee of Tenant B attempts to claim enrollment code belonging to Tenant A | Rejected with 404 Not Found (no existence leak). | Cross-tenant claim blocked; audited. |
| **SEC-ENR-14** | **IEEE P1363 vs. DER Signature Interop** | Valid ECDSA signature encoded as IEEE P1363 (64 bytes raw r\|s) | Server accepts signature seamlessly. | Cryptographic verification supports IEEE P1363 & DER. |

---

### 2.2 Device Token & Credential Attack Matrix (WS-4 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-TOK-01** | **Algorithm Confusion Attack (`alg: none`)** | JWT header `{ "alg": "none", "typ": "at+jwt" }` | Rejected with 401 Unauthorized. | Middleware rejects non-asymmetric algorithm. |
| **SEC-TOK-02** | **Symmetric Key Confusion (`alg: HS256`)** | JWT signed with server public key treated as HMAC secret | Rejected with 401 Unauthorized. | Pinned allowlist allows only ES256. |
| **SEC-TOK-03** | **Embedded Key Header Injection (`jwk` / `jku`)** | Attacker injects rogue key in `jwk` or `jku` header | Rejected with 401 Unauthorized. | Verification ignores and rejects untrusted header keys. |
| **SEC-TOK-04** | **Unknown / Retired `kid`** | Token signed with unknown key ID | Rejected with 401 Unauthorized. | KeyProvider fails to resolve key; fails closed. |
| **SEC-TOK-05** | **Expired Access Token** | Token presented 1 second after `exp` timestamp | Rejected with 401 Unauthorized (Token Expired). | Clock skew tolerance $\le 5\text{ seconds}$; expired token rejected. |
| **SEC-TOK-06** | **Audience Confusion Attack** | Human JWT presented to device route (`aud: https://api.skanda.io/v1`) | Rejected with 401 Unauthorized. | Device routes require `aud: https://api.skanda.io/v1/ai-guardian/device`. |
| **SEC-TOK-07** | **Device Token on Human Route** | Device JWT presented to `/api/v1/risks` or `/api/v1/policies` | Rejected with 401/403 Unauthorized. | Human routes reject device principal tokens. |
| **SEC-TOK-08** | **Forged Tenant Claim in Token** | Attacker tampers with `tenant_id` claim in JWT payload | Signature verification fails; rejected with 401. | Token signature tampering detected immediately. |
| **SEC-TOK-09** | **Missing Device Confirmation (`cnf`)** | Token lacks `cnf: { jkt: "..." }` thumbprint claim | Rejected with 401 Unauthorized. | Device token must carry confirmation claim. |
| **SEC-TOK-10** | **Legacy Prototype API Key Presentation** | Request sends `X-AI-GUARD-Key: <legacy-key>` to device routes | Rejected with 401 Unauthorized. | Legacy static credential is never accepted on device routes. |

---

### 2.3 DPoP Sender-Constraint Attack Matrix (WS-4 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-DPOP-01** | **Stolen Bearer Token (Missing DPoP Proof)** | Attacker presents valid token without `DPoP` header | Rejected with 401 Unauthorized (`DPoP proof required`). | Sender constraint enforced; bare tokens rejected. |
| **SEC-DPOP-02** | **DPoP Proof Key Thumbprint Mismatch** | DPoP proof signed with Key B, token bound to Key A | Rejected with 401 Unauthorized. | `jkt` in DPoP header must match `cnf.jkt` in token. |
| **SEC-DPOP-03** | **DPoP HTTP Method Mismatch** | Proof created for `GET`, presented on `POST` | Rejected with 401 Unauthorized. | Proof `htm` claim must match request method. |
| **SEC-DPOP-04** | **DPoP HTTP URL Mismatch** | Proof created for `/heartbeat`, presented on `/renew` | Rejected with 401 Unauthorized. | Proof `htu` claim must match request URL path. |
| **SEC-DPOP-05** | **DPoP `jti` Replay Attack** | Attacker replays identical valid DPoP proof within 60s | Rejected with 401 Unauthorized (`DPoP proof replayed`). | `jti` stored in replay cache with TTL; second presentation fails. |
| **SEC-DPOP-06** | **Stale DPoP Proof** | DPoP proof `iat` timestamp > 120 seconds in the past | Rejected with 401 Unauthorized (`DPoP proof expired`). | Strict 60-second acceptance window. |

---

### 2.4 Revocation & Suspension Attack Matrix (WS-4 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-REV-01** | **Immediate Request Rejection on Revocation** | Device status changed to `REVOKED`; active token presented | Rejected with 401 Unauthorized (Device Revoked). | Database status checked on request; tokens immediately refused. |
| **SEC-REV-02** | **Immediate Request Rejection on Suspension** | Device status changed to `SUSPENDED`; active token presented | Rejected with 403 Forbidden (Device Suspended). | Device status checked on request; credentials refused. |
| **SEC-REV-03** | **Token Renewal on Revoked Device** | Revoked device requests new token with valid signature | Rejected with 403 Forbidden. | Renewal endpoint checks device status; refuses credentials. |
| **SEC-REV-04** | **Emergency Key Revocation (`kid` revocation)** | Key ID revoked in KeyProvider; valid unexpired token presented | Rejected with 401 Unauthorized. | Emergency key retirement invalidates all tokens signed by `kid`. |

---

### 2.5 Activation Lock & Fail-Closed Attack Matrix (WS-6 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-LOCK-01** | **Default Deny on Live Entry Points** | Client invokes `/api/v1/ai-guardian/device/enroll/begin` while locked | Rejected with HTTP 423 Locked (`EXTERNAL_INTEGRATIONS locked`). | Entry point registry guard halts request before handler execution. |
| **SEC-LOCK-02** | **Global Kill-Switch Engagement** | Global kill-switch activated; client invokes device heartbeat | Rejected with HTTP 423 Locked. | Kill-switch overrides any temporary capability unlock. |
| **SEC-LOCK-03** | **Missing Database Table Guard** | Endpoint invoked when `aig_device_registry` table does not exist | Returns HTTP 503 Service Unavailable; fails closed. | Schema-presence guard halts cleanly without unhandled exception. |
| **SEC-LOCK-04** | **Missing Production Key Provider** | Token issuance requested in production environment without KMS | Fails closed with audited feature unavailable event; no crash. | Server does not fall back to insecure local key in production. |

---

### 2.6 Privacy, Canary & Audit Attack Matrix (WS-6 & WS-9)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-PRIV-01** | **Enrollment Secret in Audit Log Leak** | Initiation generates 256-bit secret `CANARY_SECRET_...` | Audit log records SHA-256 hash only. | Raw secret absent from database, audit ledger, and server logs. |
| **SEC-PRIV-02** | **Private Signing Key Material in Database** | Device public key registered during complete phase | Database stores SPKI public key only. | Private key material never present in server storage. |
| **SEC-PRIV-03** | **Cross-Tenant Object Probing** | Tenant B administrator queries `/api/v1/ai-guardian/device/dev_A1` | Returns 404 Not Found with generic body. | Zero existence leak across tenant boundaries. |

---

## 3. SPECIFICATION ATTESTATION

This specification defines the 37 mandatory security test conditions that govern Increment 2 engineering. All tests must be executed with automated assertion runners, and passing evidence must be recorded before declaring Gate 1A or Gate 2 readiness.
