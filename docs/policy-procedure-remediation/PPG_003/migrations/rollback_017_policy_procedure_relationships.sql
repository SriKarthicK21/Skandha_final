-- Rollback Migration 017 (Proposed): Drop Policy-Procedure Relationships
-- Governance Programme: SKANDA-PPG-003

DROP INDEX IF EXISTS idx_ppr_status;
DROP INDEX IF EXISTS idx_ppr_procedure;
DROP INDEX IF EXISTS idx_ppr_policy;
DROP INDEX IF EXISTS idx_ppr_tenant;
DROP TABLE IF EXISTS policy_procedure_relationships;
