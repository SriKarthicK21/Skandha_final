# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# TELEMETRY RELATIONAL DATA MODEL & DEDUPLICATION SCHEMA

**Document ID:** `SKANDA-AIG-EXT-INC3-DATA-MODEL-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `DATABASE SCHEMA SPECIFICATION & DEDUPLICATION MODEL`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Database & Storage Architecture Group  
**Date:** 2026-11-20  

---

## 1. PURPOSE & STORAGE PRINCIPLES

This document defines the relational database schema, indexing strategies, deduplication mechanisms, and retention controls for telemetry ingestion in Increment 3.

In accordance with Directive `SKANDA-AIG-EXT-INC3-001` Section 1 and Section 2 (WS-3 & WS-11):
1. **Authoritative Database Protection:** This schema is a **proposed additive migration** (migration 021) and is verified exclusively on disposable databases. It must NOT be applied to production `data/skanda.sqlite` during this session.
2. **Tenant & Device Scoping:** All telemetry tables include `tenant_id` and `device_id` as mandatory NOT NULL foreign key columns.
3. **Immutability of Telemetry:** Committed telemetry events are immutable. UPDATE operations on event records are prohibited by application logic and database triggers.
4. **Idempotency Guarantee:** Deduplication is enforced by a compound unique constraint on `(tenant_id, device_id, event_id)` with payload digest verification to detect duplicate vs. conflicting replays.

---

## 2. RELATIONAL ENTITY SPECIFICATIONS

### 2.1 Entity Relationship Diagram
```
+-----------------------------------+
|       aig_device_registry         |
|-----------------------------------|
| id (PK)                           |
| tenant_id                         |
| status                            |
+-----------------------------------+
                  ^
                  | 1:N
+-----------------------------------+        1:N       +-----------------------------------+
|       aig_telemetry_batches       |<-----------------|       aig_telemetry_events        |
|-----------------------------------|                  |-----------------------------------|
| id (PK)                           |                  | id (PK, UUID)                     |
| tenant_id (FK)                    |                  | tenant_id (FK)                    |
| device_id (FK)                    |                  | device_id (FK)                    |
| batch_id (Client UUID)            |                  | batch_id (FK)                     |
| event_count                       |                  | event_type                        |
| accepted_count                    |                  | client_time                       |
| duplicate_count                   |                  | server_receipt_time               |
| rejected_count                    |                  | platform_id                       |
| created_at                        |                  | decision                          |
+-----------------------------------+                  | verified_outcome                  |
                                                       | data_class                        |
                                                       | score_band                        |
                                                       | match_count                       |
                                                       | priority                          |
                                                       | payload_digest (SHA-256)          |
                                                       | provenance                        |
                                                       | retention_days                    |
                                                       | legal_hold                        |
                                                       +-----------------------------------+
                                                                         | 1:1
                                                                         v
                                                       +-----------------------------------+
                                                       |    aig_telemetry_event_dedup      |
                                                       |-----------------------------------|
                                                       | tenant_id (PK)                    |
                                                       | device_id (PK)                    |
                                                       | event_id (PK)                     |
                                                       | payload_digest                    |
                                                       | first_seen_at                     |
                                                       +-----------------------------------+
```

---

## 3. TABLE DEFINITIONS & SQL DDL SPECIFICATIONS

### 3.1 Table: `aig_telemetry_events`
Stores individual Class B and Class C telemetry events.
```sql
CREATE TABLE IF NOT EXISTS aig_telemetry_events (
  id VARCHAR(64) PRIMARY KEY,                             -- UUID v4
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  batch_id VARCHAR(64) NOT NULL,
  schema_version VARCHAR(16) NOT NULL DEFAULT '1.0.0',
  event_type VARCHAR(64) NOT NULL,
  client_time TEXT NOT NULL,                               -- Client-reported ISO 8601
  server_receipt_time TEXT NOT NULL,                       -- Authoritative server ISO 8601
  clock_skew_seconds INTEGER NOT NULL DEFAULT 0,
  platform_id VARCHAR(64) NOT NULL,
  policy_package_id VARCHAR(64),
  policy_sequence INTEGER,
  detector_version VARCHAR(32),
  rule_id VARCHAR(64),
  detector_id VARCHAR(64),
  category VARCHAR(64),
  decision VARCHAR(32) NOT NULL
    CHECK (decision IN ('ALLOW', 'WARN', 'BLOCK', 'REDACT', 'UNAVAILABLE')),
  verified_outcome VARCHAR(64) NOT NULL
    CHECK (verified_outcome IN ('APPLIED', 'INTERACTION_CANCELLED', 'NOT_ENFORCEABLE_ON_PATH', 'NO_ACTION_REQUIRED')),
  score_band VARCHAR(32)
    CHECK (score_band IS NULL OR score_band IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  match_count INTEGER DEFAULT 1
    CHECK (match_count IS NULL OR (match_count >= 1 AND match_count <= 1000)),
  data_class VARCHAR(16) NOT NULL
    CHECK (data_class IN ('CLASS_B', 'CLASS_C')),
  priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'
    CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  correlation_id VARCHAR(64),
  payload_digest VARCHAR(64) NOT NULL,                     -- SHA-256 of canonical fields
  provenance VARCHAR(32) NOT NULL DEFAULT 'FIXTURE_TELEMETRY'
    CHECK (provenance IN ('PRODUCTION_TELEMETRY', 'FIXTURE_TELEMETRY')),
  retention_days INTEGER NOT NULL DEFAULT 90,
  legal_hold INTEGER NOT NULL DEFAULT 0 CHECK (legal_hold IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (device_id) REFERENCES aig_device_registry (id)
);
```

### 3.2 Table: `aig_telemetry_event_dedup`
High-speed deduplication index enforcing exactly-once semantics per device.
```sql
CREATE TABLE IF NOT EXISTS aig_telemetry_event_dedup (
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  event_id VARCHAR(64) NOT NULL,
  payload_digest VARCHAR(64) NOT NULL,
  first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (tenant_id, device_id, event_id)
);
```

### 3.3 Table: `aig_telemetry_batches`
Batch-level audit entity tracking ingestion performance and volume.
```sql
CREATE TABLE IF NOT EXISTS aig_telemetry_batches (
  id VARCHAR(64) PRIMARY KEY,                             -- Server-generated UUID
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  client_batch_id VARCHAR(64) NOT NULL,
  event_count INTEGER NOT NULL,
  accepted_count INTEGER NOT NULL DEFAULT 0,
  duplicate_count INTEGER NOT NULL DEFAULT 0,
  rejected_count INTEGER NOT NULL DEFAULT 0,
  processing_duration_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (device_id) REFERENCES aig_device_registry (id)
);
```

---

## 4. INDEXING STRATEGY & QUERY OPTIMIZATION

Indexes are designed starting with `tenant_id` to ensure strict tenant isolation and high query performance:

```sql
-- Query telemetry by tenant and time range (analytics & audits)
CREATE INDEX IF NOT EXISTS idx_aig_telem_tenant_time 
  ON aig_telemetry_events (tenant_id, server_receipt_time DESC);

-- Query telemetry by tenant and event category / type
CREATE INDEX IF NOT EXISTS idx_aig_telem_tenant_type 
  ON aig_telemetry_events (tenant_id, event_type);

-- Query telemetry by device
CREATE INDEX IF NOT EXISTS idx_aig_telem_device 
  ON aig_telemetry_events (tenant_id, device_id);

-- Query batches by client batch ID
CREATE INDEX IF NOT EXISTS idx_aig_telem_batches_client 
  ON aig_telemetry_batches (tenant_id, device_id, client_batch_id);
```

---

## 5. DEDUPLICATION & CONFLICT RESOLUTION ALGORITHM

When event $E$ arrives with `(tenantId, deviceId, eventId, payloadDigest)`:

```
[ Ingest Event E ]
        |
        v
Query aig_telemetry_event_dedup WHERE tenant_id = T AND device_id = D AND event_id = E.id
        |
        +---> [ Not Found ] ------------------> Insert dedup record & event record. Commit.
        |                                        Return disposition: ACCEPTED.
        |
        +---> [ Found, digest == E.digest ] --> Zero insert into events table.
        |                                        Return disposition: DUPLICATE.
        |
        +---> [ Found, digest != E.digest ] --> Flag IDEMPOTENCY_CONFLICT anomaly.
                                                 Audit security warning.
                                                 Return disposition: REJECTED.
```

This guarantees:
1. Replays of identical events are recognized safely as `DUPLICATE` without double-counting.
2. Replays attempting to alter payload content with the same ID are flagged as `REJECTED` conflicts.
3. Event IDs are scoped by `(tenant_id, device_id)`, preventing cross-tenant or cross-device collisions.
