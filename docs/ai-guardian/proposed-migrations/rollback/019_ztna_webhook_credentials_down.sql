-- ============================================================================
-- PROPOSED MIGRATION 019 ROLLBACK: ZTNA WEBHOOK CREDENTIALS & NONCES
-- Phase: AIG-DLP-1.1 | Directive: SKANDA-AIG-DLP-1.1-VERIFY-001 (WS-1 / FIND-006)
-- ============================================================================

DROP INDEX IF EXISTS idx_aig_webhook_nonce_expiry;
DROP TABLE IF EXISTS aig_webhook_nonces;
DROP INDEX IF EXISTS idx_aig_webhook_cred_tenant;
DROP TABLE IF EXISTS aig_webhook_credentials;
