# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# SPECIFICATION-FIRST SECURITY TEST SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-INC3-SEC-TEST-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `SECURITY TESTING & VERIFICATION SPECIFICATION`  
**Status:** `ACTIVE SPECIFICATION (PRE-IMPLEMENTATION BASELINE)`  
**Author:** AI Guardian Security & Quality Engineering Team  
**Date:** 2026-11-20  

---

## 1. PURPOSE & METHODOLOGY

In strict accordance with Directive `SKANDA-AIG-EXT-INC3-001` Section 0.4 and Section WS-1.4, this security test specification is authored and cryptographically hashed **prior to the implementation of any backend telemetry or policy code**.

Compensating controls require that:
1. Negative security tests outnumber positive functional tests.
2. Every attack condition specifies its injected payload, expected behavior, and pass criterion.
3. Key security controls are verified through deliberate fault injection and mutation checks.

---

## 2. ATTACK VECTOR SPECIFICATIONS & TEST MATRICES

### 2.1 Telemetry Contract & Privacy Attack Matrix (WS-2 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-TEL-01** | **Class A Prompt Content Injection** | Event contains field `promptText: "Confidential Project X"` | Rejected by backend allowlist validator before DB insertion. | HTTP 400 `INVALID_TELEMETRY_PAYLOAD`; zero text in DB, logs or error response. |
| **SEC-TEL-02** | **Nested Object Content Smuggling** | Event contains `{ metadata: { rawInput: "user prompt..." } }` | Rejected by recursive allowlist validator. | Rejection at nesting depth; HTTP 400. |
| **SEC-TEL-03** | **Encoded Payload Smuggling** | Base64/Hex encoded prompt strings in constrained fields | Rejected by pattern/length validator. | Rejection; never decoded and accepted. |
| **SEC-TEL-04** | **Prototype Pollution Injection** | Payload contains `__proto__`, `constructor`, `prototype` keys | Rejected immediately by strict JSON parser / validator. | Object prototype untouched; request rejected. |
| **SEC-TEL-05** | **Client Identity Spoofing in Body** | Payload asserts `{ tenantId: "victim_tenant", deviceId: "victim_dev" }` | Rejected with HTTP 400 `CLIENT_ASSERTED_IDENTITY_REJECTED`. | Tenant & device resolved strictly from token context. |
| **SEC-TEL-06** | **Future-Dated Event Injection** | Client event timestamp set 2 hours in the future | Rejected or flagged with `CLOCK_SKEW_FUTURE_REJECTED`. | Skew tolerance bounds enforced ($\le 300\text{s}$). |
| **SEC-TEL-07** | **Ancient Event Injection** | Client event timestamp set 60 days in the past | Rejected with `EVENT_TOO_OLD`. | Event age limit enforced ($\le 30\text{ days}$). |
| **SEC-TEL-08** | **Oversized Batch Attack** | Batch contains 500 events (exceeds cap of 100) | Rejected with HTTP 413 `BATCH_SIZE_EXCEEDED`. | Batch limit enforced before parsing. |
| **SEC-TEL-09** | **Oversized String / Number Injection** | Rule ID string contains 10,000 characters | Rejected with HTTP 400 `FIELD_BOUND_EXCEEDED`. | Length bounds enforced on all enumerations and IDs. |

### 2.2 Telemetry Ingestion & Idempotency Attack Matrix (WS-3 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-IDEMP-01** | **Identical Event Replay** | Same `(tenantId, deviceId, eventId)` submitted with identical digest | Server returns `DUPLICATE` with original disposition; zero duplicate rows. | Exactly 1 row in DB; HTTP 200 `DUPLICATE`. |
| **SEC-IDEMP-02** | **Conflicting Event Digest Replay** | Same `(tenantId, deviceId, eventId)` submitted with different payload digest | Server rejects with `REJECTED` code `IDEMPOTENCY_CONFLICT`. | Second event rejected; anomaly audited. |
| **SEC-IDEMP-03** | **Cross-Device Event ID Collision** | Device B submits same `eventId` UUID as Device A | Both succeed independently; scoped by `(tenantId, deviceId)`. | Unique constraint is compound; zero cross-device collision. |
| **SEC-IDEMP-04** | **Acknowledgement-After-Commit** | Transaction failure injected immediately before commit | Server returns `RETRYABLE_FAILURE`; client retains event in outbox. | `ACCEPTED` disposition returned ONLY after commit. |
| **SEC-IDEMP-05** | **Partial Batch Failure Isolation** | Batch of 5 events where event 3 violates schema | Events 1, 2, 4, 5 return `ACCEPTED`; event 3 returns `REJECTED`. | Savepoints / per-event isolation prevents batch drop. |
| **SEC-IDEMP-06** | **Extension Outbox Removal Rule** | Client receives response with 1 `ACCEPTED`, 1 `REJECTED`, 1 `RETRYABLE` | Outbox removes `ACCEPTED` & `REJECTED`; keeps `RETRYABLE` for backoff retry. | Outbox retains retryables; purges rejected with diagnostic. |

### 2.3 Policy Compilation & Authoring Lifecycle Attack Matrix (WS-4 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-POL-01** | **Self-Approval SoD Violation** | Author attempts to approve their own policy draft | Rejected with HTTP 403 `SEGREGATION_OF_DUTIES_VIOLATION`. | Author ID cannot match Approver ID. |
| **SEC-POL-02** | **Approval-Hash Mismatch Attack** | Policy content modified after approval, submitted for signing | Rejected with HTTP 400 `APPROVAL_HASH_MISMATCH`. | Signing service re-verifies approved content hash. |
| **SEC-POL-03** | **Enforcement-Bearing Policy Lockout** | Policy with `BLOCK` published while `ENFORCEMENT_AND_BLOCKING` locked | Rejected with HTTP 423 `CAPABILITY_LOCKED`. | Activation lock halts publication of enforcement policy. |
| **SEC-POL-04** | **Weakened Platform Floor** | Tenant policy disables signature verification or enables unlisted origin | Rejected during compilation with `INVALID_POLICY_BOUNDS`. | Tenant settings cannot weaken platform minimums. |
| **SEC-POL-05** | **Executable Code / Regex Injection** | Policy contains arbitrary regex or JavaScript function strings | Rejected during compilation with `DECLARATIVE_GRAMMAR_VIOLATION`. | Only declarative configurations over built-in detectors accepted. |
| **SEC-POL-06** | **Deterministic Compilation Verification** | Same baseline + settings compiled twice | Byte-level SHA-256 of compiled packages are 100% identical. | Deterministic sorting and serialization verified. |

### 2.4 Cryptographic Signing & Trust Path Attack Matrix (WS-5 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-SIGN-01** | **JWS Algorithm Confusion (`alg: none`)** | Policy JWS header `{ "alg": "none", "typ": "aig-policy+jws" }` | Rejected by signature verifier before parsing. | Non-asymmetric algorithms rejected. |
| **SEC-SIGN-02** | **JWS Embedded Key Injection** | JWS header contains rogue `jwk` or `x5u` key | Rejected by signature verifier before parsing. | Embedded untrusted keys rejected. |
| **SEC-SIGN-03** | **Signed-Bytes Tampering** | Single byte modified in payload after JWS signature generation | Cryptographic signature verification returns `false`. | Package rejected; last valid policy retained. |
| **SEC-SIGN-04** | **Retired / Revoked Signing Key** | Package signed with key revoked in trust manifest | Rejected by extension policy verifier with `SIGNING_KEY_REVOKED`. | Manifest active `kid` check fails closed. |
| **SEC-SIGN-05** | **Trust Manifest Epoch Rollback** | Attacker serves validly-signed manifest with epoch lower than stored | Rejected with `MANIFEST_EPOCH_ROLLBACK_DETECTED`. | Stored epoch is strictly monotonic. |
| **SEC-SIGN-06** | **Expired Trust Manifest** | Manifest timestamp exceeds `notAfter` validity | Rejected with `MANIFEST_EXPIRED`. | Manifest freshness window enforced. |
| **SEC-SIGN-07** | **Development Trust Root in Production** | Production extension build presented with dev trust root | Build guard test and runtime verifier reject development root. | Production builds strictly pin production root. |

### 2.5 Distribution Protocol & Cross-Tenant Attack Matrix (WS-6 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-DIST-01** | **Cross-Tenant Policy Query** | Device from Tenant A queries `/policy/current` with Tenant B token | Rejected with HTTP 403 Forbidden or tenant mismatch. | Policy resolved strictly from authenticated token tenant. |
| **SEC-DIST-02** | **Cross-Tenant Policy Substitution** | Attacker serves Tenant B's signed package to Tenant A's extension | Extension verifier detects `package.tenant_id != stored_tenant_id`. | Package rejected with `TENANT_BINDING_MISMATCH`. |
| **SEC-DIST-03** | **Sequence Downgrade Attack** | Attacker serves older validly-signed package (sequence $N-1$) | Extension verifier detects `package.sequence <= stored_sequence`. | Rollback rejected with `SEQUENCE_DOWNGRADE_REJECTED`. |
| **SEC-DIST-04** | **Policy Freeze Attack** | Attacker withholds updates beyond `validUntil` of status document | Extension detects status document expiry; enters `EXPIRED_CACHED`. | Signed status validity window prevents infinite freeze. |
| **SEC-DIST-05** | **Forged Sync Hint Denial-of-Service** | Attacker injects forged hint in heartbeat response | Extension performs single background check; ignores hint if invalid. | Hint triggers only a sync attempt; never alters policy directly. |

### 2.6 Extension Lifecycle & Time Integrity Attack Matrix (WS-7 & WS-12)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-LIFE-01** | **Crash-Interrupted Activation** | Worker killed between package write and active-pointer switch | Extension recovers on startup with last valid active policy intact. | Atomic single-transaction pointer switch verified. |
| **SEC-LIFE-02** | **Clock Rollback Attack** | System clock rolled backward by 30 days to revive expired policy | Anomaly detected (`now < last_seen_time`); state becomes `EXPIRED_CACHED`. | Time-travel manipulation fails closed. |
| **SEC-LIFE-03** | **Offline Age Exceeded** | Device disconnected from server for longer than `maxOfflineAge` | Policy transitions to `EXPIRED_CACHED`; restricted baseline applies. | Offline window bounds exposure. |
| **SEC-LIFE-04** | **Unknown Capability Injection** | Policy attempts to enable a capability not present in manifest | Extension ignores unknown capability flag; reports diagnostic. | Policy cannot expand extension capabilities. |

### 2.7 Activation Lock & Schema Presence Attack Matrix (WS-3, WS-6 & WS-11)

| Test ID | Attack / Condition Description | Injected Condition / Payload | Expected System Behavior | Pass Criterion |
| :--- | :--- | :--- | :--- | :--- |
| **SEC-LOCK-01** | **Telemetry Ingestion Default Locked** | Client invokes `POST /telemetry/events/batch` while capability locked | Returns HTTP 423 `CAPABILITY_LOCKED`. | Route halt before ingestion handler execution. |
| **SEC-LOCK-02** | **Policy Distribution Default Locked** | Client invokes `GET /policy/current` while capability locked | Returns HTTP 423 `CAPABILITY_LOCKED`. | Route halt before distribution handler execution. |
| **SEC-LOCK-03** | **Schema Presence Guard Fail-Closed** | Endpoints invoked when migration 021 tables do not exist on DB | Returns HTTP 503 `SERVICE_UNAVAILABLE_SCHEMA_ABSENT`. | Clean fail-closed without runtime crash. |
