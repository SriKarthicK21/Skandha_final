-- ============================================================================
-- SKANDA RBAC USER ACCESS MANAGEMENT MIGRATION (010)
-- Path: server/db/migrations/010_rbac_user_access.sql
--
-- Extends the user management schema with:
--   - Canonical role column (7-role RBAC system)
--   - Engagement assignments for external auditors
--   - Access expiry for time-limited access
--   - Permission overrides (future: per-user custom permissions)
-- ============================================================================

-- Add canonical_role column to users table if it exists
-- (The auth_store.json handles users in dev, PostgreSQL in production)
ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS canonical_role VARCHAR(64);
ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS assigned_engagements JSONB DEFAULT '[]'::jsonb;
ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS engagement_expires_at TIMESTAMPTZ;
ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS permission_overrides JSONB DEFAULT '[]'::jsonb;
ALTER TABLE IF EXISTS users ADD COLUMN IF NOT EXISTS access_scope JSONB DEFAULT '{}'::jsonb;

-- Update canonical_role from existing role values
UPDATE users SET canonical_role = CASE
  WHEN role IN ('SUPER_ADMIN', 'PLATFORM_ADMIN') THEN 'SUPER_ADMINISTRATOR'
  WHEN role IN ('COMPANY_ADMIN', 'CISO', 'TENANT_ADMIN') THEN 'CISO'
  WHEN role = 'INTERNAL_AUDITOR' THEN 'INTERNAL_AUDITOR'
  WHEN role IN ('PLATFORM_AUDITOR', 'EXTERNAL_AUDITOR') THEN 'EXTERNAL_AUDITOR'
  WHEN role IN ('GRC_ADMINISTRATOR', 'GRC_ADMIN') THEN 'GRC_ADMINISTRATOR'
  WHEN role IN ('DEPARTMENT_CONTRIBUTOR', 'GRC_ANALYST', 'RISK_OWNER', 'CONTROL_OWNER') THEN 'GRC_ANALYST'
  WHEN role IN ('EXECUTIVE_VIEWER', 'EXECUTIVE', 'READ_ONLY') THEN 'EXECUTIVE_VIEWER'
  ELSE 'GRC_ANALYST'
END
WHERE canonical_role IS NULL;

-- RBAC audit log table (supplement to the JSONL file for production PostgreSQL)
CREATE TABLE IF NOT EXISTS rbac_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  actor_user_id VARCHAR(255) NOT NULL,
  actor_email VARCHAR(255) NOT NULL,
  actor_role VARCHAR(128) NOT NULL,
  actor_tenant_id VARCHAR(255) NOT NULL,
  action VARCHAR(256) NOT NULL,
  target_resource_type VARCHAR(128),
  target_resource_id VARCHAR(255),
  target_tenant_id VARCHAR(255),
  result VARCHAR(16) NOT NULL CHECK (result IN ('ALLOW', 'DENY')),
  reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  ip_address VARCHAR(64),
  request_id VARCHAR(64)
);

CREATE INDEX IF NOT EXISTS idx_rbac_audit_actor ON rbac_audit_log(actor_user_id);
CREATE INDEX IF NOT EXISTS idx_rbac_audit_timestamp ON rbac_audit_log(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_rbac_audit_action ON rbac_audit_log(action);
CREATE INDEX IF NOT EXISTS idx_rbac_audit_result ON rbac_audit_log(result);

-- Engagement assignments table (normalized alternative to JSONB column)
CREATE TABLE IF NOT EXISTS audit_engagement_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id VARCHAR(255) NOT NULL,
  tenant_id VARCHAR(255) NOT NULL,
  engagement_id VARCHAR(255) NOT NULL,
  assigned_by_user_id VARCHAR(255) NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_by_user_id VARCHAR(255),
  CONSTRAINT uq_user_engagement UNIQUE (user_id, engagement_id)
);

CREATE INDEX IF NOT EXISTS idx_eng_assign_user ON audit_engagement_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_eng_assign_engagement ON audit_engagement_assignments(engagement_id);

COMMENT ON TABLE rbac_audit_log IS 'Immutable security audit ledger for all RBAC authorization events';
COMMENT ON TABLE audit_engagement_assignments IS 'External auditor engagement scope assignments with expiry';
