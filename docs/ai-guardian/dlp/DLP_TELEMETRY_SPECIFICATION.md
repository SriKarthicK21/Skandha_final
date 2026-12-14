# SKANDA ENTERPRISE AI GUARDIAN – DLP TELEMETRY SPECIFICATION
## Enumerated Event Schema, Destination Hashing, Size Bins, and Egress Guard Integration

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-9, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Architectural Principles of DLP Telemetry

The telemetry ingestion pipeline is designed to provide enterprise visibility into compliance and data leakage trends without compromising employee privacy or collecting sensitive content:
1. **Zero Class A Egress:** Prompts, raw text, matched values, file contents, raw file names, and exact character offsets are classified as **Class A Data** and are **strictly forbidden** from entering telemetry payloads.
2. **Strict Enumeration Standards:** Categorical fields (categories, tiers, confidence, outcomes) use closed enumerations defined in the schema. Freeform strings or arbitrary diagnostic logs are prohibited.
3. **Entropy-Safe Size Bins:** Raw finding counts and raw character lengths leak information about sensitive payloads. The schema translates counts into coarse, discrete size bins (`1`, `2-5`, `6-10`, `>10`).
4. **No Low-Entropy Hashing:** Hashing a credit card or social security number is mathematically trivial to invert via offline dictionary attacks. Therefore, **no hash, token, or truncated snippet of detected content is ever generated or transmitted**.

---

## 2. Telemetry Schema v2 Event Definition

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://skanda.io/schemas/telemetry-event-v2.json",
  "title": "SkandaAiGuardianTelemetryEventV2",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "event_id",
    "tenant_id",
    "device_id",
    "timestamp",
    "event_type",
    "adapter_id",
    "surface",
    "policy_id",
    "policy_sequence_number",
    "classification",
    "confidence_band",
    "enforcement_outcome"
  ],
  "properties": {
    "event_id": { "type": "string", "format": "uuid" },
    "tenant_id": { "type": "string", "format": "uuid" },
    "device_id": { "type": "string", "pattern": "^dev_[a-f0-9]{32}$" },
    "timestamp": { "type": "string", "format": "date-time" },
    "event_type": {
      "type": "string",
      "enum": [
        "AI_INTERACTION_BLOCKED",
        "AI_INTERACTION_REDACTED",
        "AI_INTERACTION_WARNED",
        "AI_INTERACTION_ALLOWED",
        "AI_INTERACTION_OVERRIDDEN",
        "AI_ATTACHMENT_BLOCKED",
        "AI_ATTACHMENT_UNINSPECTABLE"
      ]
    },
    "adapter_id": {
      "type": "string",
      "enum": ["chatgpt", "claude", "gemini", "copilot", "generic"]
    },
    "surface": {
      "type": "string",
      "enum": ["prompt", "paste", "attachment"]
    },
    "destination_domain_hash": {
      "type": "string",
      "pattern": "^[a-f0-9]{64}$"
    },
    "policy_id": { "type": "string", "format": "uuid" },
    "policy_sequence_number": { "type": "integer", "minimum": 1 },
    "classification": {
      "type": "string",
      "enum": ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]
    },
    "confidence_band": {
      "type": "string",
      "enum": ["LOW", "MEDIUM", "HIGH", "CRITICAL"]
    },
    "enforcement_outcome": {
      "type": "string",
      "enum": [
        "ENFORCED_BLOCK",
        "ENFORCED_REDACT",
        "OVERRIDDEN_BY_USER",
        "ALLOWED_BY_POLICY",
        "NOT_ENFORCEABLE_ON_PATH",
        "EVALUATION_FAILED_CLOSED"
      ]
    },
    "matched_categories": {
      "type": "array",
      "items": {
        "type": "string",
        "enum": ["financial", "credentials", "pii", "ip_code", "confidentiality", "tenant_custom"]
      }
    },
    "finding_count_band": {
      "type": "string",
      "enum": ["ZERO", "SINGLE", "FEW_2_TO_5", "MODERATE_6_TO_10", "MANY_OVER_10"]
    },
    "payload_size_band": {
      "type": "string",
      "enum": ["UNDER_1KB", "1KB_TO_4KB", "4KB_TO_16KB", "16KB_TO_64KB", "OVER_64KB"]
    },
    "attachment_type_category": {
      "type": "string",
      "enum": ["DOCUMENT_PDF", "DOCUMENT_OFFICE", "SPREADSHEET", "CODE_DATA", "ARCHIVE", "UNRECOGNIZED"]
    },
    "override_reason_code": {
      "type": "string",
      "enum": ["CLIENT_ENGAGEMENT", "TEST_DATA", "APPROVED_EXCEPTION", "UNSPECIFIED"]
    }
  }
}
```

---

## 3. Destination Domain Hashing Standard

Full target URLs often embed sensitive identifiers, session tokens, or document names within the query string or URL path (e.g., `https://chatgpt.com/c/project-apollo-merger-2026`).

### 3.1 Domain-Only Extraction & Hashing
To prevent URL-based data leakage:
1. The extension parses the `window.location.origin` (discarding all path, query, and fragment strings).
2. Converts the hostname to canonical lowercase.
3. Computes the SHA-256 digest:
$$\text{destination\_domain\_hash} = \text{SHA-256}\big(\text{hostname}\big)$$
For example, for `chatgpt.com`:
$$\text{SHA-256}("chatgpt.com") = \text{e10adc...}$$
The backend telemetry ingestion service validates that the field matches a 64-character hexadecimal pattern.

---

## 4. Size Bins & Entropy Suppression

Transmitting the exact character count (e.g., 5,423 bytes) or exact detection count (e.g., 7 credit cards) provides an adversary or unauthorized viewer with a side-channel fingerprint of the underlying content.

The extension maps raw figures to discrete enumerated bands:

| Raw Finding Count | Enumerated Finding Band |
|:---|:---|
| $0$ | `ZERO` |
| $1$ | `SINGLE` |
| $2 \dots 5$ | `FEW_2_TO_5` |
| $6 \dots 10$ | `MODERATE_6_TO_10` |
| $> 10$ | `MANY_OVER_10` |

| Raw Payload Size (Bytes) | Enumerated Size Band |
|:---|:---|
| $< 1,024$ | `UNDER_1KB` |
| $1,024 \dots 4,095$ | `1KB_TO_4KB` |
| $4,096 \dots 16,383$ | `4KB_TO_16KB` |
| $16,384 \dots 65,535$ | `16KB_TO_64KB` |
| $\ge 65,536$ | `OVER_64KB` |
