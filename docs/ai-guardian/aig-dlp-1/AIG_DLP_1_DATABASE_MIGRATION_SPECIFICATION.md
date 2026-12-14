# Skanda Enterprise AI Guardian — Database Migration & Rehearsal Specification
**Document ID:** `AIG-DLP-1-DB-SPEC-001`  
**Phase:** `AIG-DLP-1` (Security Foundation and Activation Lock)  
**Parent Directive:** `SKANDA-AIG-DLP-1-EXEC-001`  
**Target Workstream:** `WS-6` (Remediation of `FIND-006`)  
**Status:** COMPLETE & REHEARSED (PROPOSAL ONLY — NOT EXECUTED ON PROD DB)  
**Date:** 2026-11-19  

---

> [!IMPORTANT]
> ## AUTHORITATIVE DATABASE INTEGRITY STATEMENT
> In strict compliance with Section 0 and Section 1 of `SKANDA-AIG-DLP-1-EXEC-001`, the authoritative database file `data/skanda.sqlite` was **not modified, opened for writes, or subjected to schema migrations** during this phase.
> - **Preflight SHA-256:** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (5,566,464 bytes)
> - **Postflight SHA-256:** `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (5,566,464 bytes)
> - **Status:** Bit-for-bit identical. Zero authoritative writes performed.

---

## 1. Migration Overview

The proposed migration adds the relational schema necessary for persistent activation gating, tenant state persistence, and immutable provenance audit logging. It is strictly **additive DDL** and dual-compatible with SQLite 3.35+ and PostgreSQL 14+.

Files:
- Migration DDL: [`docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql)
- Rollback DDL: [`docs/ai-guardian/proposed-migrations/rollback/018_ai_guardian_security_foundation_rollback.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/rollback/018_ai_guardian_security_foundation_rollback.sql)

---

## 2. Table Specifications

### 2.1 Table: `aig_activation_gates`
Stores dual-custody activation state and authorization metadata per capability.
```sql
CREATE TABLE IF NOT EXISTS aig_activation_gates (
    tenant_id VARCHAR(64) NOT NULL,
    capability_name VARCHAR(64) NOT NULL,
    state VARCHAR(32) NOT NULL DEFAULT 'LOCKED',
    requested_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    activation_ticket VARCHAR(128),
    activated_at VARCHAR(64),
    expires_at VARCHAR(64),
    created_at VARCHAR(64) NOT NULL,
    updated_at VARCHAR(64) NOT NULL,
    PRIMARY KEY (tenant_id, capability_name)
);

CREATE INDEX IF NOT EXISTS idx_aig_activation_tenant 
ON aig_activation_gates (tenant_id, state);
```

### 2.2 Table: `aig_tenant_persistence`
Tenant-partitioned domain persistence for AI Guardian rules, configurations, and state.
```sql
CREATE TABLE IF NOT EXISTS aig_tenant_persistence (
    tenant_id VARCHAR(64) NOT NULL,
    namespace VARCHAR(64) NOT NULL,
    key VARCHAR(64) NOT NULL,
    value_json TEXT NOT NULL,
    row_version INTEGER NOT NULL DEFAULT 1,
    created_at VARCHAR(64) NOT NULL,
    updated_at VARCHAR(64) NOT NULL,
    PRIMARY KEY (tenant_id, namespace, key)
);

CREATE INDEX IF NOT EXISTS idx_aig_persistence_tenant_ns 
ON aig_tenant_persistence (tenant_id, namespace);
```

### 2.3 Table: `aig_provenance_audit_ledger`
Immutable ledger for state changes, activation approvals, and provenance events.
```sql
CREATE TABLE IF NOT EXISTS aig_provenance_audit_ledger (
    ledger_id VARCHAR(64) NOT NULL PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    actor_role VARCHAR(64) NOT NULL,
    details_json TEXT NOT NULL,
    provenance VARCHAR(64) NOT NULL DEFAULT 'live_pipeline',
    created_at VARCHAR(64) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_aig_audit_tenant_time 
ON aig_provenance_audit_ledger (tenant_id, created_at);
```

---

## 3. PostgreSQL Row-Level Security (RLS) Specification

For cloud-hosted PostgreSQL instances, tenant isolation is enforced at the database engine level using PostgreSQL RLS:
```sql
-- Enable RLS
ALTER TABLE aig_activation_gates ENABLE ROW LEVEL SECURITY;
ALTER TABLE aig_tenant_persistence ENABLE ROW LEVEL SECURITY;
ALTER TABLE aig_provenance_audit_ledger ENABLE ROW LEVEL SECURITY;

-- Apply Tenant Isolation Policies
CREATE POLICY aig_activation_gates_tenant_isolation ON aig_activation_gates
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY aig_tenant_persistence_tenant_isolation ON aig_tenant_persistence
    USING (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY aig_audit_ledger_tenant_isolation ON aig_provenance_audit_ledger
    USING (tenant_id = current_setting('app.current_tenant_id', true));
```

---

## 4. `SchemaPresenceGuard` Architecture

Implemented in [`server/services/aiGuardian/SchemaPresenceGuard.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/SchemaPresenceGuard.ts):
- Performs non-destructive, read-only metadata inspection against `sqlite_master` or information schema.
- **Fail-Safe Operation:** If the tables do not exist in the database, `SchemaPresenceGuard.inspectSqlite(db)` returns `isReady: false`.
- **In-Memory Fallback:** AI Guardian components (`AiGuardianPersistenceService`, `ActivationLockGuard`) consume this signal and fallback to bounded in-memory storage without failing application boot or attempting unapproved DDL execution.

---

## 5. 6-Step Rehearsal Execution & Results

Executed via [`tests/ai-guardian/ws6-database-rehearsal.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/ws6-database-rehearsal.test.ts) on a disposable test database (`tests/disposable_aig1_rehearsal.sqlite`):

```mermaid
graph LR
    S1["1. Init Disposable DB"] --> S2["2. Baseline & Missing Check"]
    S2 --> S3["3. Apply Migration 018"]
    S3 --> S4["4. Verify Schema & Idempotency"]
    S4 --> S5["5. Apply Rollback"]
    S5 --> S6["6. Verify Clean Baseline & Cleanup"]
```

1. **Step 1 & 2 (Baseline & Guard Check):** Initialized empty database. `SchemaPresenceGuard` reported `isReady: false`, listing all 3 missing tables.
2. **Step 3 (Migration Execution):** Executed `018_ai_guardian_security_foundation.sql`. `SchemaPresenceGuard` reported `isReady: true` with 0 missing tables.
3. **Step 4a (Idempotency):** Re-executed migration 018 DDL a second time. Execution completed with 0 errors, proving idempotency.
4. **Step 4b (Constraint Enforcement):** Inserted rows with duplicate composite primary keys `(tenant_id, capability_name)` and `(tenant_id, namespace, key)`. SQLite strictly rejected duplicates with `UNIQUE constraint failed`.
5. **Step 5 (Rollback):** Executed `018_ai_guardian_security_foundation_rollback.sql`. All three tables dropped cleanly.
6. **Step 6 (Clean Post-State):** `sqlite_master` query confirmed 0 `aig_%` tables remaining. Disposable file closed and deleted.

**Result:** All 6 rehearsal steps passed cleanly.
