-- Migration 017 (Proposed): Policy-Procedure Relationships & Outdated Version Tracking
-- Governance Programme: SKANDA-PPG-003

CREATE TABLE IF NOT EXISTS policy_procedure_relationships (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_id TEXT NOT NULL,
    policy_code TEXT NOT NULL,
    policy_version TEXT NOT NULL,
    policy_hash TEXT NOT NULL,
    procedure_id TEXT NOT NULL,
    procedure_code TEXT NOT NULL,
    procedure_version TEXT NOT NULL,
    procedure_hash TEXT NOT NULL,
    relationship_type TEXT NOT NULL DEFAULT 'IMPLEMENTS_POLICY',
    status TEXT NOT NULL DEFAULT 'CURRENT',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ppr_tenant ON policy_procedure_relationships(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ppr_policy ON policy_procedure_relationships(policy_id);
CREATE INDEX IF NOT EXISTS idx_ppr_procedure ON policy_procedure_relationships(procedure_id);
CREATE INDEX IF NOT EXISTS idx_ppr_status ON policy_procedure_relationships(status);
