# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# ENTERPRISE TELEMETRY INGESTION & SIGNED POLICY ARCHITECTURE

**Document ID:** `SKANDA-AIG-EXT-INC3-ARCH-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `ENTERPRISE SECURITY ARCHITECTURE & DATA FLOW SPECIFICATION`  
**Status:** `VERIFIED ARCHITECTURAL BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** Principal Enterprise Software Architect & Security Engineering Team  
**Date:** 2026-11-20  

---

## 1. EXECUTIVE ARCHITECTURE OVERVIEW

Browser Extension Increment 3 implements the bidirectional communication channels between the Skanda enterprise platform and the browser extension:
1. **Inbound Telemetry Ingestion:** Secure, privacy-preserving, deduplicated ingestion of Class B (decision metadata) and Class C (extension health) telemetry from client devices.
2. **Outbound Signed Policy Distribution:** Cryptographically signed (RFC 7515 JWS ES256) policy synchronization anchored in an extension-pinned Trust Root with monotonic epoch protection.

```
+----------------------------------------------------------------------------------------------------+
|                                    SKANDA ENTERPRISE PLATFORM                                      |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|   +--------------------------+       +-------------------------+       +-----------------------+   |
|   |   Policy Admin Service   |       |  Policy Signing Service |       | Ingestion & Dedup Svc |   |
|   |  - Author / Review / SoD |------>|  - RFC 7515 JWS ES256   |       |  - Allowlist Validate |   |
|   |  - Deterministic Compile |       |  - Trust Manifest Epoch |       |  - Idempotency & DB   |   |
|   +--------------------------+       +-------------------------+       +-----------------------+   |
|                |                                  |                                ^               |
|                v                                  v                                |               |
|      [aig_policy_packages]              [aig_policy_manifests]            [aig_telemetry_events]   |
|                |                                  |                                |               |
+----------------|----------------------------------|--------------------------------|---------------+
                 |                                  |                                |
                 | (GET /policy/current)            | (GET /policy/manifest)         | (POST /events/batch)
                 | (TLS 1.3 + DPoP)                 | (TLS 1.3 + DPoP)               | (TLS 1.3 + DPoP)
                 v                                  v                                |
+------------------------------------------------------------------------------------|---------------+
|                              SKANDA BROWSER EXTENSION (UNTRUSTED SENSOR)           |               |
+------------------------------------------------------------------------------------|---------------+
|                                                                                    |               |
|   +----------------------------------------------------------------------------+   |               |
|   |                        Background Service Worker Context                   |   |               |
|   |                                                                            |   |               |
|   |  +--------------------+    +--------------------+    +-------------------+ |   |               |
|   |  | Policy Client      |    | Verifier & Store   |    | Telemetry Outbox  |----+               |
|   |  | - Polling / Alarms |    | - WebCrypto Verify |    | - Priority Queue  |                     |
|   |  | - Sync Hints       |    | - Atomic IndexedDB |    | - Retry & Backoff |                     |
|   |  +--------------------+    +--------------------+    +-------------------+ |                     |
|   +----------------------------------------------------------------------------+                     |
|                                         | (Compiled Rules Stamp)                                     |
|                                         v                                                            |
|   +----------------------------------------------------------------------------+                     |
|   |                        Content Script (Isolated World)                     |                     |
|   |  - GenAI Platform Adapters (ChatGPT, Claude, etc.)                         |                     |
|   |  - Local Inspection Engine (DLP Rules, Allow / Warn / Block)               |                     |
|   |  - Zero Prompt Text Exfiltration                                           |                     |
|   +----------------------------------------------------------------------------+                     |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. TRUST MODEL: THE UNTRUSTED SENSOR PARADIGM

In strict adherence to Directive `SKANDA-AIG-EXT-INC3-001` Section 1:

1. **Platform Authority:** Skanda is the authoritative source for tenant identity, device authorization status, and policy definition.
2. **Extension as Untrusted Sensor:** The browser extension runs on an employee-controlled or hostile device. It is treated as an untrusted sensor. All telemetry received from an extension consists of **client-reported observations**, NOT verifiable proof of what occurred on the device.
3. **Attestation Level:** All telemetry records and device states carry `attestation_level = 'SOFTWARE_KEY'`.
4. **Non-Evidentiary Status:** A client-reported event is NOT evidence of employee misconduct, regulatory violation, or compliance failure. A compromised client can fabricate or suppress events.
5. **Policy Acknowledgement Semantics:** A policy acknowledgement (`POST /policy/acknowledge`) certifies only that the client reported activating version $N$; it is not proof that enforcement occurred on the client.

---

## 3. PROGRAMME DATA CLASSES & CROSSWALK

The four data classes defined in Increment 1 remain authoritative and are not redefined:

| Class | Name | Operational Definition in Increment 3 | Wire Handling | Storage Handling |
| :--- | :--- | :--- | :--- | :--- |
| **Class A** | **Local Inspection Data** | Raw prompt text, user queries, document contents, chat histories, keystroke logs. | **STRICTLY FORBIDDEN.** Outbound gate on extension and inbound backend validator reject Class A fields. | **ZERO.** Never stored in any database or log. |
| **Class B** | **Policy Decision Metadata** | Platform ID, rule ID, detector ID, category, decision (`ALLOW`, `WARN`, `BLOCK`), outcome, score bands. | **PERMITTED.** Transmitted in telemetry batches. Bounded, enumerated types only. | Stored in `aig_telemetry_events`. |
| **Class C** | **Diagnostic Telemetry** | Extension version, browser family, installation ID, sync status, clock skew, outbox drop counts. | **PERMITTED.** Transmitted in telemetry batches or heartbeat. | Stored in `aig_telemetry_events` and device registry. |
| **Class D** | **Security Evidence** | Content-bearing forensics (e.g. encrypted snapshot of leaked file). | **STRICTLY GATED.** Not authorized in Increment 3. | **ZERO.** Reserved for future gated capability. |

*Note on Derived Views:* Server-side aggregations, dashboards, and metrics are derived views of Class B and C data, not a new wire class.

---

## 4. ENTITY REUSE MATRIX & SCHEMA FIT ASSESSMENT

In strict accordance with WS-1.3, candidate entities were evaluated against existing Skanda platform tables:

| Domain Need | Candidate Table | Existing Candidate Table | Action | Technical Justification |
| :--- | :--- | :--- | :--- | :--- |
| **Telemetry Events** | `aig_telemetry_events` | `audit_logs` / `live_telemetry_events` | **NEW** | Existing `audit_logs` is human administrative ledger. `live_telemetry_events` (from earlier phases) lacked client-reported observation flags, idempotency digests, and device compound keys. |
| **Telemetry Batches** | `aig_telemetry_batches` | `batch_jobs` | **NEW** | Dedicated batch audit entity recording client batch size, processing latency, and accepted/duplicate/rejected counts. |
| **Event Deduplication** | `aig_telemetry_event_dedup` | None | **NEW** | Compound primary key `(tenant_id, device_id, event_id)` with payload digest to distinguish duplicate vs conflict. |
| **Policy Packages** | `aig_policy_packages` | `policies` / `policy_versions` | **NEW** | Existing `policies` table represents human GRC textual policies (ISO 27001, etc.). AI Guardian policies represent compiled, JWS-signed binary/JSON rulesets. |
| **Policy Approvals** | `aig_policy_approvals` | `approvals` | **DERIVE / REUSE** | Reuses approval workflow conventions with dedicated hash-binding table `aig_policy_approvals` enforcing SoD. |
| **Trust Manifests** | `aig_policy_trust_manifests` | None | **NEW** | Cryptographic epoch tracking and active signing key registry. |
| **Device Context** | `aig_device_registry` | `aig_device_registry` (from Inc 2) | **REUSE** | Reused directly from Increment 2 for device status and key fingerprints. |
| **Administrative Audit** | `audit_logs` | `audit_logs` | **REUSE** | All policy publication, revocation, and signing operations log to existing audit ledger. |

---

## 5. END-TO-END DATA FLOW ARCHITECTURES

### 5.1 Inbound Telemetry Ingestion Flow
```
1. Extension Content Script executes local inspection -> generates Class B metadata event.
2. Event sent via chrome.runtime message to Extension Background Service Worker.
3. Worker enqueues event in IndexedDB Outbox (prioritized: security decisions > health).
4. Outbox flushes batch via POST /api/v1/ai-guardian/telemetry/events/batch:
   - Header: Authorization: DPoP <device_access_token>
   - Header: DPoP: <dpop_proof_jwt>
5. Server Gateway:
   - deviceAuthMiddleware validates DPoP proof & verifies device is ACTIVE in DB.
   - ActivationLockGuard asserts LIVE_TELEMETRY_INGESTION is UNLOCKED.
   - PrivacyGuard executes recursive allowlist check (rejects any Class A fields).
6. IngestionService processes batch in database transaction:
   - Queries aig_telemetry_event_dedup for (tenant_id, device_id, event_id).
   - If not found: Inserts event into aig_telemetry_events, commits, returns ACCEPTED.
   - If found & digest matches: Returns DUPLICATE.
   - If found & digest differs: Flags IDEMPOTENCY_CONFLICT, audits anomaly, returns REJECTED.
7. Extension Outbox receives response:
   - Removes ACCEPTED and DUPLICATE events from IndexedDB queue.
   - Retains RETRYABLE_FAILURE events with exponential backoff & jitter.
   - Discards REJECTED events with diagnostic log.
```

### 5.2 Signed Policy Synchronization Flow
```
1. Tenant Administrator drafts policy via Policy Admin Service.
2. Policy compiled deterministically into JSON structure.
3. Reviewer (CISO / Compliance Officer != Author) approves draft.
4. Signing Service:
   - Verifies approval record and recomputes content hash.
   - Signs package using dedicated Policy Signing Key via RFC 7515 JWS (ES256).
   - Updates Trust Manifest epoch if signing key changed.
   - Persists immutable package in aig_policy_packages.
5. Extension Background Worker polls GET /api/v1/ai-guardian/policy/current:
   - Includes If-None-Match with stored package digest.
   - Server returns 304 Not Modified if unchanged.
   - If update available: Server returns JWS package + signed status document + manifest.
6. Extension Verification Sequence:
   - Step 1: Verify Trust Manifest signature against pinned Trust Root public key.
   - Step 2: Verify manifest epoch is strictly greater than or equal to stored epoch.
   - Step 3: Verify package JWS signature using active kid from verified manifest.
   - Step 4: Parse package; verify tenant binding, sequence > stored sequence, expiry times.
   - Step 5: Write staged package to IndexedDB; atomic pointer switch in single transaction.
7. Worker pushes compiled decision config to Content Scripts.
8. Extension submits client-reported acknowledgement via POST /policy/acknowledge.
```
