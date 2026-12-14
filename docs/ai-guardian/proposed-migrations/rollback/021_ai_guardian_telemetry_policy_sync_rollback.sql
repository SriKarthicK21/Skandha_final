-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN: TELEMETRY & POLICY SYNC ROLLBACK (021)
-- Path: docs/ai-guardian/proposed-migrations/rollback/021_ai_guardian_telemetry_policy_sync_rollback.sql
-- ============================================================================

DROP TABLE IF EXISTS aig_policy_acknowledgments;
DROP TABLE IF EXISTS aig_policy_trust_manifest;
DROP TABLE IF EXISTS aig_policy_packages;
DROP TABLE IF EXISTS aig_telemetry_deduplication;
DROP TABLE IF EXISTS aig_telemetry_events;
