# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: WIRE EVENT CONTRACT & TAXONOMY SPECIFICATION

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Section 5, 16.2)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Governing Baseline:** `docs/ai-guardian/dlp/DLP_TELEMETRY_SPECIFICATION.md` (SHA-256: `7884bfb0eae6d024fc5b06559adb1efb1dd98a12383583d0094850aa40591dd0`)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:00:00.000Z`
- **Assessor Working Personas:** Principal Enterprise Security Architect, Telemetry Platform Architect, Data Privacy Engineer *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Thin-Document Rule Status:** `APPLIED` (Governed by `DLP_TELEMETRY_SPECIFICATION.md`; records deltas, taxonomy resolution, and formal wire contracts without restating baseline telemetry mechanics)

---

## 1. Taxonomy Resolution Matrix

The eleven telemetry categories defined in programme requirements have been analyzed and resolved into concrete wire and derived types. Each category is assigned an exact architectural treatment to eliminate double-counting and contradictory states.

| Item # | Telemetry Category | Wire / Derived Classification | Wire Event Type / Representation | Architectural Treatment & Invariant Rules | Scope / Governance Status |
|:---|:---|:---|:---|:---|:---|
| **1** | **AI interaction observed** | Wire Event (Conditional) | `INTERACTION_INSPECTED` | Represents raw inspection denominator for telemetry KPIs. Does not carry prompt or response text. | **DEFERRED_PENDING_SCOPE_AMENDMENT** *(Gated by Human Decision `RTM-D-03` / `SG-D-03`)* |
| **2** | **DLP detection** | Facet / Child Collection | Embedded array `detections` on `ENFORCEMENT_DECISION` | Unit: Detector match count per detector class. Carries detector class enum and integer count. **Zero Class A data** (no matched strings, offsets, or raw excerpts). Avoids event inflation. | **RESOLVED_IN_SCHEMA_V2** |
| **3** | **Policy evaluation** | Facet Fields | `policy_id`, `rule_id`, `policy_version`, `evaluation_status` | Embedded on `ENFORCEMENT_DECISION`. A failed evaluation yields a decision of `UNAVAILABLE`, not a separate business event. | **RESOLVED_IN_SCHEMA_V2** |
| **4** | **Enforcement decision** | Wire Event (Primary) | `ENFORCEMENT_DECISION` | Canonical decision event. Carries `decision`, `verified_outcome`, and `inspection_completeness`. | **RESOLVED_IN_SCHEMA_V2** |
| **5** | **Submission blocked** | Derived Class | Server-derived from `ENFORCEMENT_DECISION` | Derived when `decision == 'BLOCK'` AND `verified_outcome == 'INTERACTION_CANCELLED'`. **Never labelled an exposure.** | **RESOLVED_DERIVED_CLASS** |
| **6** | **Content redacted** | Derived Class | Server-derived from `ENFORCEMENT_DECISION` | Derived when `decision == 'REDACT'` AND `verified_outcome == 'APPLIED'`. Content modification was enforced prior to network egress. | **RESOLVED_DERIVED_CLASS** |
| **7** | **Warning presented** | Derived Class | Server-derived from `ENFORCEMENT_DECISION` | Derived when `decision == 'WARN'`. User dialogue presented at browser boundary. | **RESOLVED_DERIVED_CLASS** |
| **8** | **Potential exposure** | Server-Derived Only | Server-computed GRC record | **STRICTLY REJECTED ON WIRE.** If a device submits `POTENTIAL_EXPOSURE`, the ingestion gateway rejects the event immediately (`UNAUTHORIZED_EVENT_TYPE`). | **REJECTED_ON_WIRE (SERVER_DERIVED)** |
| **9** | **Extension operational event** | Wire Event | `OPERATIONAL_EVENT` | Captures extension lifecycle (install, startup, config update, degradation). Reuses Increment 3 operational codes. | **RESOLVED_IN_SCHEMA_V2** |
| **10** | **Device health event** | Wire Event | `DEVICE_HEALTH` | Reports device operational health, local queue drops, and synchronization latency. | **RESOLVED_IN_SCHEMA_V2** |
| **11** | **Policy synchronization event** | Wire Event | `POLICY_SYNC_EVENT` | Reports policy signature verification, sync timestamp, and version status. Reuses Increment 3 signed contract. | **RESOLVED_IN_SCHEMA_V2** |

---

## 2. Common Envelope & Field Specifications

Every Schema v2 telemetry event conforms to the strict envelope specification detailed below. Wire-asserted tenant and identity fields are strictly prohibited.

```
+-----------------------------------------------------------------------------------------+
|                               TELEMETRY SCHEMA V2 ENVELOPE                              |
+-----------------------------------------------------------------------------------------+
| event_id                  : string (UUIDv4 / ULID) [Device-Set, Wire Required]          |
| schema_version            : string ("2.0")         [Device-Set, Wire Required]          |
| event_type                : enum (Closed Set)      [Device-Set, Wire Required]          |
| event_timestamp           : string (ISO 8601 UTC)  [Device-Set, Wire Required]          |
| interaction_id            : string (UUIDv4 / ULID) [Device-Set, Wire Required]          |
| platform_id               : enum (Closed Set)      [Device-Set, Wire Required]          |
| tenant_id                 : string (UUIDv4)        [SERVER-SET ONLY, REJECTED ON WIRE]  |
| device_id                 : string (UUIDv4)        [SERVER-SET ONLY, REJECTED ON WIRE]  |
| ingested_at               : string (ISO 8601 UTC)  [SERVER-SET ONLY, REJECTED ON WIRE]  |
| payload_digest            : string (SHA-256 Hex)   [SERVER-SET ONLY, REJECTED ON WIRE]  |
| privacy_classification    : enum ("METADATA_ONLY") [SERVER-SET ONLY, REJECTED ON WIRE]  |
| severity                  : enum (Closed Set)      [SERVER-SET ONLY, REJECTED ON WIRE]  |
+-----------------------------------------------------------------------------------------+
```

### 2.1 Detailed Field Specifications

| Field Identifier | Origin & Setter | Wire Presence | Type & Bounds | Description & Boundary Invariants |
|:---|:---|:---|:---|:---|
| `event_id` | Client (Device) | **REQUIRED** | String (`UUIDv4` or `ULID`) | Cryptographically random unique identifier generated per event. Length: 26–36 chars. Regex: `/^[0-9a-fA-F-]{36}$|^[0-9A-HJKMNP-TV-Z]{26}$/`. |
| `schema_version` | Client (Device) | **REQUIRED** | String (`"2.0"`) | Identifies the wire schema version. Must match exact string `"2.0"`. |
| `event_type` | Client (Device) | **REQUIRED** | Closed Enum | Allowed wire values: `ENFORCEMENT_DECISION`, `OPERATIONAL_EVENT`, `DEVICE_HEALTH`, `POLICY_SYNC_EVENT`, and conditionally `INTERACTION_INSPECTED`. Server-derived types (`POTENTIAL_EXPOSURE`) are strictly rejected. |
| `event_timestamp` | Client (Device) | **REQUIRED** | String (ISO 8601 UTC) | Device timestamp at event generation. Untrusted clock; checked for timestamp skew ($\le 300$ seconds skew; max age $\le 86400$ seconds). |
| `interaction_id` | Client (Device) | **REQUIRED** | String (`UUIDv4` or `ULID`)| Random identifier grouping all events relating to a single prompt/interaction. Distinct from RTM alert correlation. |
| `platform_id` | Client (Device) | **REQUIRED** | Closed Enum | Enumerated AI platform target: `openai_chatgpt`, `anthropic_claude`, `google_gemini`, `microsoft_copilot`, `perplexity_ai`, `deepseek`, `mistral`, `aws_bedrock`, `custom_enterprise_gateway`. **Never a domain name or URL (DEC-INC4-14).** |
| `tenant_id` | Server Gateway | **FORBIDDEN ON WIRE** | String (`UUIDv4`) | Resolved exclusively by server from authenticated device token. Any wire-supplied `tenant_id` causes immediate event rejection (`ILLEGAL_FIELD_PRESENT`). |
| `device_id` | Server Gateway | **FORBIDDEN ON WIRE** | String (`UUIDv4`) | Bound exclusively by server from authenticated device session. Wire-supplied `device_id` is rejected. |
| `ingested_at` | Server Gateway | **FORBIDDEN ON WIRE** | String (ISO 8601 UTC) | Monotonic server timestamp when transaction was committed. Authoritative for all sliding-window telemetry queries. |
| `payload_digest` | Server Gateway | **FORBIDDEN ON WIRE** | String (SHA-256 Hex, 64) | SHA-256 hash of canonicalized JSON payload, used for conflict detection on retried `event_id`. |
| `privacy_classification` | Server Gateway | **FORBIDDEN ON WIRE** | Closed Enum | Invariant server constant `TELEMETRY_METADATA_ONLY`. |
| `severity` | Server Gateway | **FORBIDDEN ON WIRE** | Closed Enum | Server-derived pure function of `classification_level` and `decision` (`SG-D-07` / `RTM-D-09`). Values: `INFORMATIONAL`, `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`. |

---

## 3. Specialized Event Payloads

### 3.1 `ENFORCEMENT_DECISION` Payload
```typescript
export interface EnforcementDecisionPayload {
  policy_id: string;                    // Regex: /^[a-zA-Z0-9_-]{1,64}$/
  rule_id: string;                      // Regex: /^[a-zA-Z0-9_-]{1,64}$/
  policy_version: number;               // Integer >= 1
  decision: DecisionType;               // 'ALLOW' | 'WARN' | 'BLOCK' | 'REDACT' | 'UNAVAILABLE'
  verified_outcome: VerifiedOutcomeType;// 'INTERACTION_CANCELLED' | 'APPLIED' | 'NOT_ENFORCEABLE_ON_PATH' | 'NO_ACTION_REQUIRED'
  inspection_completeness: InspectionCompleteness; // 'FULL' | 'PARTIAL_TIMEOUT' | 'PARTIAL_CONTENT_TRUNCATED' | 'UNINSPECTED_ATTACHMENT_ERROR'
  classification_level: ClassificationLevel;       // 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED'
  regulatory_tags: RegulatoryTag[];     // Closed enum array: 'GDPR_PII' | 'HIPAA_PHI' | 'PCI_DSS' | 'SOX_FINANCIAL' | 'TRADE_SECRET'
  detections: DlpDetectionSummaryItem[];// Embedded detection summary array (max 20 items)
  
  // Conditional fields (Deferred pending human governance decisions):
  user_override?: boolean;              // Gated by DEC-INC4-08 (WARN override)
  confidence_score?: number;            // Gated by DEC-INC4-09 (Integer 0-100)
  attachment_inspected?: boolean;       // Gated by DEC-INC4-04 / DEC-INC4-05
}

export interface DlpDetectionSummaryItem {
  detector_class: DetectorClass;        // Closed enum: 'CREDIT_CARD' | 'SSN' | 'API_KEY' | 'SOURCE_CODE' | 'HEALTH_RECORD' | 'PASSPORT'
  match_count: number;                  // Integer >= 1, max 1000
}
```

### 3.2 Closed Enumeration Constraints

```typescript
export type DecisionType = 
  | 'ALLOW' 
  | 'WARN' 
  | 'BLOCK' 
  | 'REDACT' 
  | 'UNAVAILABLE';

export type VerifiedOutcomeType = 
  | 'INTERACTION_CANCELLED' 
  | 'APPLIED' 
  | 'NOT_ENFORCEABLE_ON_PATH' 
  | 'NO_ACTION_REQUIRED';

export type InspectionCompleteness = 
  | 'FULL' 
  | 'PARTIAL_TIMEOUT' 
  | 'PARTIAL_CONTENT_TRUNCATED' 
  | 'UNINSPECTED_ATTACHMENT_ERROR';

export type ClassificationLevel = 
  | 'PUBLIC' 
  | 'INTERNAL' 
  | 'CONFIDENTIAL' 
  | 'RESTRICTED';

export type RegulatoryTag = 
  | 'GDPR_PII' 
  | 'HIPAA_PHI' 
  | 'PCI_DSS' 
  | 'SOX_FINANCIAL' 
  | 'TRADE_SECRET';

export type DetectorClass = 
  | 'CREDIT_CARD' 
  | 'SSN' 
  | 'API_KEY' 
  | 'SOURCE_CODE' 
  | 'HEALTH_RECORD' 
  | 'PASSPORT'
  | 'TAX_ID'
  | 'IBAN_BANKING';

export type PlatformId = 
  | 'openai_chatgpt' 
  | 'anthropic_claude' 
  | 'google_gemini' 
  | 'microsoft_copilot' 
  | 'perplexity_ai' 
  | 'deepseek' 
  | 'mistral' 
  | 'aws_bedrock' 
  | 'custom_enterprise_gateway';
```

---

## 4. Contract Rules & Constraints

1. **Zero Free-Text String Rule:** Every string field in Schema v2 must conform to a closed enumeration or a constrained regex identifier (`/^[a-zA-Z0-9_-]{1,64}$/`). Free-form text fields (e.g. `comment`, `user_input`, `explanation`, `matched_string`) are strictly prohibited.
2. **Zero Class A Content:** Telemetry payloads must never carry prompt text, response text, document contents, file names, clipboard data, matched substrings, or character offsets.
3. **Deterministic Envelope Size Limits:**
   - Maximum Batch Size: `50 events` per HTTP request.
   - Maximum Batch Payload Size: `262,144 bytes (256 KB)`.
   - Maximum Single Event Size: `8,192 bytes (8 KB)`.
   - Maximum Detections Array Length: `20 items` per event.
4. **Validation Failure Codes:**
   - `INVALID_ENVELOPE`: Missing required envelope fields or malformed JSON.
   - `UNSUPPORTED_SCHEMA_VERSION`: `schema_version` is not `'2.0'`.
   - `UNAUTHORIZED_EVENT_TYPE`: Prohibited event type on wire (e.g. `POTENTIAL_EXPOSURE`).
   - `ILLEGAL_FIELD_PRESENT`: Prohibited wire fields detected (e.g. `tenant_id`, `device_id`, unknown properties).
   - `UNKNOWN_PLATFORM_ID`: `platform_id` is not in closed enumeration or violates DEC-INC4-14 (domain detected).
   - `TENANT_POLICY_MISMATCH`: `policy_id` or `rule_id` does not exist in the tenant's synchronized policy catalog.
   - `TIMESTAMP_SKEW_EXCEEDED`: `event_timestamp` deviates by $> 300$ seconds from server clock.
   - `EVENT_TOO_OLD`: `event_timestamp` exceeds maximum accepted age ($> 86,400$ seconds).
   - `PAYLOAD_SIZE_EXCEEDED`: Single event exceeds 8 KB or batch exceeds 256 KB.
   - `BATCH_SIZE_EXCEEDED`: Batch contains $> 50$ events.
   - `PAYLOAD_CONFLICT`: Retried `event_id` contains a differing payload digest.
