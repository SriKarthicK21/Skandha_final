-- ============================================================================
-- PROPOSED MIGRATION 019: ZTNA WEBHOOK PER-TENANT CREDENTIALS & DURABLE REPLAY
-- Phase: AIG-DLP-1.1 | Directive: SKANDA-AIG-DLP-1.1-VERIFY-001 (WS-1 / FIND-006)
--
-- INVARIANTS:
-- 1. Additive only: Zero DROP, zero ALTER of existing tables.
-- 2. Isolated under docs/ai-guardian/proposed-migrations/ (outside runner discovery path).
-- 3. Per-tenant webhook signing secrets stored encrypted via AES-256-GCM envelope.
-- 4. Atomic replay protection via composite PRIMARY KEY (tenant_id, nonce).
-- ============================================================================

CREATE TABLE IF NOT EXISTS aig_webhook_credentials (
    key_id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    encrypted_secret TEXT NOT NULL,
    encrypted_previous_secret TEXT,
    previous_secret_expires_at INTEGER,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE', 'REVOKED')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    revoked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_aig_webhook_cred_tenant 
ON aig_webhook_credentials(tenant_id);

CREATE TABLE IF NOT EXISTS aig_webhook_nonces (
    tenant_id TEXT NOT NULL,
    nonce TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (tenant_id, nonce)
);

CREATE INDEX IF NOT EXISTS idx_aig_webhook_nonce_expiry 
ON aig_webhook_nonces(expires_at);
