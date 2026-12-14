# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: TEST & TECHNICAL ASSURANCE PLAN (SPECIFICATION-FIRST)

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Sections 12, 16.6)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Specification ID:** `SPEC-STAGE-G-ASSURANCE-001`
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:20:00.000Z`
- **Assessor Working Personas:** Principal Security Assurance Architect, Quality Engineering Lead, Red Team Privacy Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Test Execution Status:** `ALL TESTS SPECIFIED ONLY; STRICTLY NOT_EXECUTED` (In the absence of explicit human authorization in Invocation, Section 2 mandates tests are NOT_EXECUTED)
- **Sealing Status:** `SEALED AT CREATION` (Specification-first baseline before any implementation)

---

## 1. Assurance Methodology & Environment Boundaries

In accordance with Section 2 and Section 12, all tests are defined specification-first before any implementation occurs. When authorized under the scratch protocol, tests must execute exclusively in disposable environments:

| Environment ID | Boundary / Infrastructure | Permitted Execution Scope | Authoritative Database Status |
|:---|:---|:---|:---|
| **`UNIT`** | In-memory Node.js process | Pure functions: schema validation, regex parsing, canonical hashing, positive allowlist filtering. | Completely excluded. |
| **`INTEGRATION`**| Ephemeral scratch SQLite DB (`scratch/test_db.sqlite`) | Route middleware, device authentication token validation, transaction commit/rollback, deduplication lookups. | Completely excluded; disposable DB created & destroyed. |
| **`SECURITY`** | Isolated mock HTTP harness | Replay attacks, conflicting retries, tenant spoofing, cross-tenant policy injection, capability lock refusal. | Completely excluded; no network access permitted. |
| **`PRIVACY`** | Automated synthetic canary harness | High-entropy canary injection across payload fields, headers, and object keys; byte-level persistence & log scanning. | Completely excluded. |
| **`LOCAL_E2E`** | Mock browser extension service worker | Batch submission, offline buffering, queue overflow drop counters, and recovery drain simulation. | Completely excluded. |

---

## 2. Specification Test Matrix

### 2.1 Unit Test Suite (`UNIT`)

| Test Identifier | Test Description & Target Component | Injected Input / Condition | Expected Assertions & Invariants |
|:---|:---|:---|:---|
| **`SG-UNIT-01`** | **Strict Schema Validation** (`types.ts`) | Payload with missing `event_id` or malformed UUID. | Schema validator returns `INVALID_ENVELOPE`; processing terminates. |
| **`SG-UNIT-02`** | **Schema Version Enforcement** (`privacyGuard.ts`) | Payload with `schema_version: '3.0'` or `'1.5'`. | Validator returns `UNSUPPORTED_SCHEMA_VERSION`. |
| **`SG-UNIT-03`** | **Positive Allowlist Filtering** (`privacyGuard.ts`) | Event payload containing unapproved key `"user_prompt"`. | Property rejected with `ILLEGAL_FIELD_PRESENT`; property name is not reflected in error response. |
| **`SG-UNIT-04`** | **Closed Platform Enumeration** (`types.ts`) | Event with `platform_id: 'chatgpt.com'` (URL/domain). | Validator returns `UNKNOWN_PLATFORM_ID` (enforcing DEC-INC4-14). |
| **`SG-UNIT-05`** | **Timestamp Skew Detection** (`ingestionService.ts`)| Event timestamp $+301$ seconds or $-86401$ seconds from clock. | Validator flags `TIMESTAMP_SKEW_EXCEEDED` or `EVENT_TOO_OLD`. |
| **`SG-UNIT-06`** | **Canonical Digest Generation** (`deduplicationService.ts`)| Identical JSON payloads with scrambled key orderings. | Computes identical SHA-256 canonical digest. |

### 2.2 Integration Test Suite (`INTEGRATION`)

| Test Identifier | Test Description & Target Component | Injected Input / Condition | Expected Assertions & Invariants |
|:---|:---|:---|:---|
| **`SG-INT-01`** | **Ingestion Route Authentication** (`telemetryRoutes.ts`) | Batch POST with missing `Authorization` header. | HTTP `401 Unauthorized` returned; zero service logic invoked. |
| **`SG-INT-02`** | **Tenant Attribution Isolation** (`deviceAuthMiddleware.ts`)| Client asserts `tenant_id: 'tenant_malicious'` in payload. | Wire tenant ignored; event bound strictly to authenticated device's `tenant_id`. |
| **`SG-INT-03`** | **Idempotent Duplicate Delivery** (`deduplicationService.ts`)| Batch containing previously ingested `event_id` with identical digest. | Returns per-event status `DUPLICATE`; zero additional database rows written. |
| **`SG-INT-04`** | **Conflicting Retry Rejection** (`deduplicationService.ts`)| Batch containing previously ingested `event_id` with altered `decision`.| Returns per-event status `CONFLICT`; mutation rejected; audit alert logged. |
| **`SG-INT-05`** | **Atomic Batch Rollback** (`ingestionService.ts`)| Simulated database disk error on event #3 of 5. | Transaction rolls back; uncommitted events not written; client receives 500. |

### 2.3 Security & Adversarial Test Suite (`SECURITY`)

| Test Identifier | Test Description & Attack Vector | Adversarial Payload / Attack Scenario | Expected Security Defense & Invariant |
|:---|:---|:---|:---|
| **`SG-SEC-01`** | **Replay Attack Resistance** | Re-submitting an identical intercepted raw HTTP request after 10 minutes. | Rejected at Step 10 due to timestamp skew ($> 300$ s window expiration). |
| **`SG-SEC-02`** | **Server-Derived Type Injection** | Extension client transmits `event_type: 'POTENTIAL_EXPOSURE'`. | Gateway rejects event immediately with `UNAUTHORIZED_EVENT_TYPE`. |
| **`SG-SEC-03`** | **Cross-Tenant Policy Reference** | Tenant A device submits `policy_id` belonging to Tenant B. | Step 11 policy reference check fails with `TENANT_POLICY_MISMATCH`. |
| **`SG-SEC-04`** | **Capability-Lock Enforcement** | Ingestion attempt while `LIVE_TELEMETRY_INGESTION = false`. | HTTP `503 Service Unavailable` returned immediately; 0 bytes persisted. |
| **`SG-SEC-05`** | **Request Size Flooding** | Submitting batch request payload exceeding 262,144 bytes (256 KB). | Terminated at Step 2 with HTTP `413 Payload Too Large`. |

### 2.4 Automated Privacy Canary Red-Team Suite (`PRIVACY`)

| Test Identifier | Target Boundary | Canary Injected | Verification Methodology & Invariant |
|:---|:---|:---|:---|
| **`SG-PRV-01`** | Payload Property Value | `CANARY_CREDIT_CARD_4111222233334444` | Injected into event payload. Automated scanner inspects SQLite tables, WAL, server stdout/stderr, and HTTP response. **Zero byte occurrence allowed.** |
| **`SG-PRV-02`** | Payload Property Key | `CANARY_CONFIDENTIAL_PROMPT_KEY_XYZ` | Injected as JSON key name. Assert unknown key rejected (`ILLEGAL_FIELD_PRESENT`) and canary string **never reflected in logs or error bodies**. |
| **`SG-PRV-03`** | HTTP Request Header | `X-Canary-Exfiltrate: CANARY_SECRET_DATA` | Assert header stripped and never written to database or access logs. |
| **`SG-PRV-04`** | Audit Ledger Verification| Ingestion of 50 enforcement events. | Inspect `aig_audit_ledger`. Assert only event counts, status codes, and timestamps exist; zero prompt or file strings present. |

### 2.5 Regression & Backward Compatibility Suite (`REGRESSION`)

| Test Identifier | Baseline Compatibility Target | Injected Scenario | Expected Behavior |
|:---|:---|:---|:---|
| **`SG-REG-01`** | Increment 3 Schema v1 Payloads | Submitting legacy `schema_version: '1.0'` batch. | Processed cleanly by v1 ingestion path; committed to `aig_telemetry_events`. |
| **`SG-REG-02`** | Heterogeneous Batch Rejection | Submitting batch mixing v1 and v2 events. | Rejected at Step 9 with HTTP 400 `INVALID_BATCH_VERSION_MIX`. |
| **`SG-REG-03`** | Increment 3 Heartbeat & Policy Sync | Submitting `/heartbeat` and policy sync calls. | Zero behavioral or interface regressions against Increment 3 contracts. |

---

## 3. Count Invariant Oracle (Mathematical Verification)

To prevent double-counting, metric distortion, or silent drop bugs in telemetry processing, the verification test harness enforces an immutable mathematical count oracle:

$$\text{Total Ingested Events} \equiv \sum (\text{Blocked} + \text{Redacted} + \text{Warned} + \text{Allowed} + \text{Unavailable})$$

$$\text{Total Ingested Detections} \equiv \sum_{i=1}^{N} \sum_{k \in \text{Classes}} \text{match\_count}_{i,k}$$

- **Oracle Rule:** Any divergence between the total committed `ENFORCEMENT_DECISION` events and the sum of derived enforcement classes indicates a fatal schema or deduplication defect, halting certification.
- **Exposure Invariant:** $\text{Blocked Events} \cap \text{Exposure Events} \equiv \emptyset$. A blocked interaction was cancelled prior to egress and is mathematically excluded from exposure metrics.

---

## 4. Cryptographic Specification Seal

This verification specification is authored, finalized, and cryptographically sealed prior to any code implementation:

- **Specification ID:** `SPEC-STAGE-G-ASSURANCE-001`
- **Sealed Timestamp:** `2026-11-23T11:20:00.000Z`
- **Sealing Rule:** Subsequent amendments may add or tighten test conditions only. Weakening or removing any test condition requires explicit recorded human authorization and an updated cryptographic digest.
- **Executor Self-Review Disclosure:** Authored under working personas; formal independent assurance requires review by the named human validator recorded in governance registers.
