-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN: DEVICE ENROLLMENT & REGISTRY SCHEMA (020)
-- Path: docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql
--
-- Notice: This is an additive proposed migration stored outside the discovery
-- runner path. It must NOT be applied to authoritative data/skanda.sqlite.
--
-- Tables:
--   1. aig_device_registry - Device identities, WebCrypto SPKI public keys, and status
--   2. aig_enrollment_requests - Administrative invitations and secret hashes
--   3. aig_enrollment_challenges - Single-use 256-bit challenge nonces
--   4. aig_device_dpop_replays - Anti-replay cache for RFC 9449 DPoP jti nonces
--   5. aig_device_signing_keys - Platform token signing key metadata (no private material)
-- ============================================================================

-- 1. Device Registry Table
CREATE TABLE IF NOT EXISTS aig_device_registry (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  user_id VARCHAR(96),
  asset_id VARCHAR(96),
  ztna_device_id VARCHAR(96),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'REVOKED', 'SUPERSEDED', 'EXPIRED_PENDING')),
  public_key_spki TEXT NOT NULL,
  key_fingerprint VARCHAR(64) NOT NULL,
  attestation_level VARCHAR(32) NOT NULL DEFAULT 'SOFTWARE_KEY'
    CHECK (attestation_level IN ('NONE', 'SOFTWARE_KEY', 'HARDWARE_TPM')),
  extension_install_id VARCHAR(128),
  browser_family VARCHAR(64) NOT NULL DEFAULT 'CHROMIUM',
  extension_version VARCHAR(32) NOT NULL,
  policy_sync_status VARCHAR(32) NOT NULL DEFAULT 'SYNCED',
  acknowledged_policy_version VARCHAR(32),
  last_heartbeat TEXT,
  enrolled_at TEXT,
  revoked_at TEXT,
  revoked_by VARCHAR(96),
  revocation_reason VARCHAR(255),
  risk_status VARCHAR(32) NOT NULL DEFAULT 'NOT_ASSESSED'
    CHECK (risk_status IN ('NOT_ASSESSED', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  predecessor_device_id VARCHAR(64),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, key_fingerprint)
);

CREATE INDEX IF NOT EXISTS idx_aig_device_tenant_status ON aig_device_registry (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aig_device_user ON aig_device_registry (tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_aig_device_fingerprint ON aig_device_registry (key_fingerprint);

-- 2. Enrollment Requests Table
CREATE TABLE IF NOT EXISTS aig_enrollment_requests (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  secret_hash VARCHAR(64) NOT NULL UNIQUE,
  status VARCHAR(32) NOT NULL DEFAULT 'ISSUED'
    CHECK (status IN ('ISSUED', 'CLAIMED', 'BEGUN', 'COMPLETED', 'EXPIRED', 'CANCELLED', 'LOCKED')),
  association_mode VARCHAR(32) NOT NULL DEFAULT 'ADMIN_BOUND'
    CHECK (association_mode IN ('ADMIN_BOUND', 'USER_CLAIMED')),
  pre_bound_user_id VARCHAR(96),
  claimed_user_id VARCHAR(96),
  created_by VARCHAR(96) NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aig_enroll_tenant_status ON aig_enrollment_requests (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aig_enroll_secret_hash ON aig_enrollment_requests (secret_hash);

-- 3. Enrollment Challenges Table
CREATE TABLE IF NOT EXISTS aig_enrollment_challenges (
  id VARCHAR(64) PRIMARY KEY,
  enrollment_id VARCHAR(64) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  challenge_nonce VARCHAR(64) NOT NULL UNIQUE,
  consumed INTEGER NOT NULL DEFAULT 0 CHECK (consumed IN (0, 1)),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (enrollment_id) REFERENCES aig_enrollment_requests (id)
);

CREATE INDEX IF NOT EXISTS idx_aig_challenge_lookup ON aig_enrollment_challenges (challenge_nonce, consumed);

-- 4. DPoP Replay Cache Table
CREATE TABLE IF NOT EXISTS aig_device_dpop_replays (
  jti VARCHAR(128) PRIMARY KEY,
  device_id VARCHAR(64) NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aig_dpop_expiry ON aig_device_dpop_replays (expires_at);

-- 5. Device Token Signing Key Metadata Table (No private material)
CREATE TABLE IF NOT EXISTS aig_device_signing_keys (
  kid VARCHAR(128) PRIMARY KEY,
  algorithm VARCHAR(32) NOT NULL DEFAULT 'ES256',
  public_key_pem TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RETIRED', 'REVOKED')),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
