-- ============================================================================
-- SKANDA ENTERPRISE AI GUARDIAN: TELEMETRY INGESTION & POLICY SYNC SCHEMA (021)
-- Path: docs/ai-guardian/proposed-migrations/021_ai_guardian_telemetry_policy_sync.sql
--
-- Notice: This is an additive proposed migration stored outside the discovery
-- runner path. It must NOT be applied to authoritative data/skanda.sqlite.
--
-- Tables:
--   1. aig_telemetry_events - High-throughput append-only event log
--   2. aig_telemetry_deduplication - Idempotency and conflict detection cache
--   3. aig_policy_packages - Governed policy packages with 7-state lifecycle
--   4. aig_policy_trust_manifest - Root-signed monotonic public key manifests
--   5. aig_policy_acknowledgments - Endpoint activation receipts and telemetry
-- ============================================================================

-- 1. Telemetry Events Log Table
CREATE TABLE IF NOT EXISTS aig_telemetry_events (
  event_id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  timestamp TEXT NOT NULL,
  sequence_number INTEGER NOT NULL,
  destination_domain VARCHAR(255) NOT NULL,
  destination_path_hash VARCHAR(64),
  rule_id VARCHAR(128),
  action_taken VARCHAR(32),
  pattern_category VARCHAR(64),
  match_count INTEGER,
  content_length INTEGER,
  entropy_score REAL,
  metadata TEXT,
  attestation_level VARCHAR(32) NOT NULL DEFAULT 'SOFTWARE_KEY'
    CHECK (attestation_level IN ('NONE', 'SOFTWARE_KEY', 'HARDWARE_KEY', 'TPM', 'SECURE_ENCLAVE')),
  ingested_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aig_tel_tenant_time ON aig_telemetry_events (tenant_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_aig_tel_device ON aig_telemetry_events (tenant_id, device_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_aig_tel_domain ON aig_telemetry_events (tenant_id, destination_domain);
CREATE INDEX IF NOT EXISTS idx_aig_tel_type ON aig_telemetry_events (tenant_id, event_type);

-- 2. Telemetry Deduplication & Idempotency Table
CREATE TABLE IF NOT EXISTS aig_telemetry_deduplication (
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  event_id VARCHAR(64) NOT NULL,
  payload_digest VARCHAR(64) NOT NULL,
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  status VARCHAR(32) NOT NULL DEFAULT 'ACCEPTED',
  PRIMARY KEY (tenant_id, device_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_aig_tel_dedup_digest ON aig_telemetry_deduplication (payload_digest);
CREATE INDEX IF NOT EXISTS idx_aig_tel_dedup_time ON aig_telemetry_deduplication (received_at);

-- 3. Policy Packages Table
CREATE TABLE IF NOT EXISTS aig_policy_packages (
  package_id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  sequence_number INTEGER NOT NULL DEFAULT 0,
  manifest_epoch INTEGER NOT NULL DEFAULT 1,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'IN_REVIEW', 'APPROVED', 'ACTIVE', 'SUPERSEDED', 'REVOKED', 'ARCHIVED')),
  rules_json TEXT NOT NULL,
  created_by VARCHAR(96) NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  approved_by VARCHAR(96),
  approved_at TEXT,
  approval_hash VARCHAR(64),
  published_at TEXT,
  valid_from TEXT,
  valid_until TEXT,
  raw_jws TEXT,
  signature_digest VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_aig_pol_tenant_status ON aig_policy_packages (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aig_pol_seq ON aig_policy_packages (tenant_id, sequence_number);
CREATE INDEX IF NOT EXISTS idx_aig_pol_version ON aig_policy_packages (tenant_id, version);

-- 4. Policy Trust Manifest Table
CREATE TABLE IF NOT EXISTS aig_policy_trust_manifest (
  manifest_epoch INTEGER PRIMARY KEY,
  raw_jws TEXT NOT NULL,
  manifest_sha256 VARCHAR(64) NOT NULL,
  published_at TEXT NOT NULL,
  valid_until TEXT NOT NULL
);

-- 5. Policy Activation Acknowledgments Table
CREATE TABLE IF NOT EXISTS aig_policy_acknowledgments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  package_id VARCHAR(64) NOT NULL,
  policy_version INTEGER NOT NULL,
  sequence_number INTEGER NOT NULL,
  manifest_epoch INTEGER NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVATED',
  activated_at TEXT NOT NULL,
  error_code VARCHAR(64),
  error_message TEXT
);

CREATE INDEX IF NOT EXISTS idx_aig_pol_ack_device ON aig_policy_acknowledgments (tenant_id, device_id);
CREATE INDEX IF NOT EXISTS idx_aig_pol_ack_pkg ON aig_policy_acknowledgments (package_id);
