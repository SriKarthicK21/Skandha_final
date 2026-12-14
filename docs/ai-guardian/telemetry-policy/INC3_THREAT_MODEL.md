# SKANDA AI GUARDIAN – INCREMENT 3 THREAT MODEL (STRIDE)
## Comprehensive Threat Analysis for Telemetry Ingestion, Cryptographic Policy Synchronization, and Endpoint Enforcement

- **Directive Reference:** `SKANDA-AIG-EXT-INC3-001` (WS-10)
- **Classification:** Enterprise Security Threat Model
- **Security Scope:** Attack Surface Analysis, STRIDE Taxonomy, Mitigation Matrix, and Test Traceability
- **Target Audience:** Application Security Engineers, Pen Testers, Cryptographic Auditors

---

## 1. System Overview and Trust Boundaries

The Increment 3 system encompasses four primary trust boundaries:
1. **TB-1: Endpoint Sensor to Network (Untrusted Sensor Boundary):** The browser extension environment running in untrusted client space, subject to DevTools inspection, malicious extensions, or user tampering.
2. **TB-2: Network Transport to Backend Ingestion Gateway:** Protected by TLS 1.3 and cryptographic DPoP device proof-of-possession tokens.
3. **TB-3: Backend Application to Database & Storage:** Protected by ActivationLockGuard, SchemaPresenceGuard, transaction isolation, and tenant-scoped parameter binding.
4. **TB-4: Policy Authoring & Signing Authority:** Segregation of duties boundary isolating draft authors from approvers, and signing keys isolated in cryptographic key service.

```
+-------------------------------------------------------------------------------------------------------+
|                                    TRUST BOUNDARY ARCHITECTURE                                        |
+-------------------------------------------------------------------------------------------------------+
|                                                                                                       |
|  [ Endpoint Browser Client ]                [ Network Transport ]             [ Skanda Backend ]      |
|  +------------------------+                 +-------------------+             +---------------------+ |
|  | Extension Context      |   (TB-1)        | TLS 1.3 + DPoP    |   (TB-2)    | Ingestion Gateway   | |
|  | - Outbox (IndexedDB)   |===============> | MTLS / HTTP API   |===========> | - Privacy Guard     | |
|  | - Policy Cache         |                 |                   |             | - Deduplication     | |
|  | - WebCrypto Engine     |                 +-------------------+             +----------+----------+ |
|  +------------------------+                                                              |            |
|                                                                                          | (TB-3)     |
|                                                                                          v            |
|                                                                               +---------------------+ |
|  [ Policy Authority ]                                                         | Relational DB       | |
|  +------------------------+                                                   | - Telemetry Events  | |
|  | - SoD Approval Core    |   (TB-4)                                          | - Deduplication Log | |
|  | - Deterministic JWS    |===============> [ Distribution API ]              | - Active Policies   | |
|  | - Root Trust Manifest  |                                                   +---------------------+ |
|  +------------------------+                                                                           |
+-------------------------------------------------------------------------------------------------------+
```

---

## 2. STRIDE Threat Analysis

### 2.1 Spoofing (S)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-SPOOF-01** | Device Identity Spoofing: Adversary submits telemetry claiming to be another enrolled device. | `deviceAuthMiddleware`, `/events/batch` | Medium | High | Cryptographic DPoP device token binding with signature verification over HTTP request. | SEC-TEL-001 |
| **T-SPOOF-02** | Tenant Cross-Contamination: Device enrolled in Tenant A attempts to submit events to Tenant B. | `ingestionService` | High | Critical | Path and payload `tenant_id` must strictly match authenticated token claims. | SEC-TEL-002 |
| **T-SPOOF-03** | Rogue Policy Authority: Compromised CDN or local proxy serves forged policy package. | Extension Verification Pipeline | Critical | Critical | Mandatory JWS ES256 signature verification anchored to build-pinned Trust Root Key. | SEC-POL-001 |
| **T-SPOOF-04** | Signing Key Forgery: Adversary self-signs policy with newly generated key not in manifest. | Extension Verification Pipeline | Critical | Critical | Key authorization lookup requires `kid` to exist in active Root-signed Trust Manifest. | SEC-POL-002 |

---

### 2.2 Tampering (T)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-TAMP-01** | In-Flight Telemetry Modification: Proxy alters event severity or removes DLP alerts. | Ingestion Gateway | Medium | High | TLS transport integrity; future client signing; server-side anomaly scoring. | SEC-TEL-005 |
| **T-TAMP-02** | In-Flight Policy Payload Tampering: Intermediary modifies rule action (BLOCK -> ALLOW). | Extension Verification Pipeline | Critical | Critical | Signature verified over exact transmitted JWS payload bytes. Any modification invalidates ES256 check. | SEC-POL-003 |
| **T-TAMP-03** | Policy Downgrade Attack: Adversary replays an older, vulnerable signed policy package. | Extension Verification Pipeline | High | High | Monotonic sequence number enforcement. Sequence $\le$ active is unconditionally rejected. | SEC-POL-004 |
| **T-TAMP-04** | Local Storage Manipulation: Adversary tampers with IndexedDB active policy record. | Extension Runtime | High | High | In-memory verification hash checked on every worker wakeup; failsafe baseline fallback on mismatch. | SEC-POL-008 |
| **T-TAMP-05** | Operating System Clock Rollback: User rolls back system clock to keep expired policy active. | Time Integrity Monitor | Medium | Medium | Server Date header anchoring + monotonic `performance.now()` verification halts execution on time jump. | SEC-POL-009 |

---

### 2.3 Repudiation (R)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-REPU-01** | Repudiation of Telemetry Receipt: Server acknowledges batch, but client believes it failed. | Deduplication Service | Low | Medium | Idempotent per-event acknowledgment. Replay returns `DUPLICATE` without creating double records. | SEC-TEL-003 |
| **T-REPU-02** | Contested Policy Authoring: Author denies creating or publishing a controversial security rule. | Policy Authoring Service | High | High | Strict SoD tracking: distinct `created_by` vs `approved_by` user UUIDs recorded with immutable timestamps. | SEC-POL-005 |
| **T-REPU-03** | Repudiation of Policy Deployment: Endpoint claims never receiving critical blocking policy. | Distribution Acknowledgment | Medium | Medium | Extension records signed acknowledgment receipts with backend upon atomic activation. | SEC-POL-007 |

---

### 2.4 Information Disclosure (I)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-INFO-01** | Class A Data Leakage in Telemetry: Sensitive prompt text or PII transmitted in telemetry payload. | Privacy Guard | Critical | Critical | Recursive property allowlist validator; denylist defense-in-depth; bounded regex; automatic redaction. | SEC-TEL-004 |
| **T-INFO-02** | Policy Reconnaissance: Unauthorized party downloads corporate policy ruleset. | Distribution API | Medium | High | Endpoint authentication required via DPoP; tenant isolation prevents downloading other tenants' policies. | SEC-POL-006 |
| **T-INFO-03** | Employee Surveillance via Telemetry: Telemetry leaks general browsing history outside AI domains. | Extension Sensor Scope | High | High | Sensors strictly bind only to explicit enterprise AI domain patterns; non-AI navigation ignored. | SEC-TEL-006 |

---

### 2.5 Denial of Service (D)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-DOS-01** | Telemetry Batch Flooding: Malicious client sends millions of events to exhaust DB storage. | Ingestion Middleware | High | High | Strict batch size limit ($\le 50$ events); payload size cap ($\le 256$ KB); tenant ingestion rate limiting. | SEC-TEL-007 |
| **T-DOS-02** | Thundering Herd Polling Storm: Thousands of extensions poll policy endpoint simultaneously. | Distribution Protocol | High | High | Uniform randomized jitter ($\pm 20\%$); lightweight `/status` preflight polling; HTTP 304 Not Modified. | SEC-POL-010 |
| **T-DOS-03** | Outbox Storage Exhaustion: Offline client generates excessive telemetry filling browser disk. | Extension Outbox | Medium | Medium | 1,000-event / 5 MB quota ceiling; priority-based eviction drops low-severity audit logs first. | SEC-TEL-008 |
| **T-DOS-04** | Regular Expression DoS (ReDoS): Malicious rule contains catastrophic backtracking pattern. | Policy Semantic Validator | High | High | Build-time and client-time regex complexity validation rejects nested quantifiers and dangerous subpatterns. | SEC-POL-011 |

---

### 2.6 Elevation of Privilege (E)

| Threat ID | Description | Target Component | Impact | Severity | Countermeasure & Mitigation | Test Vector |
|:---|:---|:---|:---|:---|:---|:---|
| **T-ELEV-01** | Self-Approval of Policy Rules: Policy author attempts to approve their own policy draft. | Policy Service Core | High | Critical | Hardcoded SoD assertion: `if (draft.created_by === approver.id) throw 403 Forbidden`. | SEC-POL-012 |
| **T-ELEV-02** | Device Role Escalation: Enrolled device claims policy administrator or author permissions. | Ingestion / Distribution API | Critical | Critical | Device tokens are restricted to endpoint scopes (`scope: device:sync`). Management APIs require user JWT. | SEC-AUTH-001 |
| **T-ELEV-03** | Schema Injection / Bypass: Client passes SQL injection payloads via event metadata fields. | Ingestion Repository | Critical | Critical | Prepared statements; strict schema validation; non-relational metadata stored as sanitized JSON. | SEC-DB-001 |

---

## 3. Security Verification Traceability

Every identified STRIDE threat maps directly to automated test suites in `tests/ai-guardian/`:
- **Telemetry Ingestion Suite:** `tests/ai-guardian/telemetry-policy-integration.test.ts`
- **Extension Cryptographic Suite:** `extension/tests/policyLifecycle.test.ts`
- **Outbox & Resilience Suite:** `extension/tests/telemetryOutbox.test.ts`
- **Security Attack Vectors:** 37 distinct automated attack vector tests as defined in `INC3_SECURITY_TEST_SPEC.md`.
