-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN — PROPOSED DATABASE MIGRATION 018
-- Path: docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql
--
-- TARGET PHASE: AIG-DLP-1 (Security Foundation and Activation Lock)
-- STATUS: PROPOSAL ONLY — NOT EXECUTED AGAINST AUTHORITATIVE DATABASE
-- COMPATIBILITY: SQLite 3.35+ & PostgreSQL 14+ (Dual-engine compatible DDL)
--
-- Invariants:
-- 1. Strictly additive DDL. Zero destructive schema alterations.
-- 2. Tenant isolation enforced via composite primary keys and tenant_id indexing.
-- 3. Idempotent: Can be safely re-run without errors or duplicate table creation.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table 1: aig_activation_gates
-- Purpose: Records dual-custody activation state and governed capability masks.
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Table 2: aig_tenant_persistence
-- Purpose: Tenant-isolated domain store for AI Guardian policies and state.
-- ----------------------------------------------------------------------------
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

-- ----------------------------------------------------------------------------
-- Table 3: aig_provenance_audit_ledger
-- Purpose: Immutable audit log for AI Guardian state transitions and activations.
-- ----------------------------------------------------------------------------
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

-- ============================================================================
-- POSTGRESQL ROW-LEVEL SECURITY (RLS) POLICIES
-- NOTE: For PostgreSQL production deployments, apply the following policies:
-- ============================================================================
-- ALTER TABLE aig_activation_gates ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY aig_activation_gates_tenant_isolation ON aig_activation_gates
--     USING (tenant_id = current_setting('app.current_tenant_id', true));
--
-- ALTER TABLE aig_tenant_persistence ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY aig_tenant_persistence_tenant_isolation ON aig_tenant_persistence
--     USING (tenant_id = current_setting('app.current_tenant_id', true));
--
-- ALTER TABLE aig_provenance_audit_ledger ENABLE ROW LEVEL SECURITY;
-- CREATE POLICY aig_audit_ledger_tenant_isolation ON aig_provenance_audit_ledger
--     USING (tenant_id = current_setting('app.current_tenant_id', true));
