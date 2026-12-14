-- ============================================================================
-- SKANDA UNIFIED CONTROL MAPPING ENGINE FOUNDATION (MIGRATION 015)
-- Path: server/db/migrations/015_unified_control_mapping_foundation.sql
--
-- Production Grade Schema Migration — Stage UCME-1B
--
-- Extends Migration 013 (cm_* architecture) and Migration 014 with:
--   1. Net-new relational entity: `cm_business_activities` (20 primary categories)
--   2. Extensions to `cm_common_control_objectives` (Unified Controls: activity link,
--      SK-{CATEGORY}-{SEQUENCE} control IDs, frequency, guidance)
--   3. Enhanced 6-relationship model in `cm_requirement_mappings`:
--      EQUIVALENT, DIRECT_ALIGNMENT, PARTIAL_ALIGNMENT, RELATED, DEPENDENT, NOT_EQUIVALENT
--   4. Enhanced independent applicability model in `cm_applicability_decisions`:
--      APPLICABLE, NOT_APPLICABLE, PENDING_DETERMINATION, CONDITIONAL_APPLICABILITY
--   5. Tenant version inheritance & divergence tracking:
--      `cm_tenant_control_overrides` and `cm_tenant_control_version_history`
--   6. Row-Level Security with FORCE ROW LEVEL SECURITY across all tenant tables
--   7. Partial unique indexes preventing nullable-tenant unique collisions
--
-- Rollback: server/db/migrations/rollback/015_unified_control_mapping_foundation.down.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. NET-NEW RELATIONAL ENTITY: BUSINESS ACTIVITIES (cm_business_activities)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cm_business_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_code VARCHAR(64) UNIQUE NOT NULL, -- e.g. 'ACT-IAM-01'
  primary_category VARCHAR(64) NOT NULL CHECK (primary_category IN (
    'IDENTITY_AND_ACCESS',
    'EMPLOYEE_SECURITY',
    'ASSET_MANAGEMENT',
    'GOVERNANCE_AND_OVERSIGHT',
    'DATA_PROTECTION',
    'PRIVACY_MANAGEMENT',
    'NETWORK_SECURITY',
    'ENDPOINT_SECURITY',
    'CLOUD_SECURITY',
    'VULNERABILITY_MANAGEMENT',
    'INCIDENT_RESPONSE',
    'BUSINESS_CONTINUITY',
    'VENDOR_RISK_MANAGEMENT',
    'RISK_ASSESSMENT',
    'SECURITY_AWARENESS',
    'PHYSICAL_SECURITY',
    'CHANGE_MANAGEMENT',
    'AI_GOVERNANCE',
    'AI_OPERATIONS',
    'DATA_GOVERNANCE'
  )),
  secondary_tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  name VARCHAR(255) NOT NULL,
  business_description TEXT NOT NULL,
  business_objective TEXT NOT NULL,
  suggested_department VARCHAR(128),
  suggested_owner_role VARCHAR(128),
  related_risks JSONB NOT NULL DEFAULT '[]'::jsonb,
  suggested_implementation_actions TEXT,
  suggested_evidence TEXT,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_cm_ba_category ON cm_business_activities(primary_category);
CREATE INDEX IF NOT EXISTS idx_cm_ba_status ON cm_business_activities(status);

DROP TRIGGER IF EXISTS trg_cm_ba_touch ON cm_business_activities;
CREATE TRIGGER trg_cm_ba_touch BEFORE UPDATE ON cm_business_activities
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- ----------------------------------------------------------------------------
-- 2. EXTENSIONS TO UNIFIED CONTROLS (cm_common_control_objectives)
-- ----------------------------------------------------------------------------

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'activity_id') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN activity_id UUID REFERENCES cm_business_activities(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'control_id') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN control_id VARCHAR(64);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'frequency') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN frequency VARCHAR(32)
      CHECK (frequency IN ('CONTINUOUS','DAILY','WEEKLY','MONTHLY','QUARTERLY','SEMI_ANNUAL','ANNUAL','ON_DEMAND'));
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'baseline_guidance') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN baseline_guidance TEXT;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'suggested_evidence_type') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN suggested_evidence_type VARCHAR(128);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'implementation_method') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN implementation_method VARCHAR(64);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'is_retired') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN is_retired BOOLEAN NOT NULL DEFAULT false;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_common_control_objectives' AND column_name = 'superseded_by_control_id') THEN
    ALTER TABLE cm_common_control_objectives ADD COLUMN superseded_by_control_id UUID REFERENCES cm_common_control_objectives(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_cm_cco_activity ON cm_common_control_objectives(activity_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_cco_control_id ON cm_common_control_objectives(control_id) WHERE control_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. ENHANCED MAPPING RELATIONSHIPS (cm_requirement_mappings)
-- ----------------------------------------------------------------------------

-- Safely expand relationship enum check to support DIRECT_ALIGNMENT & NOT_EQUIVALENT
DO $$
DECLARE
  v_con TEXT;
BEGIN
  -- Drop existing relationship check constraints dynamically
  FOR v_con IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'cm_requirement_mappings'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%relationship%'
  LOOP
    EXECUTE format('ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS %I', v_con);
  END LOOP;
END $$;

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_relationship_v2
  CHECK (relationship IN ('EQUIVALENT', 'DIRECT_ALIGNMENT', 'PARTIAL_ALIGNMENT', 'RELATED', 'DEPENDENT', 'NOT_EQUIVALENT', 'NOT_APPLICABLE'));

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_related_zero_v2
  CHECK (relationship NOT IN ('RELATED', 'DEPENDENT', 'NOT_EQUIVALENT', 'NOT_APPLICABLE') OR coverage_band IS NULL);

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_equivalent_band_v2
  CHECK (relationship <> 'EQUIVALENT' OR coverage_band IS NULL OR coverage_band = 100);

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_direct_alignment_band_v2
  CHECK (relationship <> 'DIRECT_ALIGNMENT' OR coverage_band IS NULL OR coverage_band IN (50, 75, 100));

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_not_equivalent_reason_v2
  CHECK (relationship <> 'NOT_EQUIVALENT' OR (rationale IS NOT NULL AND length(btrim(rationale)) >= 10));

-- Partial unique indexes preventing duplicate mappings without fragile nullable uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_map_global_target_cco
  ON cm_requirement_mappings(source_requirement_id, target_cco_id)
  WHERE tenant_id IS NULL AND target_cco_id IS NOT NULL AND superseded_by IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_map_global_target_req
  ON cm_requirement_mappings(source_requirement_id, target_requirement_id)
  WHERE tenant_id IS NULL AND target_requirement_id IS NOT NULL AND superseded_by IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_map_tenant_target_cco
  ON cm_requirement_mappings(tenant_id, source_requirement_id, target_cco_id)
  WHERE tenant_id IS NOT NULL AND target_cco_id IS NOT NULL AND superseded_by IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_map_tenant_target_req
  ON cm_requirement_mappings(tenant_id, source_requirement_id, target_requirement_id)
  WHERE tenant_id IS NOT NULL AND target_requirement_id IS NOT NULL AND superseded_by IS NULL;

-- ----------------------------------------------------------------------------
-- 4. ENHANCED APPLICABILITY STATES (cm_applicability_decisions)
-- ----------------------------------------------------------------------------

DO $$
DECLARE
  v_con TEXT;
BEGIN
  FOR v_con IN
    SELECT conname FROM pg_constraint
     WHERE conrelid = 'cm_applicability_decisions'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE cm_applicability_decisions DROP CONSTRAINT IF EXISTS %I', v_con);
  END LOOP;
END $$;

ALTER TABLE cm_applicability_decisions ADD CONSTRAINT ck_cm_applicability_status_v2
  CHECK (status IN ('NOT_ASSESSED', 'APPLICABLE', 'NOT_APPLICABLE_PENDING_APPROVAL', 'NOT_APPLICABLE', 'PENDING_DETERMINATION', 'CONDITIONAL_APPLICABILITY'));

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'cm_applicability_decisions' AND column_name = 'conditions') THEN
    ALTER TABLE cm_applicability_decisions ADD COLUMN conditions TEXT;
  END IF;
END $$;

ALTER TABLE cm_applicability_decisions ADD CONSTRAINT ck_cm_conditional_applicability
  CHECK (status <> 'CONDITIONAL_APPLICABILITY' OR (conditions IS NOT NULL AND length(btrim(conditions)) >= 10));

-- ----------------------------------------------------------------------------
-- 5. TENANT VERSION INHERITANCE & DIVERGENCE TRACKING
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cm_tenant_control_overrides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  master_control_id UUID NOT NULL REFERENCES cm_common_control_objectives(id) ON DELETE RESTRICT,
  pinned_version INT NOT NULL DEFAULT 1,
  divergence_flag BOOLEAN NOT NULL DEFAULT false,
  divergence_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  local_title VARCHAR(255),
  local_description TEXT,
  local_frequency VARCHAR(32),
  implementation_status VARCHAR(32) NOT NULL DEFAULT 'NOT_STARTED'
    CHECK (implementation_status IN ('NOT_STARTED', 'IN_PROGRESS', 'IMPLEMENTED', 'NEEDS_REVIEW', 'NOT_APPLICABLE')),
  control_owner_id UUID REFERENCES tenant_users(id) ON DELETE SET NULL,
  department VARCHAR(128),
  adoption_status VARCHAR(32) NOT NULL DEFAULT 'ADOPTED'
    CHECK (adoption_status IN ('PENDING_REVIEW', 'ADOPTED', 'OVERRIDDEN', 'REJECTED')),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,
  CONSTRAINT uq_cm_tenant_control_override UNIQUE (tenant_id, master_control_id)
);

CREATE INDEX IF NOT EXISTS idx_cm_tco_tenant ON cm_tenant_control_overrides(tenant_id);
CREATE INDEX IF NOT EXISTS idx_cm_tco_divergence ON cm_tenant_control_overrides(tenant_id, divergence_flag);

DROP TRIGGER IF EXISTS trg_cm_tco_touch ON cm_tenant_control_overrides;
CREATE TRIGGER trg_cm_tco_touch BEFORE UPDATE ON cm_tenant_control_overrides
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- Immutable history of master version upgrade diffs and decisions
CREATE TABLE IF NOT EXISTS cm_tenant_control_version_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  override_id UUID NOT NULL REFERENCES cm_tenant_control_overrides(id) ON DELETE CASCADE,
  master_control_id UUID NOT NULL REFERENCES cm_common_control_objectives(id) ON DELETE RESTRICT,
  previous_version INT NOT NULL,
  new_version INT NOT NULL,
  diff_summary JSONB NOT NULL,
  decision VARCHAR(16) NOT NULL CHECK (decision IN ('ADOPTED', 'REJECTED', 'DEFERRED')),
  decided_by VARCHAR(255) NOT NULL,
  decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_cm_tcvh_tenant ON cm_tenant_control_version_history(tenant_id, override_id);

DROP TRIGGER IF EXISTS trg_cm_tcvh_append_only ON cm_tenant_control_version_history;
CREATE TRIGGER trg_cm_tcvh_append_only BEFORE UPDATE OR DELETE ON cm_tenant_control_version_history
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

-- ----------------------------------------------------------------------------
-- 6. CANONICAL EFFECTIVE MAPPINGS & READINESS VIEWS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE VIEW cm_effective_mappings_v AS
WITH resolved_mappings AS (
  SELECT
    m.id AS mapping_id,
    m.tenant_id,
    m.source_requirement_id,
    m.target_kind,
    m.target_cco_id,
    m.target_requirement_id,
    m.relationship,
    m.coverage_band,
    m.residual_gap,
    m.validation_status,
    m.proposed_by,
    m.validated_by,
    m.validated_at,
    CASE WHEN m.tenant_id IS NOT NULL THEN 'TENANT_OVERLAY' ELSE 'GLOBAL_MASTER' END AS scope_source,
    ROW_NUMBER() OVER (
      PARTITION BY COALESCE(m.tenant_id, '00000000-0000-0000-0000-000000000000'::uuid),
                   m.source_requirement_id,
                   COALESCE(m.target_cco_id, m.target_requirement_id)
      ORDER BY CASE WHEN m.tenant_id IS NOT NULL THEN 1 ELSE 2 END, m.created_at DESC
    ) AS precedence_rank
  FROM cm_requirement_mappings m
  WHERE m.superseded_by IS NULL
)
SELECT
  mapping_id,
  tenant_id,
  source_requirement_id,
  target_kind,
  target_cco_id,
  target_requirement_id,
  relationship,
  coverage_band,
  residual_gap,
  validation_status,
  proposed_by,
  validated_by,
  validated_at,
  scope_source
FROM resolved_mappings
WHERE precedence_rank = 1;

-- ----------------------------------------------------------------------------
-- 7. ROW-LEVEL SECURITY ENFORCEMENT (FORCE ROW LEVEL SECURITY)
-- ----------------------------------------------------------------------------

-- cm_business_activities: Global reference data (read by all, written only by platform admin)
ALTER TABLE cm_business_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE cm_business_activities FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS cm_ba_global_read ON cm_business_activities;
CREATE POLICY cm_ba_global_read ON cm_business_activities FOR SELECT USING (true);

DROP POLICY IF EXISTS cm_ba_global_write ON cm_business_activities;
CREATE POLICY cm_ba_global_write ON cm_business_activities FOR ALL
  USING (is_platform_admin()) WITH CHECK (is_platform_admin());

-- Tenant-specific tables: own tenant only, forced RLS
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['cm_tenant_control_overrides', 'cm_tenant_control_version_history'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_tenant_isolation ON %I', t);
    EXECUTE format('CREATE POLICY cm_tenant_isolation ON %I FOR ALL
      USING (tenant_id = get_current_tenant_id()) WITH CHECK (tenant_id = get_current_tenant_id())', t);
  END LOOP;
END $$;
