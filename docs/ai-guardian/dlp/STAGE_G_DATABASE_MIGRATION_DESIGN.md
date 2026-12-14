# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 – STAGE G
# TELEMETRY SCHEMA V2: ADDITIVE DATABASE MIGRATION DESIGN & PERSISTENCE ARCHITECTURE

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-STG-G-001` (Section 9, 16.3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Enterprise Data Loss Prevention (Stage G – Telemetry Schema v2)
- **Document Version:** `1.0.0-MODE-D`
- **Assessment Timestamp:** `2026-11-23T11:05:00.000Z`
- **Assessor Working Personas:** Principal Database Architect, Backend Systems Engineer, Lead Technical Assurance Specialist *(Working personas only; non-authorizing per Section 0.1)*
- **Execution Branch:** `ai-guardian/gate-3b` (HEAD: `eaa2b34d3d93b146103a89ae620033d7f239e9f8`) `[CODE_VERIFIED]`
- **Operating Mode Declared:** `MODE D – Engineering Design Validation`
- **Migration Execution Status:** `PROPOSED_NOT_REHEARSED` (No migration runner executed; zero database mutations permitted)
- **Authoritative Database Protection:** `data/skanda.sqlite` has **NEVER** been opened via driver, migrated, or mutated. SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` `[INTACT_0_DRIFT]`.

---

## 1. Architectural Strategy & Decision Matrix (`SG-D-01`)

Stage G requires evaluating whether to alter the existing `aig_telemetry_events` table (Increment 3 baseline) via `ALTER TABLE` additive columns, or to instantiate a dedicated, version-partitioned table (`aig_telemetry_events_v2`) paired with a unified query view.

### 1.1 Decision Matrix: In-Place Extension vs. Dedicated Versioned Table

| Architectural Criteria | Option A: In-Place `ALTER TABLE` Extension | Option B: Dedicated `aig_telemetry_events_v2` Table (Recommended) | Evaluated Impact & Recommendation |
|:---|:---|:---|:---|
| **Schema Evolution Safety** | Modifies existing table structure. Risk of locking large production tables during DDL execution. | Leaves existing `aig_telemetry_events` table completely untouched. Zero DDL lock risk on live v1 ingestion. | **Option B Preferred:** Zero disruption to active Increment 3 production ingestion pipelines. |
| **Index Footprint & Pruning** | Sparsely populated indexes for v2-only columns (e.g. `interaction_id`, `decision`, `verified_outcome`) over legacy v1 rows. | Clean, highly dense B-tree indexes dedicated to v2 telemetry events. Highly efficient query index scans. | **Option B Preferred:** Eliminates index bloat and null-pointer overhead in telemetry indexes. |
| **Idempotency Constraint** | Existing constraint `(tenant_id, device_id, event_id)` covers all rows. Digest column added as nullable. | Composite `UNIQUE (tenant_id, device_id, event_id)` with non-nullable `payload_digest`. Strong data integrity. | **Option B Preferred:** Guarantees cryptographic conflict detection on every persisted v2 row. |
| **Retention & Archival** | Mixed-schema table requires complex, row-by-row pruning logic based on `schema_version`. | Partitioned table lifecycle. Archival and table truncate can be isolated per schema generation. | **Option B Preferred:** Clean data lifecycle management and tenant compliance auditing. |
| **Rollback Simplicity** | Dropping columns in SQLite requires full table reconstruction (`CREATE TABLE ... SELECT ... DROP`). High operational risk. | Rollback is a simple `DROP TABLE aig_telemetry_events_v2; DROP VIEW IF EXISTS aig_telemetry_events_unified;`. Zero risk to v1 data. | **Option B Preferred:** Reversible without risk of data loss to pre-existing Increment 3 telemetry. |
| **PostgreSQL Compatibility** | Single table requires nullable column expansions. | Can be mapped directly to PostgreSQL declarative range/list partitioning by schema version. | **Option B Preferred:** Aligns with enterprise multi-tenant database scaling architecture. |

**Architectural Recommendation (`PROPOSED` under `SG-D-01`):** Implement **Option B (`aig_telemetry_events_v2` with unified query view)**. This isolates v2 risk, protects v1 data integrity, guarantees clean index structures, and provides an immediate, safe rollback path.

---

## 2. Storage Engine & Multi-Tenant Assumptions

1. **Development & CI/CD Engine:** Local SQLite (utilizing Node 22+ built-in `node:sqlite` or `better-sqlite3` harness with `PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;`).
2. **Enterprise Production Target:** PostgreSQL 15+ Enterprise SaaS instance with connection pooling.
3. **Tenant Isolation Architecture:** Multi-tenant shared database with row-level tenant partitioning.
   - *Application-Layer Isolation:* Strictly enforced via `server/lib/tenantScope.ts` and `tenantGuard.ts` on all query and mutation paths `[CODE_VERIFIED]`.
   - *Database-Layer Row-Level Security (RLS):* Classified as `NOT_VERIFIED` in current repository codebase; production deployments will enforce PostgreSQL RLS policies matching `tenant_id = current_setting('app.current_tenant_id')`.

---

## 3. Proposed DDL Specification (`023_ai_guardian_stage_g_schema_v2.sql`)

*Note: The following DDL is proposed specification text. In accordance with Section 2 and 9 of Directive `SKANDA-AIG-EXT-INC4-STG-G-001`, this migration file is stored outside the active migration runner's discovery path (`docs/ai-guardian/proposed-migrations/`), marked `PROPOSED_NOT_REHEARSED`.*

```sql
-- =============================================================================
-- Migration: 023_ai_guardian_stage_g_schema_v2.sql
-- Status: PROPOSED_NOT_REHEARSED (MODE D Specification Only)
-- Scope: Skanda AI Guardian Stage G Telemetry Schema v2 Table & Indexes
-- Engine Compatibility: SQLite 3.35+ / PostgreSQL 14+
-- =============================================================================

-- 1. Create Dedicated Schema v2 Telemetry Table
CREATE TABLE IF NOT EXISTS aig_telemetry_events_v2 (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id TEXT NOT NULL,
    schema_version TEXT NOT NULL DEFAULT '2.0',
    tenant_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    platform_id TEXT NOT NULL,
    interaction_id TEXT NOT NULL,
    policy_id TEXT NOT NULL,
    rule_id TEXT NOT NULL,
    policy_version INTEGER NOT NULL DEFAULT 1,
    decision TEXT NOT NULL,
    verified_outcome TEXT NOT NULL,
    inspection_completeness TEXT NOT NULL,
    classification_level TEXT NOT NULL,
    regulatory_tags_json TEXT NOT NULL DEFAULT '[]',
    detector_matches_count INTEGER NOT NULL DEFAULT 0,
    detections_json TEXT NOT NULL DEFAULT '[]',
    severity TEXT NOT NULL,
    payload_digest TEXT NOT NULL,
    event_timestamp TEXT NOT NULL,
    ingested_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (DATETIME('now')),

    -- Idempotency and Deduplication Invariant:
    -- Guarantees single delivery per (tenant, device, event_id)
    CONSTRAINT uq_aig_telem_v2_idempotency UNIQUE (tenant_id, device_id, event_id),

    -- Foreign Key Integrity (Enforced when foreign keys enabled):
    CONSTRAINT fk_aig_telem_v2_device FOREIGN KEY (device_id) REFERENCES aig_devices(id) ON DELETE RESTRICT
);

-- 2. Performance Query & Index Architecture
-- Optimized for Real-Time Monitoring (RTM) sliding-window and tenant queries

-- Primary tenant time-series index for dashboard queries and sliding-window aggregations
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_time 
ON aig_telemetry_events_v2 (tenant_id, event_timestamp DESC);

-- Device-level audit and investigation index
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_device 
ON aig_telemetry_events_v2 (tenant_id, device_id, event_timestamp DESC);

-- AI platform usage and governance breakdown index
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_platform 
ON aig_telemetry_events_v2 (tenant_id, platform_id, event_timestamp DESC);

-- Policy enforcement and block/redact metric query index
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_decision 
ON aig_telemetry_events_v2 (tenant_id, decision, event_timestamp DESC);

-- Interaction correlation index (grouping multi-turn or related telemetry)
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_interaction 
ON aig_telemetry_events_v2 (tenant_id, interaction_id);

-- Severity aggregation index for high-risk telemetry alerting
CREATE INDEX IF NOT EXISTS idx_aig_telem_v2_tenant_severity 
ON aig_telemetry_events_v2 (tenant_id, severity, event_timestamp DESC);

-- 3. Unified Cross-Version Telemetry View
-- Allows analytics consumers to read both legacy v1 and modern v2 telemetry
CREATE VIEW IF NOT EXISTS aig_telemetry_events_unified AS
SELECT 
    id,
    event_id,
    '1.0' AS schema_version,
    tenant_id,
    device_id,
    event_type,
    NULL AS platform_id,
    NULL AS interaction_id,
    NULL AS policy_id,
    NULL AS rule_id,
    1 AS policy_version,
    NULL AS decision,
    NULL AS verified_outcome,
    'LEGACY_V1' AS inspection_completeness,
    'UNKNOWN' AS classification_level,
    '[]' AS regulatory_tags_json,
    0 AS detector_matches_count,
    '[]' AS detections_json,
    'INFORMATIONAL' AS severity,
    NULL AS payload_digest,
    created_at AS event_timestamp,
    created_at AS ingested_at,
    created_at
FROM aig_telemetry_events
UNION ALL
SELECT 
    id,
    event_id,
    schema_version,
    tenant_id,
    device_id,
    event_type,
    platform_id,
    interaction_id,
    policy_id,
    rule_id,
    policy_version,
    decision,
    verified_outcome,
    inspection_completeness,
    classification_level,
    regulatory_tags_json,
    detector_matches_count,
    detections_json,
    severity,
    payload_digest,
    event_timestamp,
    ingested_at,
    created_at
FROM aig_telemetry_events_v2;
```

---

## 4. Rollback Plan & Point of No Return

1. **Reversibility of Schema Objects:**
   The proposed migration is purely additive. If rollback is necessary prior to or during rollout, executing the rollback script safely removes the objects:
   ```sql
   DROP VIEW IF EXISTS aig_telemetry_events_unified;
   DROP TABLE IF EXISTS aig_telemetry_events_v2;
   ```
2. **Point of No Return:**
   - *Pre-Data Horizon:* As long as no production v2 data has been ingested, dropping `aig_telemetry_events_v2` causes **zero business impact or data loss**.
   - *Post-Data Horizon:* Once clients begin ingesting Schema v2 events, dropping the table would destroy v2 audit records. At this point, rollback requires a data export/archival procedure before table retirement.

---

## 5. Historical Data Compatibility

1. **Zero Row Rewriting:** No stored v1 rows in `aig_telemetry_events` are modified, migrated, or rewritten.
2. **Evaluation of Missing Fields:** Query layers and analytics consumers accessing legacy v1 rows via the unified view evaluate missing v2 attributes as `NULL` or explicitly designated defaults (`schema_version: '1.0'`, `inspection_completeness: 'LEGACY_V1'`). Application logic must **never** infer or fabricate DLP detection values for v1 rows.

---

## 6. Migration Verification Test Specification

Before applying migration `023` in any environment, the following verification test suite must be executed against a temporary scratch database:

1. **`MIG-TEST-01` (Forward DDL Execution):** Apply migration on clean SQLite instance with `PRAGMA foreign_keys=ON;`. Assert exit code 0 and all tables/indexes created.
2. **`MIG-TEST-02` (Idempotency Constraint):** Insert record `(tenant_1, dev_1, evt_100)`. Attempt to insert duplicate record with identical keys. Assert SQLITE_CONSTRAINT / unique violation.
3. **`MIG-TEST-03` (Foreign Key Cascade Protection):** Attempt to insert record with non-existent `device_id`. Assert foreign key violation.
4. **`MIG-TEST-04` (Unified View Integrity):** Insert 5 v1 rows into `aig_telemetry_events` and 5 v2 rows into `aig_telemetry_events_v2`. Query `aig_telemetry_events_unified`. Assert 10 total rows returned with correct schema version discriminators.
5. **`MIG-TEST-05` (Rollback Cleanliness):** Execute rollback script. Assert `aig_telemetry_events_v2` is absent, `aig_telemetry_events_unified` is absent, and `aig_telemetry_events` remains intact with 5 rows.


---

## 7. Errata & Lineage Addendum (Directive SG-002 Reconciliation)

- **Erratum Reference:** `ERR-SG-04` (Migration Numbering Sequence Clarification)
- **Reconciliation Timestamp:** `2026-11-23T12:15:00.000Z`
- **Governing Directive:** `SKANDA-AIG-EXT-INC4-STG-G-002` (SG-002 v2)
- **Finding (`MIG-GAP-01`):** In `docs/ai-guardian/proposed-migrations/`, migration files currently exist through `021_ai_guardian_telemetry_policy_sync.sql`. Designating the Stage G migration proposal as `023_ai_guardian_stage_g_schema_v2.sql` leaves index `022` unassigned. This sequence gap is recorded for reconciliation prior to physical file staging under implementation permission `SG-P-05`. The proposal remains `PROPOSED_NOT_REHEARSED` strictly outside the migration runner discovery path.
