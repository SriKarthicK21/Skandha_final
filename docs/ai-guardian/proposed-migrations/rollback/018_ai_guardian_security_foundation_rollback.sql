-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN — PROPOSED DATABASE ROLLBACK 018
-- Path: docs/ai-guardian/proposed-migrations/rollback/018_ai_guardian_security_foundation_rollback.sql
--
-- TARGET PHASE: AIG-DLP-1 (Rollback Script)
-- ============================================================================

DROP TABLE IF EXISTS aig_provenance_audit_ledger;
DROP TABLE IF EXISTS aig_tenant_persistence;
DROP TABLE IF EXISTS aig_activation_gates;
