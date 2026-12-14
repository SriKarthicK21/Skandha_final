# SKANDA ENTERPRISE GRC — EVENT ARCHITECTURE & TRANSACTIONAL OUTBOX

**Document ID:** `SKD-CF-P1-008`  
**Transport Strategy:** Relational Transactional Outbox (`ufe_domain_outbox`) in SQLite inside the same ACID transaction as aggregate mutations. Zero new messaging brokers/dependencies introduced (`Section 10`).

---

## 1. Canonical Event Envelope (`ufe_domain_outbox`)

| Column | Type | Requirement |
| :--- | :--- | :--- |
| `event_id` | `TEXT PK` | Unique UUID per emission; idempotency consumer deduplication key |
| `tenant_id` | `TEXT NULL` | `NULL` for global catalog/version events; `NOT NULL` for tenant events |
| `aggregate_type` | `TEXT NOT NULL` | e.g. `FrameworkVersion`, `Requirement`, `TenantFrameworkActivation` |
| `aggregate_id` | `TEXT NOT NULL` | Aggregate identifier |
| `event_type` | `TEXT NOT NULL` | Versioned domain event name |
| `event_version` | `INTEGER NOT NULL` | Monotonic schema version (`1`) |
| `occurred_at` | `TEXT NOT NULL` | UTC timestamp (`datetime('now')`) |
| `correlation_id` | `TEXT NOT NULL` | Request trace/correlation identifier |
| `actor_id` | `TEXT NOT NULL` | Authenticated actor identity |
| `payload_json` | `TEXT NOT NULL` | Deterministic JSON payload (frozen after insert via trigger) |
| `published_at` | `TEXT NULL` | Null until dispatcher marks initial delivery (update allowed once) |

---

## 2. Phase 1 Context Domain Events Matrix

| Sprint | Context | Event Type | Trigger / Consumer Reaction |
| :---: | :--- | :--- | :--- |
| **S1 (`ACTIVE`)** | Requirement Management | `FrameworkRequirementsImported` | Audit telemetry, downstream version indexer |
| **S1 (`ACTIVE`)** | Requirement Management | `RequirementSuperseded` | Marks affected crosswalk mappings `STALE` in S3 |
| **S1 (`ACTIVE`)** | Applicability Foundation | `TenantFrameworkActivated` | Initializes tenant compliance workspace & outbox CQRS projection |
| **S2–S6 (`PROPOSED`)** | Control / Mapping / Applicability / Assessment / Version | `OrgControlApproved`, `MappingValidated`, `ApplicabilityDecided`, `AssessmentApproved`, `FrameworkVersionPublished` | Recomputes tenant CQRS readiness read model & flags dependent mappings `STALE` |

**Immutability Enforcement (`VERIFIED_BY_EXECUTION`):** Triggers `trg_ufe_outbox_immutable_upd` and `trg_ufe_outbox_immutable_del` abort payload modification, event deletion, or re-publishing in SQLite (`phase-1-sprint-1-foundation.test.ts`).
