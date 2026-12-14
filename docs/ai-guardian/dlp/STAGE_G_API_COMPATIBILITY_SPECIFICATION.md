# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: API COMPATIBILITY, INGESTION PIPELINE & PROTOCOL SPECIFICATION

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Sections 7, 8, 10, 16.4)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:10:00.000Z`
- **Assessor Working Personas:** Principal API Architect, Ingestion Pipeline Engineer, Distributed Systems Security Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Canonical API Route:** `POST /api/v1/ai-guardian/telemetry/events/batch` `[CODE_VERIFIED]`

---

## 1. Ordered 15-Step Ingestion Validation Sequence

To prevent resource exhaustion, denial-of-service, tenant spoofing, and data contamination, every incoming telemetry batch request must execute through the strict, deterministic 15-step sequence defined below. **No unauthenticated body is parsed beyond the request size cap.**

```
Client HTTP Request
      |
[Step 1: Transport Security (TLS 1.3)]
      | (Fail: 400 Bad Request / SSL Handshake Termination)
[Step 2: Request Size Cap (Content-Length <= 256 KB)]
      | (Fail: 413 Payload Too Large)
[Step 3: Coarse Rate Limiting (IP & Device Token Bucket)]
      | (Fail: 429 Too Many Requests)
[Step 4: Device Cryptographic Authentication (deviceAuthMiddleware)]
      | (Fail: 401 Unauthorized)
[Step 5: Device & Tenant Lifecycle State Verification]
      | (Fail: 403 Forbidden - Device Revoked / Suspended)
[Step 6: Capability-Lock Verification (LIVE_TELEMETRY_INGESTION)]
      | (Fail: 503 Service Unavailable - Telemetry Ingestion Locked)
[Step 7: Server-Side Tenant Resolution (From Authenticated Credential)]
      | (Sets req.deviceContext.tenant_id; strips wire tenant references)
[Step 8: Strict Envelope Parsing (JSON Syntax & Root Properties)]
      | (Fail: 400 Bad Request - Malformed JSON / Unknown Root Fields)
[Step 9: Version Negotiation & Batch Homogeneity Verification]
      | (Dispatches to v1 or v2 parser; rejects mixed-version batches)
[Step 10: Per-Event Schema, Allowlist, Enum & Timestamp Checks]
      | (Fails individual event: REJECTED with specific validation code)
[Step 11: Per-Event Tenant Policy Catalog Reference Validation]
      | (Fails individual event: REJECTED - Policy/Rule mismatch)
[Step 12: Idempotency Key Probe & Digest Verification (deduplicationService)]
      | (Matches digest -> DUPLICATE; Differs -> CONFLICT)
[Step 13: Per-Event Atomic Database Transaction Persistence]
      | (Fail: 500 / Rollback single event transaction)
[Step 14: Per-Event Batch Result Assembly & HTTP Acknowledgment]
      | (Returns 200 OK / 207 Multi-Status with per-event status array)
[Step 15: Content-Free Audit Ledger Emission]
      | (Writes metadata audit record; 0 Class A content)
Client Response
```

### 1.1 Detailed Step Operations and Failure Behaviors

| Step # | Operation / Gate | Validation Criteria & Enforcement Mechanism | Failure Response Code | Persisted Bytes | Ingestion Failure Behavior |
|:---|:---|:---|:---|:---|:---|
| **1** | **Transport Security** | TLS 1.3 or TLS 1.2 with PFS ciphers. Reject plain HTTP. | `400 Bad Request` | 0 | Connection dropped or redirected. |
| **2** | **Request Size Cap** | Inspect `Content-Length` header; stream cap at 262,144 bytes. | `413 Payload Too Large` | 0 | Request body read terminates immediately; memory allocated is freed. |
| **3** | **Coarse Rate Limit** | Token bucket rate limiter: max 60 batch requests/minute per device. | `429 Too Many Requests` | 0 | Returns `Retry-After: 60` header. |
| **4** | **Device Authentication**| ECDSA/Ed25519 signature verified against enrolled device public key. | `401 Unauthorized` | 0 | Rejects unauthenticated client. |
| **5** | **Device/Tenant State** | Verify device is `ACTIVE` and tenant account is `ACTIVE`. | `403 Forbidden` | 0 | Rejects revoked, suspended, or decommissioned devices. |
| **6** | **Capability-Lock Check**| Read `LIVE_TELEMETRY_INGESTION` flag from `featureFlags` / config. | `503 Service Unavailable` | 0 | If locked, returns 503 with `Retry-After: 300`. Zero data stored. |
| **7** | **Tenant Resolution** | Authoritative lookup of `tenant_id` from device registry. | N/A (Internal) | 0 | Client-asserted `tenant_id` on wire is strictly ignored and rejected. |
| **8** | **Strict Envelope Parse**| JSON parser with strict schema check. Array `events` must have 1..50 items. | `400 Bad Request` | 0 | Rejects malformed JSON or invalid envelope shape. |
| **9** | **Version Negotiation** | Batch must be homogeneous (`schema_version: '1.0'` OR `'2.0'`). | `400 Bad Request` | 0 | Mixed-version batches rejected (`INVALID_BATCH_VERSION_MIX`). |
| **10** | **Per-Event Validation** | Positive allowlist, closed enums, bounds, timestamp skew ($\le 300$ s). | Per-Event `REJECTED` | 0 (for event) | Rejects individual event; continues processing remainder of batch. |
| **11** | **Policy References** | `policy_id` and `rule_id` must exist in tenant's active policy set. | Per-Event `REJECTED` | 0 (for event) | Prevents cross-tenant policy reference leakage. |
| **12** | **Idempotency Check** | Composite key `(tenant_id, device_id, event_id)` probed. | Per-Event Status | 0 (for duplicate) | Same digest $\rightarrow$ `DUPLICATE`; differing digest $\rightarrow$ `CONFLICT`. |
| **13** | **Transactional Write** | Parameterized batch insert with atomic transaction commit. | Per-Event `REJECTED` | Rolled back | Transaction isolation protects database integrity. |
| **14** | **Result Assembly** | Assemble per-event status array (`ACCEPTED`, `DUPLICATE`, etc.). | `200 OK` / `207` | N/A | Returns explicit results for each event in batch. |
| **15** | **Audit Ledger Write** | Content-free telemetry ingestion audit log entry created. | N/A (Post-commit) | Audit log only | Metadata only: device ID, event count, status counts. 0 Class A data. |

---

## 2. API Wire Contract (`/api/v1/ai-guardian/telemetry/events/batch`)

### 2.1 HTTP Request Specification
- **Method:** `POST`
- **Path:** `/api/v1/ai-guardian/telemetry/events/batch`
- **Required Headers:**
  - `Content-Type: application/json`
  - `Authorization: Bearer <device_session_token>`
  - `X-Device-Signature: <base64_ecdsa_signature>`
  - `X-Device-Timestamp: <iso_8601_utc_string>`

#### Request Payload Example (Schema v2 Enforcement Decision)
```json
{
  "schema_version": "2.0",
  "batch_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "sent_at": "2026-11-23T11:08:15.000Z",
  "events": [
    {
      "event_id": "01HZZ5K3D8G88K0Z0D1M2N3P4Q",
      "schema_version": "2.0",
      "event_type": "ENFORCEMENT_DECISION",
      "event_timestamp": "2026-11-23T11:08:14.250Z",
      "interaction_id": "a8f9c5db-407e-421b-b8c6-7f847f60ae4b",
      "platform_id": "openai_chatgpt",
      "payload": {
        "policy_id": "pol_enterprise_dlp_v3",
        "rule_id": "rule_block_pci_credit_card",
        "policy_version": 4,
        "decision": "BLOCK",
        "verified_outcome": "INTERACTION_CANCELLED",
        "inspection_completeness": "FULL",
        "classification_level": "RESTRICTED",
        "regulatory_tags": ["PCI_DSS", "GDPR_PII"],
        "detections": [
          {
            "detector_class": "CREDIT_CARD",
            "match_count": 2
          }
        ]
      }
    }
  ]
}
```

### 2.2 HTTP Response Specification
The endpoint responds with HTTP `200 OK` (or `207 Multi-Status`) containing an array of deterministic per-event results.

```json
{
  "batch_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "received_at": "2026-11-23T11:08:15.120Z",
  "summary": {
    "total": 1,
    "accepted": 1,
    "duplicate": 0,
    "conflict": 0,
    "rejected": 0
  },
  "results": [
    {
      "event_id": "01HZZ5K3D8G88K0Z0D1M2N3P4Q",
      "status": "ACCEPTED",
      "ingested_at": "2026-11-23T11:08:15.115Z"
    }
  ]
}
```

### 2.3 Per-Event Result Status Semantics
- **`ACCEPTED`**: Event passed all 15 validation steps, committed to database, and acknowledged.
- **`DUPLICATE`**: Identical `(tenant_id, device_id, event_id)` with identical `payload_digest` already committed. Acknowledged idempotently; zero duplicate rows written. Client considers event successfully delivered.
- **`CONFLICT`**: Identical `(tenant_id, device_id, event_id)` received with a *differing* payload digest. Mutation rejected, security audit alert flagged. Client must **not** retry.
- **`REJECTED`**: Validation failure (e.g. unknown platform enum, timestamp skew, malformed payload). Error code returned; client must **not** retry.

---

## 3. Version Negotiation & Coexistence Strategy (`SG-D-02`)

### 3.1 Decision Matrix: Versioned Payload vs. Versioned URL

| Criteria | Option 1: Versioned Payload on Existing Endpoint (Recommended) | Option 2: Versioned Endpoint (`/v2/events/batch`) | Evaluated Impact & Recommendation |
|:---|:---|:---|:---|
| **Client Implementation Complexity** | Extension continues using single configured telemetry ingestion URL. Discriminator in JSON body. | Extension must maintain dual URL dispatch logic based on manifest/feature flags. | **Option 1 Preferred:** Simplifies extension networking and permission configuration. |
| **Gateway Routing & WAF Rules** | Single, hardened WAF and rate-limiting rule covers all telemetry ingestion. | Requires duplicating WAF policies and gateway routing rules across routes. | **Option 1 Preferred:** Eliminates routing sprawl and reduces configuration risk. |
| **Backward Compatibility** | Existing v1 extensions continue reporting smoothly to the same URL. | Deployed v1 extensions require maintenance updates to switch routes. | **Option 1 Preferred:** Zero breaking changes for deployed enterprise extensions. |

**Architectural Recommendation (`PROPOSED` under `SG-D-02`):** Implement **Option 1 (Versioned Payload on Existing Route)**.

### 3.2 Mixed-Version Batch Policy
A single HTTP request body must **not** contain a mixture of Schema v1 and Schema v2 events. If an incoming batch contains heterogeneous schema versions, the request is rejected at Step 9 with HTTP `400 Bad Request` and error code `INVALID_BATCH_VERSION_MIX`. This prevents partial transaction degradation and complex dual-pipeline locking.

---

## 4. Idempotency, Replay Resistance & Offline Queue Management

1. **Idempotency vs. Replay Resistance:**
   - *Idempotency:* Enforced via database constraint `UNIQUE (tenant_id, device_id, event_id)` and payload digest verification. Protects against network retry duplicates.
   - *Replay Resistance:* Enforced via client cryptographic signatures (`X-Device-Signature`) containing a monotonic timestamp, paired with a server-enforced $\pm 300$ second timestamp skew window. Captured requests cannot be replayed after the time window expires.
2. **Deduplication Retention Window (`SG-D-09`):**
   The deduplication cache / database index retains `event_id` records for a minimum of 7 days (604,800 seconds), substantially exceeding the maximum accepted event age of 24 hours (86,400 seconds).
3. **Extension Bounded Offline Queue:**
   - The browser extension maintains a bounded local memory/IndexedDB queue capped at `500 events` or `2 MB`.
   - When the client is offline or backend returns 5xx/429, events buffer locally.
   - If queue capacity is reached, the extension enforces a `DROP_OLDEST_UNINSPECTED` drop policy and increments a persistent drop counter.
   - Upon reconnection, the extension emits a `DEVICE_HEALTH` event reporting the exact drop counter before draining remaining telemetry.
