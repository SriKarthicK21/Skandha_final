# SKANDA AI GUARDIAN – REAL-TIME DLP MONITORING: DATA & API SPECIFICATION
## Telemetry Schema v2, Metric Definitions, REST Query Endpoints, and Additive Migration Proposals

- **Feature Reference:** `AIG-DLP-RTM-001` (Section 3.4, 4.3, 4.5)
- **Document Version:** `1.0.0-MODE-D`
- **Document Status:** `DESIGN FOR REVIEW, STATUS PROPOSED`
- **Assessor Personas:** Principal Backend Architect & Lead Database Administrator *(Working personas only; non-authorizing per Section 0.6)*
- **Execution Mode:** `MODE D (Design and Analysis Only)` `[GOVERNANCE_AUDIT]`
- **Repository Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Authoritative Database:** `data/skanda.sqlite` (5,566,464 bytes, SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` — **Intact & Untouched**) `[CODE_VERIFIED]`

---

## 1. Telemetry Schema v2 Event Specification

The telemetry event payload is governed by a strict positive schema allowlist. Unknown properties are rejected, free-text strings are prohibited, and all fields are strongly typed:

```typescript
export type PlatformId = 'chatgpt' | 'claude' | 'gemini' | 'copilot' | 'generic_fallback';
export type DecisionType = 'ALLOW' | 'WARN' | 'REDACT' | 'BLOCK';
export type VerifiedOutcomeType =
  | 'INTERACTION_CANCELLED'
  | 'PROCEED_WITHOUT_CHANGE'
  | 'REDACTION_APPLIED'
  | 'FALLBACK_ALLOWED';
export type SeverityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ClassificationLevel = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';
export type ConfidenceBand = 'LOW' | 'MEDIUM' | 'HIGH' | 'EXACT';
export type ContentLengthBand = '0_1KB' | '1_4KB' | '4_16KB' | '16_64KB' | '64KB_PLUS';
export type AttachmentCategory = 'DOCUMENT' | 'SPREADSHEET' | 'PRESENTATION' | 'IMAGE' | 'ARCHIVE' | 'NONE';
export type AttachmentSizeBand = '0_1MB' | '1_5MB' | '5_10MB' | 'EXCEEDS_CAP';
export type InspectionCompleteness =
  | 'COMPLETE'
  | 'TRUNCATED_AT_CAP'
  | 'UNINSPECTABLE_ENCRYPTED'
  | 'TIMEOUT'
  | 'PARSER_ERROR';

export interface TelemetrySchemaV2Event {
  event_id: string; // UUID v4
  event_type: 'DLP_EVENT' | 'HEARTBEAT_TELEMETRY' | 'OUTBOX_OVERFLOW_EVICTION';
  timestamp: string; // ISO 8601 UTC (Device clock)
  sequence_number: number; // Positive monotonic integer per device
  platform_id: PlatformId; // Closed platform identifier
  rule_id: string; // Active policy rule ID
  policy_version: string; // Cryptographically signed policy version
  decision: DecisionType; // Enforcement decision
  verified_outcome: VerifiedOutcomeType; // Final outcome verified in DOM
  severity: SeverityType; // Deterministic severity mapping
  pattern_category: string; // Detector category from catalog
  classification_level: ClassificationLevel; // Sensitivity level
  confidence_band: ConfidenceBand; // Discrete confidence band
  match_count: number; // Integer count of matches
  content_length_band: ContentLengthBand; // Coarse text length band
  attachment_category: AttachmentCategory; // File category
  attachment_size_band: AttachmentSizeBand; // Coarse file size band
  inspection_completeness: InspectionCompleteness; // Completeness flag
  sanitized_outcome_code: string; // Enumerated reason code (e.g., 'BLOCKED_CREDENTIAL_MATCH')
}
```

### Deterministic Severity Mapping (Decision `RTM-D-09` Proposal)
Severity is calculated through a deterministic decision table:
- **`CRITICAL`:** `RESTRICTED` sensitivity (e.g., private keys, database credentials) with confidence $\ge \text{HIGH}$.
- **`HIGH`:** `CONFIDENTIAL` sensitivity (e.g., customer PII, financial cards, national IDs) OR any `BLOCK` decision.
- **`MEDIUM`:** `INTERNAL` sensitivity (e.g., internal source code, project names) with `WARN` decision.
- **`LOW`:** `INTERNAL` sensitivity with `ALLOW` decision OR clean non-detection interaction counters.

---

## 2. Metric Definition Register

Every KPI rendered on the Live DLP Monitoring dashboard is derived deterministically from persisted events or device heartbeats. Hardcoded values and mock events are strictly prohibited:

| Metric Name / KPI | Exact Mathematical Definition | Unit | Data Source Table | Time Window Filter | Caveats & Reporting Standard |
|:---|:---|:---|:---|:---|:---|
| **Total Inspected Interactions** | Sum of discrete DLP events + aggregate device clean-interaction counters | Interactions | `aig_telemetry_events` + `aig_aggregate_counters` | Selected filter (1h, 24h, 7d, 30d) | Labelled: *"Device-reported and approximate"*. |
| **Detections** | Sum of all `match_count` across events with sensitive pattern matches | Matches | `aig_telemetry_events` | Selected filter | Multiple detections may occur within a single prompt. |
| **Blocked Attempts** | Count of events where `decision = 'BLOCK'` AND `verified_outcome = 'INTERACTION_CANCELLED'` | Events | `aig_telemetry_events` | Selected filter | Represents cancelled attempts, **not data exposures**. |
| **Warned Interactions** | Count of events where `decision = 'WARN'` | Events | `aig_telemetry_events` | Selected filter | User was prompted with warning before submission. |
| **Redacted Submissions** | Count of events where `decision = 'REDACT'` AND `verified_outcome = 'REDACTION_APPLIED'` | Events | `aig_telemetry_events` | Selected filter | Sensitive data was masked before reaching the platform. |
| **Potential Exposures** | Count of events where (`decision = 'ALLOW'` AND sensitivity $\ge \text{CONFIDENTIAL}$) OR (`decision = 'WARN'` AND `verified_outcome = 'PROCEED_WITHOUT_CHANGE'`) | Events | `aig_telemetry_events` | Selected filter | Sensitive content allowed to reach third-party AI. |
| **Inspection Failures** | Count of events where `inspection_completeness != 'COMPLETE'` | Events | `aig_telemetry_events` | Selected filter | Includes timeouts, parser crashes, encrypted files. |
| **Reporting Devices** | Count of unique active devices with `last_heartbeat` within the configured heartbeat threshold (default 15 mins) | Devices | `aig_device_registry` | Real-time snapshot | Never labelled "Protected Devices". Explicitly shows last report time. |

---

## 3. REST Query Endpoints (Canonical `/api/v1/ai-guardian/`)

All query endpoints reside strictly under `/api/v1/ai-guardian/monitoring/` and enforce trusted JWT authentication, tenant isolation, and RBAC:

### 3.1 `GET /api/v1/ai-guardian/monitoring/kpis`
- **Purpose:** Retrieve aggregated KPI metrics for the specified time window.
- **Required Permission:** `aig:monitoring:aggregate:read`
- **Query Parameters:** `from` (ISO 8601), `to` (ISO 8601, max 30 days span), `platform_id` (optional).
- **Response Contract (HTTP 200):**
```json
{
  "success": true,
  "tenant_id": "tenant-skanda-prod",
  "window": { "from": "2026-11-22T00:00:00.000Z", "to": "2026-11-23T00:00:00.000Z" },
  "kpis": {
    "total_inspected_interactions": 4210,
    "total_detections": 184,
    "blocked_attempts": 42,
    "warned_interactions": 89,
    "redacted_submissions": 31,
    "potential_exposures": 14,
    "inspection_failures": 8,
    "reporting_devices": 156
  },
  "data_completeness": {
    "devices_reporting": 156,
    "devices_offline": 12,
    "oldest_pending_outbox_ms": 1200
  }
}
```

### 3.2 `GET /api/v1/ai-guardian/monitoring/events`
- **Purpose:** Retrieve a keyset-paginated stream of DLP telemetry events.
- **Required Permission:** `aig:monitoring:events:read`
- **Query Parameters:**
  - `limit`: Integer (1 to 100, default 50).
  - `cursor`: Keyset pagination cursor (`ingested_at` + `event_id`).
  - `platform_id`, `severity`, `decision`, `category`, `device_id`: Filter strings.
  - `from`, `to`: ISO 8601 timestamp bounds.
- **Response Contract (HTTP 200):**
```json
{
  "success": true,
  "events": [
    {
      "event_id": "7b689a9f-3a21-4f10-9011-82e4a1a0f5d2",
      "timestamp": "2026-11-23T04:30:12.110Z",
      "ingested_at": "2026-11-23T04:30:13.450Z",
      "clock_skew_flag": false,
      "employee_ref": "EMP-HASH-9B21",
      "device_id": "dev-01JC9...",
      "platform_id": "chatgpt",
      "severity": "CRITICAL",
      "decision": "BLOCK",
      "verified_outcome": "INTERACTION_CANCELLED",
      "category": "CREDENTIALS_API_KEY",
      "classification_level": "RESTRICTED",
      "confidence_band": "EXACT",
      "match_count": 2,
      "content_length_band": "1_4KB",
      "attachment_category": "NONE",
      "inspection_completeness": "COMPLETE",
      "policy_version": "2026.11.1"
    }
  ],
  "pagination": {
    "next_cursor": "2026-11-23T04:30:13.450Z_7b689a9f...",
    "has_more": true
  }
}
```

### 3.3 `POST /api/v1/ai-guardian/monitoring/events/:id/reveal-identity`
- **Purpose:** Privileged, audited resolution of employee pseudonym to user identity.
- **Required Permission:** `aig:monitoring:identity:reveal`
- **Required Capability:** `EMPLOYEE_MONITORING` (**STRICTLY LOCKED**)
- **Request Body:** `{ "justification": "Incident investigation INC-8492" }`
- **Response Contract (HTTP 200 when unlocked; HTTP 423 Locked default):**
```json
{
  "success": true,
  "event_id": "7b689a9f-3a21-4f10-9011-82e4a1a0f5d2",
  "employee": {
    "user_id": "usr-corp-84120",
    "email": "employee@enterprise.com",
    "name": "Jane Doe",
    "department": "Engineering"
  },
  "audit_receipt": "WORM-AUDIT-9941a8e2..."
}
```

---

## 4. Additive Database Migration Proposal (Migration 022)

To support real-time monitoring and alerting without altering existing tables, the following additive schema proposal is registered outside the runner's path:

```sql
-- Path: docs/ai-guardian/proposed-migrations/022_ai_guardian_rtm_monitoring_tables.sql
-- In accordance with AIG-DLP-RTM-001 Section 4.5.2

CREATE TABLE IF NOT EXISTS aig_monitoring_alerts (
  alert_id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  rule_id VARCHAR(64) NOT NULL,
  rule_name VARCHAR(128) NOT NULL,
  severity VARCHAR(32) NOT NULL CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  status VARCHAR(32) NOT NULL DEFAULT 'NEW'
    CHECK (status IN ('NEW', 'ACKNOWLEDGED', 'INVESTIGATING', 'RESOLVED_NO_ACTION', 'RESOLVED_REMEDIATED', 'ESCALATED_TO_INCIDENT')),
  device_id VARCHAR(64) NOT NULL,
  trigger_event_id VARCHAR(64) NOT NULL,
  incident_count INTEGER NOT NULL DEFAULT 1,
  first_seen_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  assigned_to VARCHAR(96),
  triage_notes TEXT,
  linked_incident_id VARCHAR(64),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (tenant_id, device_id) REFERENCES aig_device_registry(tenant_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_aig_alerts_tenant_status ON aig_monitoring_alerts (tenant_id, status, severity);
CREATE INDEX IF NOT EXISTS idx_aig_alerts_device ON aig_monitoring_alerts (tenant_id, device_id, last_seen_at);

CREATE TABLE IF NOT EXISTS aig_identity_reveal_audit (
  audit_id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  operator_id VARCHAR(96) NOT NULL,
  target_event_id VARCHAR(64) NOT NULL,
  target_pseudonym VARCHAR(64) NOT NULL,
  justification TEXT NOT NULL,
  revealed_user_id VARCHAR(96) NOT NULL,
  timestamp TEXT NOT NULL DEFAULT (datetime('now')),
  worm_ledger_digest VARCHAR(64) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_aig_reveal_tenant_time ON aig_identity_reveal_audit (tenant_id, timestamp);
```

*Standing Rule: This migration is a design proposal only. It is never applied to `data/skanda.sqlite` or any non-disposable database.*
