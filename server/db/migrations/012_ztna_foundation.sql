-- ============================================================================
-- SKANDA ENTERPRISE GRC: ZERO TRUST NETWORK ACCESS (ZTNA) FOUNDATION (012)
-- Path: server/db/migrations/012_ztna_foundation.sql
--
-- Standards & Architectural Principles:
--   - NIST SP 800-207 Zero Trust Architecture (Policy Decision & Enforcement Separation)
--   - CISA Zero Trust Maturity Model v2.0 (Identity, Devices, Networks, Applications, Data)
--   - ISO/IEC 27001:2022 (A.5.15 Access Control, A.8.20 Network Security, A.8.24 Use of Cryptography)
--   - SOC 2 Type II (CC6.1 Logical Access, CC6.6 External Boundary Protection)
--   - PCI DSS v4.0.1 (Req 7 Access Restriction, Req 8 Authentication, Req 10 Logging)
--
-- Tables:
--   1. ztna_applications - Protected private & SaaS application registry
--   2. ztna_connectors - Lightweight outbound connectors & service edges
--   3. ztna_identity_links - Real-time identity trust & risk telemetry
--   4. ztna_device_postures - Device trust, posture verification & TTL stamps
--   5. ztna_policies - NIST SP 800-207 Policy Rules with continuous evaluation
--   6. ztna_access_requests - Time-boxed, sponsored JIT access workflow
--   7. ztna_sessions - Active & historic sessions with live revocation tracking
--   8. ztna_decisions - Cryptographic PDP decision ledger & audit trails
--   9. ztna_security_events - Security event pipeline & CAE trigger queue
--  10. ztna_jit_grants - Time-boxed Just-in-Time provider authorization grants
--  11. ztna_provider_connections - ZTNA Provider credentials & health telemetry
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ZTNA PROTECTED APPLICATIONS REGISTRY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  protocol VARCHAR(32) NOT NULL DEFAULT 'HTTPS', -- HTTPS, SSH, RDP, TCP, UDP
  host VARCHAR(255) NOT NULL,
  port INT NOT NULL DEFAULT 443,
  internal_url VARCHAR(500) NOT NULL,
  external_alias VARCHAR(255) NOT NULL,
  sensitivity VARCHAR(32) NOT NULL DEFAULT 'CONFIDENTIAL', -- PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED, CRITICAL
  required_posture_tier VARCHAR(32) NOT NULL DEFAULT 'COMPLIANT_MANAGED', -- ANY, BASIC_ENCRYPTION, COMPLIANT_MANAGED, HARDENED_PRIVILEGED
  provider_connection_id VARCHAR(96),
  cmdb_asset_id VARCHAR(96),
  health_status VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, DEGRADED, UNREACHABLE, UNKNOWN
  mtls_enabled BOOLEAN NOT NULL DEFAULT true,
  allowed_groups JSONB DEFAULT '[]'::jsonb,
  data_classification VARCHAR(64) DEFAULT 'RESTRICTED',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_app_alias UNIQUE (tenant_id, external_alias)
);

CREATE INDEX IF NOT EXISTS idx_ztna_apps_tenant ON ztna_applications(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_apps_sensitivity ON ztna_applications(tenant_id, sensitivity);
CREATE INDEX IF NOT EXISTS idx_ztna_apps_health ON ztna_applications(tenant_id, health_status);

-- ----------------------------------------------------------------------------
-- 2. ZTNA CONNECTORS & GATEWAYS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_connectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(64) NOT NULL DEFAULT 'STANDALONE_CONNECTOR', -- STANDALONE_CONNECTOR, ENTRA_CONNECTOR, CLOUDFLARE_TUNNEL, ZSCALER_CONNECTOR, PRISMA_SERVICE_EDGE, TWINGATE_CONNECTOR
  status VARCHAR(32) NOT NULL DEFAULT 'ONLINE', -- ONLINE, DEGRADED, OFFLINE, PROVISIONING, DRAINING
  health VARCHAR(32) NOT NULL DEFAULT 'HEALTHY', -- HEALTHY, WARNING, CRITICAL
  version VARCHAR(64) NOT NULL DEFAULT '2.4.0',
  public_ip VARCHAR(64),
  egress_ips JSONB DEFAULT '[]'::jsonb,
  private_subnets JSONB DEFAULT '[]'::jsonb,
  active_sessions_count INT NOT NULL DEFAULT 0,
  p95_latency_ms REAL NOT NULL DEFAULT 12.5,
  throughput_mbps REAL NOT NULL DEFAULT 0.0,
  tls_fingerprint VARCHAR(128),
  certificate_expires_at TIMESTAMPTZ,
  last_heartbeat_at TIMESTAMPTZ DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ztna_connectors_tenant ON ztna_connectors(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_connectors_status ON ztna_connectors(tenant_id, status);

-- ----------------------------------------------------------------------------
-- 3. ZTNA IDENTITY LINKS & RISK SIGNALS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_identity_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  user_id VARCHAR(96) NOT NULL,
  email VARCHAR(255) NOT NULL,
  display_name VARCHAR(255),
  department VARCHAR(128),
  idp_provider VARCHAR(64) NOT NULL DEFAULT 'ENTRA_ID', -- ENTRA_ID, OKTA, GOOGLE_WORKSPACE, PING_IDENTITY, LOCAL
  external_user_id VARCHAR(255),
  risk_level VARCHAR(32) NOT NULL DEFAULT 'LOW', -- LOW, MEDIUM, HIGH, CRITICAL, DISMISSED
  risk_factors JSONB DEFAULT '[]'::jsonb,
  auth_strength VARCHAR(64) NOT NULL DEFAULT 'PHISHING_RESISTANT_MFA', -- PASSWORD_ONLY, BASIC_MFA, CONDITIONAL_MFA, PHISHING_RESISTANT_MFA
  last_mfa_at TIMESTAMPTZ DEFAULT NOW(),
  session_timeout_minutes INT NOT NULL DEFAULT 480,
  roles JSONB DEFAULT '[]'::jsonb,
  groups JSONB DEFAULT '[]'::jsonb,
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB DEFAULT '{}'::jsonb,
  last_synced_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_identity_user UNIQUE (tenant_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_ztna_identity_tenant ON ztna_identity_links(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_identity_risk ON ztna_identity_links(tenant_id, risk_level);

-- ----------------------------------------------------------------------------
-- 4. ZTNA DEVICE POSTURE TELEMETRY
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_device_postures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  device_id VARCHAR(128) NOT NULL,
  user_id VARCHAR(96),
  device_name VARCHAR(255) NOT NULL,
  os_type VARCHAR(64) NOT NULL, -- WINDOWS, MACOS, LINUX, IOS, ANDROID
  os_version VARCHAR(64) NOT NULL,
  serial_number VARCHAR(128),
  managed_by VARCHAR(64) NOT NULL DEFAULT 'INTUNE', -- INTUNE, JAMF, CROWDSTRIKE_FALCON, WORKSPACE_ONE, UNMANAGED
  edr_agent VARCHAR(64) DEFAULT 'CROWDSTRIKE',
  edr_health VARCHAR(32) DEFAULT 'HEALTHY', -- HEALTHY, TAMPERED, OUTDATED, MISSING
  firewall_enabled BOOLEAN NOT NULL DEFAULT true,
  disk_encryption BOOLEAN NOT NULL DEFAULT true,
  biometrics_enabled BOOLEAN NOT NULL DEFAULT true,
  secure_boot_enabled BOOLEAN NOT NULL DEFAULT true,
  posture_score INT NOT NULL DEFAULT 95,
  posture_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_HEALTHY', -- VERIFIED_HEALTHY, RESTRICTED, QUARANTINED, UNKNOWN
  confidence_level VARCHAR(32) NOT NULL DEFAULT 'HIGH', -- HIGH, MEDIUM, LOW, PROVISIONAL
  telemetry_source VARCHAR(64) NOT NULL DEFAULT 'MDM_EDR_TELEMETRY',
  last_telemetry_at TIMESTAMPTZ DEFAULT NOW(),
  evaluated_at TIMESTAMPTZ DEFAULT NOW(),
  ttl_seconds INT NOT NULL DEFAULT 3600,
  is_stale BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_device UNIQUE (tenant_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_ztna_device_tenant ON ztna_device_postures(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_device_status ON ztna_device_postures(tenant_id, posture_status);

-- ----------------------------------------------------------------------------
-- 5. ZTNA NIST SP 800-207 ACCESS POLICIES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  priority INT NOT NULL DEFAULT 100, -- Lower integer = evaluated earlier
  is_active BOOLEAN NOT NULL DEFAULT true,
  target_application_ids JSONB DEFAULT '["*"]'::jsonb,
  identity_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  posture_requirements JSONB NOT NULL DEFAULT '{}'::jsonb,
  context_conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  decision VARCHAR(32) NOT NULL DEFAULT 'ALLOW', -- ALLOW, DENY, STEP_UP_AUTHENTICATION, REQUIRE_DEVICE_REMEDIATION, REQUIRE_APPROVAL, ALLOW_RESTRICTED
  obligations JSONB DEFAULT '[]'::jsonb,
  rule_logic VARCHAR(32) NOT NULL DEFAULT 'ALL_CONDITIONS_MET',
  version INT NOT NULL DEFAULT 1,
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ztna_policies_tenant ON ztna_policies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_policies_priority ON ztna_policies(tenant_id, priority);

-- ----------------------------------------------------------------------------
-- 6. ZTNA JIT & THIRD-PARTY ACCESS REQUESTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_access_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  request_number VARCHAR(64) NOT NULL,
  applicant_user_id VARCHAR(96) NOT NULL,
  applicant_email VARCHAR(255) NOT NULL,
  applicant_type VARCHAR(32) NOT NULL DEFAULT 'EMPLOYEE', -- EMPLOYEE, VENDOR, CONTRACTOR, AUDITOR
  sponsor_user_id VARCHAR(96),
  sponsor_email VARCHAR(255),
  target_application_id UUID NOT NULL REFERENCES ztna_applications(id) ON DELETE CASCADE,
  justification TEXT NOT NULL,
  validity_hours INT NOT NULL DEFAULT 8,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  approved_by VARCHAR(255),
  approved_at TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING_SPONSOR_APPROVAL', -- DRAFT, SUBMITTED, PENDING_SPONSOR_APPROVAL, PENDING_SECURITY_APPROVAL, APPROVED, REJECTED, ACTIVE, REVOKED, EXPIRED
  rejection_reason TEXT,
  provider_sync_status VARCHAR(32) DEFAULT 'SYNC_PENDING',
  jit_grant_id VARCHAR(96),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_req_num UNIQUE (tenant_id, request_number)
);

CREATE INDEX IF NOT EXISTS idx_ztna_requests_tenant ON ztna_access_requests(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_requests_status ON ztna_access_requests(tenant_id, status);

-- ----------------------------------------------------------------------------
-- 7. ZTNA ACTIVE & HISTORIC SESSIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  session_token VARCHAR(255) NOT NULL,
  user_id VARCHAR(96) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  user_display_name VARCHAR(255),
  device_id VARCHAR(128) NOT NULL,
  application_id UUID NOT NULL REFERENCES ztna_applications(id) ON DELETE CASCADE,
  application_name VARCHAR(255) NOT NULL,
  provider_connection_id VARCHAR(96),
  provider_session_id VARCHAR(255),
  connector_id UUID,
  client_ip VARCHAR(64) NOT NULL,
  egress_ip VARCHAR(64),
  geo_country VARCHAR(64) DEFAULT 'SG',
  geo_city VARCHAR(64) DEFAULT 'Singapore',
  authenticated_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  last_active_at TIMESTAMPTZ DEFAULT NOW(),
  state VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- INITIALIZING, ACTIVE, RE_EVALUATING, STEP_UP_REQUIRED, RESTRICTED, REVOCATION_PENDING, REVOKED, EXPIRED, TERMINATED
  current_risk_score INT NOT NULL DEFAULT 15,
  posture_status VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_HEALTHY',
  restriction_reason TEXT,
  revocation_status VARCHAR(32) DEFAULT 'NONE',
  confirmed_revocation_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_session UNIQUE (tenant_id, session_token)
);

CREATE INDEX IF NOT EXISTS idx_ztna_sessions_tenant ON ztna_sessions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_sessions_state ON ztna_sessions(tenant_id, state);
CREATE INDEX IF NOT EXISTS idx_ztna_sessions_user ON ztna_sessions(tenant_id, user_id);

-- ----------------------------------------------------------------------------
-- 8. ZTNA PDP ACCESS DECISION AUDIT RECORDS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  request_id VARCHAR(96) NOT NULL,
  subject_user_id VARCHAR(96) NOT NULL,
  application_id UUID NOT NULL REFERENCES ztna_applications(id) ON DELETE CASCADE,
  evaluated_policy_ids JSONB DEFAULT '[]'::jsonb,
  matched_policy_id UUID,
  decision VARCHAR(32) NOT NULL, -- ALLOW, DENY, STEP_UP_AUTHENTICATION, etc.
  decision_reasons JSONB DEFAULT '[]'::jsonb,
  obligations_applied JSONB DEFAULT '[]'::jsonb,
  evaluation_duration_ms REAL NOT NULL DEFAULT 4.2,
  risk_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  evaluated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ztna_decisions_tenant ON ztna_decisions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_decisions_user ON ztna_decisions(tenant_id, subject_user_id);
CREATE INDEX IF NOT EXISTS idx_ztna_decisions_eval_at ON ztna_decisions(tenant_id, evaluated_at);

-- ----------------------------------------------------------------------------
-- 9. ZTNA SECURITY EVENTS & CONTINUOUS EVALUATION
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_security_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id VARCHAR(96) NOT NULL,
  tenant_id VARCHAR(96) NOT NULL,
  idempotency_key VARCHAR(128) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  subject_user_id VARCHAR(96),
  device_id VARCHAR(128),
  application_id UUID,
  session_id UUID,
  severity VARCHAR(32) NOT NULL DEFAULT 'MEDIUM', -- INFO, LOW, MEDIUM, HIGH, CRITICAL
  source VARCHAR(128) NOT NULL DEFAULT 'INTERNAL_TELEMETRY',
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  signature_verified BOOLEAN NOT NULL DEFAULT true,
  payload JSONB DEFAULT '{}'::jsonb,
  processed BOOLEAN NOT NULL DEFAULT false,
  cae_result JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_evt_key UNIQUE (tenant_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_ztna_events_tenant ON ztna_security_events(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_events_type ON ztna_security_events(tenant_id, event_type);
CREATE INDEX IF NOT EXISTS idx_ztna_events_proc ON ztna_security_events(tenant_id, processed);

-- ----------------------------------------------------------------------------
-- 10. ZTNA JIT GRANTS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_jit_grants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  access_request_id UUID NOT NULL REFERENCES ztna_access_requests(id) ON DELETE CASCADE,
  user_id VARCHAR(96) NOT NULL,
  application_id UUID NOT NULL REFERENCES ztna_applications(id) ON DELETE CASCADE,
  provider_connection_id VARCHAR(96),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_expired BOOLEAN NOT NULL DEFAULT false,
  revocation_confirmed_at TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, EXPIRED, REVOKED
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ztna_jit_grants_tenant ON ztna_jit_grants(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ztna_jit_grants_status ON ztna_jit_grants(tenant_id, status);

-- ----------------------------------------------------------------------------
-- 11. ZTNA PROVIDER CONNECTIONS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ztna_provider_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  provider_type VARCHAR(64) NOT NULL, -- ENTRA_PRIVATE_ACCESS, CLOUDFLARE_ZERO_TRUST, ZSCALER_ZPA, PALO_ALTO_PRISMA, TWINGATE
  name VARCHAR(255) NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT true,
  config JSONB DEFAULT '{}'::jsonb,
  last_sync_at TIMESTAMPTZ DEFAULT NOW(),
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, CONFIG_ERROR, UNREACHABLE, DISABLED
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_ztna_provider UNIQUE (tenant_id, provider_type, name)
);

CREATE INDEX IF NOT EXISTS idx_ztna_providers_tenant ON ztna_provider_connections(tenant_id);
