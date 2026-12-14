# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# TELEMETRY EVENT SPECIFICATION & SCHEMA DICTIONARY

**Document ID:** `SKANDA-AIG-EXT-INC3-TEL-SPEC-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `TECHNICAL DATA SPECIFICATION & EVENT DICTIONARY`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Telemetry Architecture Working Group  
**Date:** 2026-11-20  

---

## 1. PURPOSE & EVENT PRINCIPLES

This specification defines the schema, data types, constraints, and operational justifications for all telemetry event types processed by the Skanda Enterprise AI Guardian ingestion pipeline.

In accordance with Directive `SKANDA-AIG-EXT-INC3-001` Section 1 and Section 2 (WS-2):
1. **Untrusted Sensor Paradigm:** All telemetry events are categorized as **client-reported observations**. They represent what the software-held extension reported, not definitive proof of employee conduct.
2. **Zero Free-Text Fields:** No field in the schema may accept unconstrained free-form strings. Every string field is restricted to an enumerated set, a fixed identifier pattern, a UUID, or a length-bounded token.
3. **No Prompts on Wire:** The extension performs 100% of DLP content inspection locally. Raw prompts, document text, and LLM completions never cross the network boundary.
4. **Outcome Qualification:** A decision (`BLOCK`) is structurally coupled with its verified enforcement outcome (`APPLIED`, `INTERACTION_CANCELLED`, `NOT_ENFORCEABLE_ON_PATH`). `BLOCK` alone never implies a prevented submission.

---

## 2. EVENT CATALOGUE & OPERATIONAL JUSTIFICATIONS

| Event Type Name | Data Class | Default State | Governing Capability | Purpose & Retention Justification |
| :--- | :--- | :--- | :--- | :--- |
| **`AI_PLATFORM_DETECTED`** | Class C | **DISABLED** | `LIVE_TELEMETRY_INGESTION` | Discovered visit to a GenAI platform. Disabled by default to protect employee browsing privacy; enabled only by explicit policy. Retention: 30 days. |
| **`AI_SESSION_STARTED`** | Class C | **DISABLED** | `LIVE_TELEMETRY_INGESTION` | Marks start of user interaction session with an AI platform. Disabled by default. Retention: 30 days. |
| **`AI_SESSION_ENDED`** | Class C | **DISABLED** | `LIVE_TELEMETRY_INGESTION` | Marks end of interaction session. Disabled by default. Retention: 30 days. |
| **`PROMPT_SUBMISSION_ATTEMPTED`**| Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | User clicked submit or pressed enter on a prompt input. Informs submission volume without content. Retention: 90 days. |
| **`PROMPT_ALLOWED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Prompt evaluated by local DLP rules and passed without warnings or blocks. Retention: 90 days. |
| **`PROMPT_WARNED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Prompt triggered a warning modal based on sensitive content match. User saw advisory banner. Retention: 180 days. |
| **`PROMPT_BLOCKED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Critical policy rule triggered a block decision. Qualified by verified outcome. Retention: 365 days. |
| **`PROMPT_REDACTED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Sensitive pattern (e.g. email or credit card) transformed locally prior to submission. Retention: 180 days. |
| **`POLICY_VIOLATION_DETECTED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Specific policy rule was matched. Carries rule ID and threshold details. Retention: 365 days. |
| **`SENSITIVE_DATA_DETECTED`** | Class B | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Specific detector pattern category matched (e.g. `API_KEY`, `PII`, `PCI`). Retention: 365 days. |
| **`EXTENSION_HEALTH_CHANGED`** | Class C | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Extension status transition (e.g. adapter degraded due to DOM change). Retention: 30 days. |
| **`POLICY_UPDATED`** | Class C | **ENABLED** | `POLICY_DISTRIBUTION_AND_SYNC`| Client successfully verified and activated a new policy package sequence. Retention: 90 days. |
| **`POLICY_EXPIRED`** | Class C | **ENABLED** | `POLICY_DISTRIBUTION_AND_SYNC`| Cached policy passed its maximum offline age; restricted baseline engaged. Retention: 90 days. |
| **`POLICY_SIGNATURE_REJECTED`** | Class C | **ENABLED** | `POLICY_DISTRIBUTION_AND_SYNC`| Delivered policy package failed cryptographic JWS verification. Security diagnostic. Retention: 365 days. |
| **`ENFORCEMENT_UNAVAILABLE`** | Class C | **ENABLED** | `LIVE_TELEMETRY_INGESTION` | Extension encountered an unsupported DOM or broken injection path. Degradation report. Retention: 90 days. |

*Reconciliation Note:* `DEVICE_HEARTBEAT` is deliberately excluded from this event catalogue. The existing Increment 2 endpoint `POST /api/v1/ai-guardian/device/heartbeat` remains the authoritative heartbeat mechanism with write coalescing and is not duplicated.

---

## 3. EVENT DATA SCHEMA & BOUNDED FIELD DICTIONARY

Every event payload submitted in a batch must conform to the following JSON schema:

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "AigTelemetryEvent",
  "type": "object",
  "required": [
    "eventId",
    "schemaVersion",
    "eventType",
    "clientTime",
    "platformId",
    "decision",
    "verifiedOutcome",
    "dataClass",
    "priority"
  ],
  "additionalProperties": false
}
```

### 3.1 Field-by-Field Specification

| Field Name | Type / Format | Nullable | Length / Bounds | Allowed Values / Pattern | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `eventId` | String (UUID v4) | No | 36 chars | `^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$` | Unique identifier generated once at event origin. Stable across retries. |
| `schemaVersion`| String | No | 5–10 chars | `^[0-9]+\.[0-9]+\.[0-9]+$` | Telemetry wire schema version. Must be `"1.0.0"`. |
| `eventType` | String (Enum) | No | 10–40 chars | Catalogue of 15 event types in Section 2 | Categorical event classification. |
| `clientTime` | String (ISO 8601) | No | 20–30 chars | `^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$` | Client-reported UTC timestamp. Untrusted observation. |
| `platformId` | String (Enum) | No | 3–32 chars | `openai`, `anthropic`, `google_gemini`, `microsoft_copilot`, `perplexity`, `deepseek`, `generic_ai` | Target GenAI platform identifier from platform registry. |
| `policyPackageId`| String (UUID) | Yes | 36 chars | UUID v4 or null | Active policy package identifier applied during evaluation. |
| `policySequence` | Integer | Yes | $0 \le N \le 2^{31}-1$ | Monotonic sequence number | Policy version sequence number applied. |
| `detectorVersion`| String | Yes | 5–16 chars | SemVer pattern | Version of local DLP detection engine. |
| `ruleId` | String | Yes | 3–64 chars | `^[a-zA-Z0-9_\-\.]{3,64}$` | Specific matched policy rule identifier. |
| `detectorId` | String | Yes | 3–64 chars | `^[a-zA-Z0-9_\-\.]{3,64}$` | Specific detector algorithm identifier (e.g. `det_api_key_aws`). |
| `category` | String (Enum) | Yes | 3–32 chars | `API_KEY`, `PRIVATE_KEY`, `PASSWORD`, `PII`, `PCI`, `CONFIDENTIAL_DOC`, `SOURCE_CODE` | Sensitive data category detected. |
| `decision` | String (Enum) | No | 4–16 chars | `ALLOW`, `WARN`, `BLOCK`, `REDACT`, `UNAVAILABLE` | Local policy evaluation decision. |
| `verifiedOutcome`| String (Enum) | No | 7–32 chars | `APPLIED`, `INTERACTION_CANCELLED`, `NOT_ENFORCEABLE_ON_PATH`, `NO_ACTION_REQUIRED` | Verified enforcement outcome on the web page. |
| `scoreBand` | String (Enum) | Yes | 3–16 chars | `LOW`, `MEDIUM`, `HIGH`, `CRITICAL` | Calculated risk score band. |
| `matchCount` | Integer | Yes | $1 \le N \le 1000$ | Positive bounded integer | Count of detected pattern occurrences in prompt. |
| `dataClass` | String (Enum) | No | 7 chars | `CLASS_B`, `CLASS_C` | Wire data class. Class A and D are rejected. |
| `correlationId` | String (UUID) | Yes | 36 chars | UUID v4 | Correlation identifier tying multiple events to a single prompt submission. |
| `priority` | String (Enum) | No | 3–6 chars | `HIGH`, `MEDIUM`, `LOW` | Outbox buffer priority (`HIGH`: security blocks; `LOW`: diagnostics). |
| `canonicalDigest`| String (Hex) | Yes | 64 chars | `^[0-9a-f]{64}$` | SHA-256 digest of canonical fields for conflict detection. |

---

## 4. SERVER-DERIVED CONTEXT (STRICT EXCLUSION FROM BODY)

The following context fields are **AUTHORITATIVE** and derived exclusively on the server from the authenticated device token (`deviceAuthMiddleware`):
1. `tenantId`: Extracted from token `tenant_id` claim.
2. `deviceId`: Extracted from token `sub` claim.
3. `serverReceiptTime`: Computed by backend at receipt time (`new Date().toISOString()`).
4. `provenance`: Assigned server-side (`PRODUCTION_TELEMETRY` if capability is unlocked in production; `FIXTURE_TELEMETRY` otherwise).

**Strict Rejection Rule:** Any client submission containing `tenantId`, `tenant_id`, `userId`, `user_id`, `organizationId`, or `deviceId` in the JSON request body or URL query parameters is rejected immediately with HTTP 400 `CLIENT_ASSERTED_IDENTITY_REJECTED`.
