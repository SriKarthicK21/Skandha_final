-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN: DEVICE ENROLLMENT & REGISTRY ROLLBACK (020)
-- Path: docs/ai-guardian/proposed-migrations/rollback/020_ai_guardian_device_enrollment_registry_rollback.sql
--
-- Notice: Reverses migration 020 in reverse dependency order.
-- ============================================================================

DROP TABLE IF EXISTS aig_device_dpop_replays;
DROP TABLE IF EXISTS aig_enrollment_challenges;
DROP TABLE IF EXISTS aig_enrollment_requests;
DROP TABLE IF EXISTS aig_device_signing_keys;
DROP TABLE IF EXISTS aig_device_registry;
