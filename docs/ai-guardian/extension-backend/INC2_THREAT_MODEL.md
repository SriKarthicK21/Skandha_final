# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# COMPREHENSIVE THREAT MODEL (STRIDE & RESIDUAL RISK)

**Document ID:** `SKANDA-AIG-EXT-THREAT-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Classification:** `ENTERPRISE SECURITY THREAT MODEL & RISK REGISTER`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Security Architecture & Threat Modeling Working Group  
**Date:** 2026-11-20  

---

## 1. EXECUTIVE SUMMARY & THREAT BOUNDARIES

Increment 2 establishes the cryptographic foundation and backend core integration between the Skanda browser extension and the Skanda platform. Unlike previous prototype iterations that relied on static, shared API credentials (`X-AI-GUARD-Key`), Increment 2 enforces asymmetric cryptographic device registration, hardware/software attestation delineation, RFC 9068 short-lived token binding, RFC 9449 DPoP sender-constrained requests, and dual-custody activation locks.

This threat model rigorously evaluates the system using the Microsoft STRIDE methodology (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege) across all physical and logical execution boundaries:
1. **Host Page DOM to Extension Content Script Boundary** (Isolated World).
2. **Content Script to Background Service Worker Boundary** (`chrome.runtime` message passing).
3. **Background Worker to Storage Boundary** (Extension-Origin IndexedDB).
4. **Extension Background Client to Reverse Proxy / Gateway Boundary** (TLS 1.3 + DPoP).
5. **Gateway / Routes to Backend Application Service Boundary** (Express middleware + Choke points).
6. **Application Service to Persistence Boundary** (Relational SQL + Row-Level Security).

```
                      TRUST & DATA FLOW BOUNDARIES
                      
 [ Web Page DOM ]       [ Extension Content Script ]    [ Extension Background Worker ]
        |                              |                                |
        | (Untrusted)                  | (Isolated World)               | (WebCrypto P-256 Non-Exportable)
        +------ DOM Ingestion -------->+------- chrome.runtime -------->+
                                                                        |
                                                                        | (IndexedDB Isolated Store)
                                                                        v
 [ Persistence Layer ] <----+ [ Backend Device Service ] <---+ [ TLS 1.3 + DPoP Transport ]
 (aig_device_registry)       (Activation Lock & Routes)       (Reverse Proxy / Gateway)
```

---

## 2. THREAT ACTOR PROFILES & CAPABILITIES

| Threat Actor | Motivation | Capabilities & Vectors | Assumed Access Level |
| :--- | :--- | :--- | :--- |
| **TA-1: Malicious Host Page Script** | Steal enterprise credentials, exfiltrate prompt history, spoof device identity. | Injects JavaScript into GenAI platform DOM, manipulates prototypes, monitors events. | Untrusted web page context; zero access to extension background origin. |
| **TA-2: Rogue / Disgruntled Employee** | Bypass DLP controls, clone extension identity to personal laptop, access unapproved models. | Physical/OS access to managed workstation, DevTools on browser, network proxy manipulation. | Authenticated corporate user; OS-level user privileges. |
| **TA-3: Network Adversary (MitM / Proxy)** | Intercept prompt telemetry, steal access tokens, replay administrative commands. | Man-in-the-middle on enterprise TLS inspection proxy, Wi-Fi sniffing, certificate forgery. | TLS interception point between client and gateway. |
| **TA-4: Compromised / Rogue Extension** | Read secrets from other extensions, forge cross-origin communications. | Installed alongside Skanda in Chromium browser; requests high permissions (`<all_urls>`). | Isolated extension context; isolated storage per Chrome sandbox. |
| **TA-5: Compromised Backend Operator** | Elevate tenant privileges, forge device registrations, suppress audit trails. | SQL injection, direct DB access, manipulation of application configs or keys. | Partial server access; bounded by Activation Lock and dual-custody SoD. |

---

## 3. METHODICAL STRIDE THREAT MATRIX

### 3.1 Spoofing (Identity & Origin)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-S1** | **Rogue Device Registration** | Attacker obtains valid enrollment secret and registers an attacker-controlled virtual machine. | 256-bit CSPRNG secret; 1-hour expiry; max 3 attempts; user-binding step (`ADMIN_BOUND` or `USER_CLAIMED`). | Low. Secret theft before consumption. Compensated by audit log of initiating admin and claiming employee. |
| **STR-S2** | **Key Fingerprint Spoofing** | Attacker claims the identity of a known corporate device by presenting its thumbprint. | Public key thumbprint is verified against incoming SPKI via SHA-256; possession proved via ECDSA P-256 signature over fresh nonce. | Negligible. Without the private key, signature verification fails cryptographically. |
| **STR-S3** | **Bearer Token Impersonation** | Attacker intercepts short-lived `at+jwt` token from network logs and presents it to server. | RFC 9449 DPoP sender constraint. Server validates proof signature using the private key matching `cnf.jkt`. | Negligible. Stolen bearer token is useless without matching private key. |
| **STR-S4** | **Legacy Prototype Credential Spoofing** | Attacker presents `X-AI-GUARD-Key: static-secret` from historical prototype docs. | `rejectLegacyPrototypeCredential` middleware rejects any legacy header with HTTP 401 `LEGACY_CREDENTIAL_REJECTED`. | Zero. Static credential is completely decommissioned. |

### 3.2 Tampering (Data & Integrity)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-T1** | **Enrollment Nonce Tampering** | Attacker intercepts `POST /enroll/complete` and alters device ID or nonce payload. | Canonical binary length-prefixed domain-separated message format. Signature covers exact canonical binary. | Negligible. Any bit modification breaks ECDSA P-256 signature verification. |
| **STR-T2** | **Token Claims Tampering** | Attacker decodes `at+jwt`, changes `tenant_id` to victim tenant, and presents token. | Token signed with asymmetric ES256 key from KeyProvider. Middleware verifies signature against trusted public key. | Zero. Tampered payload invalidates asymmetric cryptographic signature. |
| **STR-T3** | **Device State Tampering in DB** | Attacker directly updates `aig_device_registry.status` from `REVOKED` to `ACTIVE`. | Database migrations enforce CHECK constraints and trigger-based revision increments; authoritative DB is immutable. | Low. Requires authoritative DB access. Mitigated by OS-level file permissions and audit logging. |

### 3.3 Repudiation (Accountability & Auditing)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-R1** | **Denial of Enrollment Initiation** | Tenant Admin claims they never generated an enrollment invitation. | `AIG_ENROLLMENT_INITIATED` audit event records `adminUserId`, `tenantId`, `actorIp`, and timestamp in immutable audit log. | Negligible. Platform audit trail is append-only. |
| **STR-R2** | **Denial of Device Ownership** | Employee claims an enrolled device was never used by them. | User claiming binds `claimed_user_id` from verified platform session; subsequent heartbeats log device installation ID. | Low. Mitigated by enterprise SSO binding during claim phase. |

### 3.4 Information Disclosure (Confidentiality & Privacy)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-I1** | **Private Key Extraction** | Malicious content script or attacker inspects background storage to export device private key. | WebCrypto key generated with `extractable: false`. Stored in extension IndexedDB unreachable by content scripts. | Very Low. Chromium security sandbox prevents extraction via JS; OS root memory scraping theoretical risk. |
| **STR-I2** | **Secret Guessing / Timing Leak** | Attacker sends high-volume requests to `/enroll/begin` probing secret existence. | `constantTimeCompare` on secret hashes; lockout after 3 attempts; identical generic error messages. | Negligible. Brute-forcing 256-bit entropy under 3-attempt lockout is mathematically impossible. |
| **STR-I3** | **Prompt Telemetry Leakage in Heartbeat** | Attacker analyzes device heartbeat payloads to monitor employee AI conversations. | Heartbeat payload strictly restricted to Tier 1 operational metadata (`clientVersion`, `acknowledgedPolicyVersion`). Zero text. | Zero. Prompt content is structurally forbidden from device heartbeat. |
| **STR-I4** | **Cross-Tenant Device Enumeration** | Attacker queries `/devices/:id` of another tenant to map hardware assets. | `deviceAuthMiddleware` resolves `tenantId` strictly from token claims; cross-tenant queries return 404/403. | Zero. Strict TenantScope isolation enforced at database query layer. |

### 3.5 Denial of Service (Availability & Resilience)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-D1** | **Heartbeat DB Write Flooding** | Enrolled devices send continuous heartbeat requests to exhaust database IOPS. | `DeviceHeartbeatService` implements 5-minute write coalescing cache. Database write occurs at most once per 300 seconds. | Low. In-memory cache absorbs high-frequency calls, returning HTTP 200 without DB IO. |
| **STR-D2** | **Missing Schema Server Crash** | Requests to device endpoints executed before schema migration crash server runtime. | `SchemaPresenceGuard` verifies table existence; fails closed with HTTP 503 `SERVICE_UNAVAILABLE_SCHEMA_ABSENT`. | Zero. Handled gracefully without process exit or unhandled exception. |
| **STR-D3** | **Activation Lock Choke Point Denial** | Attacker engages kill switch to take down device monitoring globally. | Kill switch engagement requires dual-custody executive approval with audit trail; restricted to emergency containment. | Low. Operational trade-off between enterprise containment and availability. |

### 3.6 Elevation of Privilege (Authorization & Scope)

| ID | Threat Scenario | Attack Vector & Mechanism | Mitigation & Countermeasure | Residual Risk & Compensating Control |
| :--- | :--- | :--- | :--- | :--- |
| **STR-E1** | **Client Tenant Injection** | Attacker supplies `{ "tenantId": "target_corp" }` in request body to act on behalf of another tenant. | `rejectClientAssertedIdentity` middleware immediately rejects any request carrying `tenantId` or `userId` in body/query. | Zero. Platform derives tenant strictly from authenticated cryptographic token or enrollment record. |
| **STR-E2** | **Device Token Presented on Human Admin API** | Compromised device presents its token to `/api/v1/policies` or `/api/v1/risks`. | Device tokens are issued with audience `https://api.skanda.io/v1/ai-guardian/device` and scope `ai_guardian.heartbeat`. | Zero. Human API routes require human user scopes and reject device tokens. |
| **STR-E3** | **Software Key Impersonating Hardware TPM** | Attacker claims `attestation_level: 'HARDWARE_TPM'` during enrollment. | Increment 2 strictly pins `attestation_level = 'SOFTWARE_KEY'`. Client claims of hardware trust are ignored. | Zero. Server-authoritative assignment of attestation level. |

---

## 4. FAILURE MODE ANALYSIS (FAIL-CLOSED BEHAVIOR)

| Component / Subsystem | Failure Condition | Default Behavior | Security Implication |
| :--- | :--- | :--- | :--- |
| **Activation Lock** | Missing configuration, ambiguous environment, database connection loss. | Fails to `LOCKED` (HTTP 423). | Prevents unverified device endpoints from executing. |
| **Database Schema** | `aig_device_registry` missing from database. | Returns HTTP 503 `SERVICE_UNAVAILABLE_SCHEMA_ABSENT`. | Prevents SQL runtime crash or schema corruption. |
| **Key Provider** | Production environment detected without external KMS / Key Vault. | Throws `PRODUCTION_KEY_PROVISIONING_LOCKED`. | Halts token issuance rather than signing with weak local keys. |
| **DPoP Verifier** | Corrupted signature, clock skew > 60s, or replay of `jti`. | Returns HTTP 401 Unauthorized. | Rejects all unconstrained or replayed requests. |
| **Device Status** | Device marked `SUSPENDED` or `REVOKED` in database. | Returns HTTP 403 / 401 immediately on next request. | Zero reliance on token expiration; instant revocation. |

---

## 5. RESIDUAL RISK EVALUATION & RECOMMENDATIONS FOR INCREMENT 3

1. **Software-Held Private Key Risk (Chromium OS Context):**
   * *Assessment:* Private keys generated via WebCrypto with `extractable: false` cannot be exported by malicious JavaScript. However, an attacker with local OS administrative or root privileges could inspect browser memory or profile files.
   * *Residual Risk:* Low.
   * *Recommendation for Increment 3:* Maintain transparent security documentation; do NOT market software-bound keys as "tamper-proof hardware". Evaluate WebAuthn / FIDO2 / TPM attestation for Increment 4+.
2. **Telemetry Ingestion Gate (Increment 3 Authorization):**
   * *Assessment:* Increment 2 authorizes ONLY device enrollment, registry management, token issuance, revocation, and heartbeat. Telemetry ingestion remains strictly UNAUTHORIZED and locked behind `LIVE_TELEMETRY_INGESTION`.
   * *Residual Risk:* Zero in Increment 2.
   * *Recommendation for Increment 3:* Telemetry routes must enforce device token validation and Class B privacy filtering before processing events.
