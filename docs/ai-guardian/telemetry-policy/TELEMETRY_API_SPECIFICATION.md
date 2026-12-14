# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# TELEMETRY INGESTION API SPECIFICATION

**Document ID:** `SKANDA-AIG-EXT-INC3-API-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `REST API SPECIFICATION & PROTOCOL CONTRACT`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Backend Integration Working Group  
**Date:** 2026-11-20  

---

## 1. ENDPOINT SUMMARY & CHOKE POINTS

Increment 3 introduces the telemetry ingestion endpoint under the verified existing API namespace:

* **Endpoint:** `POST /api/v1/ai-guardian/telemetry/events/batch`
* **Transport:** HTTPS (TLS 1.3 mandated)
* **Authentication Scheme:** `DPoP <DeviceAccessToken>` (RFC 9068 + RFC 9449)
* **Governing Capability:** `LIVE_TELEMETRY_INGESTION` (defaults strictly to `LOCKED`)
* **Maximum Request Body Size:** 512 KB
* **Maximum Batch Size:** 100 events per request

### 1.1 Middleware Verification Order (Fail-Closed Execution)
Every incoming request traverses an ordered sequence of fail-closed middleware guards:
```
[ Incoming Request ]
         |
         v
1. Payload Size Guard (max 512 KB; HTTP 413 if exceeded)
         |
         v
2. rejectClientAssertedIdentity (Rejects tenantId/userId in body/query; HTTP 400)
         |
         v
3. rejectLegacyPrototypeCredential (Rejects X-AI-GUARD-Key; HTTP 401)
         |
         v
4. authenticateDevice (Validates at+jwt, DPoP proof, jti replay, freshness; HTTP 401)
         |
         v
5. Device Status Check (Verifies device is ACTIVE in aig_device_registry; HTTP 401/403)
         |
         v
6. requireTelemetryIngestionLock (Verifies LIVE_TELEMETRY_INGESTION is UNLOCKED; HTTP 423)
         |
         v
7. requireTelemetrySchema (Verifies migration 021 tables present; HTTP 503)
         |
         v
8. IngestionService.processBatch (Allowlist validation, idempotency, persistence)
         |
         v
[ HTTP 200 Response with Per-Event Dispositions ]
```

---

## 2. REQUEST CONTRACT & HEADERS

### 2.1 HTTP Request Headers

| Header Name | Type | Required | Description / Value |
| :--- | :--- | :--- | :--- |
| `Content-Type` | String | **Yes** | Must be `application/json`. |
| `Authorization` | String | **Yes** | Scheme `DPoP <access_token>`. Issued during Increment 2 device enrollment. |
| `DPoP` | String | **Yes** | RFC 9449 proof JWT signed by extension private key bound to token `cnf.jkt`. |
| `User-Agent` | String | No | Client extension runtime information. |

### 2.2 Request Body JSON Schema
```json
{
  "type": "object",
  "required": ["batchId", "events"],
  "properties": {
    "batchId": {
      "type": "string",
      "format": "uuid"
    },
    "events": {
      "type": "array",
      "minItems": 1,
      "maxItems": 100,
      "items": {
        "$ref": "#/definitions/AigTelemetryEvent"
      }
    }
  },
  "additionalProperties": false
}
```

*Note:* `batchId` is an ephemeral batch correlation identifier. It is **NEVER** used as an idempotency key. Idempotency is evaluated strictly per-event on `(tenantId, deviceId, eventId)`.

---

## 3. PER-EVENT ACKNOWLEDGEMENT CONTRACT

To ensure that a single malformed event cannot fail an entire batch, the ingestion pipeline evaluates each event within a bounded transaction savepoint, returning individual dispositions:

### 3.1 Disposition Enumeration

| Disposition Code | Meaning | Server Action | Client Extension Outbox Action |
| :--- | :--- | :--- | :--- |
| **`ACCEPTED`** | Event schema valid, deduplicated, and durably committed to database. | Inserted into `aig_telemetry_events`. | **REMOVE FROM QUEUE.** Permanent success. |
| **`DUPLICATE`** | Event was previously committed with identical payload digest. | Zero database mutation; recorded as duplicate count. | **REMOVE FROM QUEUE.** Already committed. |
| **`REJECTED`** | Event violated schema, contained invalid values, or conflicted with stored digest. | Zero persistence. Rejection reason code returned. Anomaly audited. | **REMOVE FROM QUEUE.** Do not retry. Summarize in local diagnostic log. |
| **`RETRYABLE_FAILURE`** | Transient database lock or temporary resource exhaustion occurred. | Transaction rolled back for this event. | **RETAIN IN QUEUE.** Retry with exponential backoff & jitter. |

### 3.2 Response Body JSON Schema
```json
{
  "type": "object",
  "required": [
    "success",
    "batchId",
    "receivedCount",
    "acceptedCount",
    "duplicateCount",
    "rejectedCount",
    "results",
    "serverTime"
  ],
  "properties": {
    "success": { "type": "boolean" },
    "batchId": { "type": "string", "format": "uuid" },
    "receivedCount": { "type": "integer" },
    "acceptedCount": { "type": "integer" },
    "duplicateCount": { "type": "integer" },
    "rejectedCount": { "type": "integer" },
    "results": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["eventId", "disposition"],
        "properties": {
          "eventId": { "type": "string", "format": "uuid" },
          "disposition": { "type": "string", "enum": ["ACCEPTED", "DUPLICATE", "REJECTED", "RETRYABLE_FAILURE"] },
          "reasonCode": { "type": "string" },
          "retryable": { "type": "boolean" }
        }
      }
    },
    "serverTime": { "type": "string", "format": "date-time" },
    "syncHint": {
      "type": "object",
      "properties": {
        "currentPolicySequence": { "type": "integer" },
        "trustManifestEpoch": { "type": "integer" }
      }
    }
  }
}
```

---

## 4. HTTP STATUS CODES & ERROR RESPONSES

| HTTP Status | Condition / Scenario | Response Code | Description |
| :--- | :--- | :--- | :--- |
| **200 OK** | Batch processed. All events evaluated with per-event dispositions. | `BATCH_PROCESSED` | Standard success response. Inspect `results` array. |
| **400 Bad Request** | Request body not valid JSON, missing `events`, or client-asserted `tenantId`. | `INVALID_BATCH_REQUEST` | Structural request error. |
| **401 Unauthorized** | Missing or expired device token, replayed DPoP proof, or revoked device. | `UNAUTHORIZED` | Client must renew token or halt. |
| **403 Forbidden** | Device is `SUSPENDED` or token tenant does not match gateway route. | `FORBIDDEN` | Access denied. |
| **413 Payload Too Large** | Batch size $> 100$ events or payload body $> 512$ KB. | `BATCH_SIZE_EXCEEDED` | Client must split batch into smaller chunks. |
| **423 Locked** | Capability `LIVE_TELEMETRY_INGESTION` is locked by Activation Lock. | `CAPABILITY_LOCKED` | Choke point halted request before processing. |
| **429 Too Many Requests** | Device exceeded rate limit (e.g. $> 10$ batches/minute). | `RATE_LIMIT_EXCEEDED` | Carries `Retry-After` header. |
| **503 Service Unavailable** | Database tables for telemetry are missing from database. | `SERVICE_UNAVAILABLE_SCHEMA_ABSENT` | Fails closed without runtime crash. |
