-- ============================================================================
-- SKANDA CONTROL MAPPING ENGINE (MIGRATION 013)
-- Path: server/db/migrations/013_control_mapping_engine.sql
--
-- Additive only. Creates the cm_* tables for the multi-framework control
-- mapping engine (docs/control-mapping/02-design-and-calculation-specification.md
-- §3). No existing table, column, constraint or policy is altered.
--
-- Depends on: 001_canonical_schema.sql (tenants, frameworks,
--             tenant_control_implementations, evidence)
--             002_rls_policies.sql (get_current_tenant_id(), is_platform_admin())
-- Rollback:   server/db/migrations/rollback/013_control_mapping_engine.down.sql
--
-- Layers
--   Global library (tenant_id absent or NULL): read by every session, written
--     only by a platform session (app.is_platform_admin = 'true').
--   Tenant scope: tenant_id = get_current_tenant_id() — the variable the
--     platform's tenant guard actually sets (app.current_tenant_id). There is
--     no platform-admin bypass on tenant data.
--   Immutable history: append-only tables guarded by triggers; the audit log
--     is hash-chained per tenant (and one chain for the global library).
--
-- Licensing: requirement rows hold identifiers, hierarchy, an optional short
-- neutral title and an optional SKANDA-authored summary. There is deliberately
-- no column for standard text; licensed text belongs in a tenant overlay with
-- a recorded licence basis (cm_content_provenance).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 0. HELPERS
-- ----------------------------------------------------------------------------

-- Rejects UPDATE and DELETE on append-only tables.
CREATE OR REPLACE FUNCTION cm_forbid_mutation() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'CM_APPEND_ONLY: % is append-only; % is not permitted', TG_TABLE_NAME, TG_OP
    USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql;

-- Keeps updated_at and row_version (optimistic concurrency) current.
CREATE OR REPLACE FUNCTION cm_touch_row() RETURNS trigger AS $$
BEGIN
  NEW.updated_at := NOW();
  NEW.row_version := OLD.row_version + 1;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ----------------------------------------------------------------------------
-- 1. GLOBAL LIBRARY
-- ----------------------------------------------------------------------------

-- Provenance and licence record per imported framework version.
CREATE TABLE IF NOT EXISTS cm_content_provenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_id UUID NOT NULL REFERENCES frameworks(id) ON DELETE RESTRICT,
  edition VARCHAR(64) NOT NULL,
  publisher VARCHAR(255) NOT NULL,
  source_reference TEXT NOT NULL,
  licence_basis VARCHAR(32) NOT NULL
    CHECK (licence_basis IN ('IDENTIFIERS_ONLY','PARAPHRASE_ONLY','LICENSED_TEXT','PUBLIC_LAW','OPEN_LICENCE')),
  permitted_scope TEXT NOT NULL,
  checksum_sha256 CHAR(64) NOT NULL CHECK (checksum_sha256 ~ '^[0-9a-f]{64}$'),
  imported_by VARCHAR(255) NOT NULL,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

CREATE TABLE IF NOT EXISTS cm_framework_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_id UUID NOT NULL REFERENCES frameworks(id) ON DELETE RESTRICT,
  version_label VARCHAR(64) NOT NULL,                  -- e.g. '2022', '2019', '2025'
  edition_date DATE,
  content_kind VARCHAR(32) NOT NULL
    CHECK (content_kind IN ('CERTIFIABLE_STANDARD','GUIDANCE','CRITERIA','FRAMEWORK','LAW_OR_REGULATION')),
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','ACTIVE','RETIRED')),
  provenance_id UUID REFERENCES cm_content_provenance(id) ON DELETE RESTRICT,
  expected_requirement_count INT CHECK (expected_requirement_count >= 0),
  expected_count_source TEXT,                          -- where the expected count comes from
  activated_by VARCHAR(255),
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,
  CONSTRAINT uq_cm_framework_version UNIQUE (framework_id, version_label),
  CONSTRAINT ck_cm_fv_active_has_provenance CHECK (
    status <> 'ACTIVE' OR (provenance_id IS NOT NULL AND expected_requirement_count IS NOT NULL
                           AND activated_by IS NOT NULL AND activated_at IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS cm_requirements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  framework_version_id UUID NOT NULL REFERENCES cm_framework_versions(id) ON DELETE RESTRICT,
  requirement_code VARCHAR(64) NOT NULL,               -- e.g. 'A.5.15', 'CC6.1', 'GV.OC-01'
  requirement_type VARCHAR(24) NOT NULL
    CHECK (requirement_type IN ('MANAGEMENT_SYSTEM','CONTROL','CRITERION','OUTCOME','LEGAL_OBLIGATION','GUIDANCE','GROUPING')),
  parent_requirement_id UUID REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  hierarchy_path VARCHAR(255) NOT NULL,                -- e.g. 'A/A.5/A.5.15'
  short_title VARCHAR(200),                            -- neutral, only where permitted
  skanda_summary TEXT,                                 -- SKANDA-authored paraphrase
  counts_toward_integrity BOOLEAN NOT NULL DEFAULT true, -- false for GROUPING rows
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cm_requirement UNIQUE (framework_version_id, requirement_code)
);
CREATE INDEX IF NOT EXISTS idx_cm_requirements_parent ON cm_requirements(parent_requirement_id);

-- Requirements of an ACTIVE or RETIRED version are frozen.
CREATE OR REPLACE FUNCTION cm_guard_requirement_freeze() RETURNS trigger AS $$
DECLARE v_status VARCHAR(16);
BEGIN
  SELECT status INTO v_status FROM cm_framework_versions
   WHERE id = COALESCE(NEW.framework_version_id, OLD.framework_version_id);
  IF v_status IN ('ACTIVE','RETIRED') THEN
    RAISE EXCEPTION 'CM_VERSION_FROZEN: requirements of a % framework version cannot be changed', v_status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_cm_requirements_freeze ON cm_requirements;
CREATE TRIGGER trg_cm_requirements_freeze BEFORE INSERT OR UPDATE OR DELETE ON cm_requirements
  FOR EACH ROW EXECUTE FUNCTION cm_guard_requirement_freeze();

-- Count-integrity gate: a version cannot become ACTIVE while the imported
-- count differs from the expected count recorded for it.
CREATE OR REPLACE FUNCTION cm_guard_version_activation() RETURNS trigger AS $$
DECLARE v_count INT;
BEGIN
  IF NEW.status = 'ACTIVE' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'ACTIVE') THEN
    SELECT COUNT(*) INTO v_count FROM cm_requirements
     WHERE framework_version_id = NEW.id AND counts_toward_integrity;
    IF v_count <> NEW.expected_requirement_count THEN
      RAISE EXCEPTION 'CM_COUNT_INTEGRITY: version % has % counted requirements, expected %',
        NEW.version_label, v_count, NEW.expected_requirement_count USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF TG_OP = 'UPDATE' AND OLD.status = 'RETIRED' AND NEW.status <> 'RETIRED' THEN
    RAISE EXCEPTION 'CM_VERSION_RETIRED: a retired version cannot be reactivated' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_cm_fv_activation ON cm_framework_versions;
CREATE TRIGGER trg_cm_fv_activation BEFORE INSERT OR UPDATE ON cm_framework_versions
  FOR EACH ROW EXECUTE FUNCTION cm_guard_version_activation();
DROP TRIGGER IF EXISTS trg_cm_fv_touch ON cm_framework_versions;
CREATE TRIGGER trg_cm_fv_touch BEFORE UPDATE ON cm_framework_versions
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- Version lineage (e.g. 27001:2013 -> 2022) is NOT a cross-framework mapping.
CREATE TABLE IF NOT EXISTS cm_version_lineage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_requirement_id UUID REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  to_requirement_id UUID REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  change_type VARCHAR(16) NOT NULL
    CHECK (change_type IN ('UNCHANGED','RENUMBERED','MODIFIED','MERGED','SPLIT','ADDED','REMOVED')),
  rationale TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_cm_lineage_ends CHECK (
    (change_type = 'ADDED'   AND from_requirement_id IS NULL AND to_requirement_id IS NOT NULL) OR
    (change_type = 'REMOVED' AND from_requirement_id IS NOT NULL AND to_requirement_id IS NULL) OR
    (change_type NOT IN ('ADDED','REMOVED') AND from_requirement_id IS NOT NULL AND to_requirement_id IS NOT NULL)
  )
);

-- Hub: canonical Common Control Objectives.
CREATE TABLE IF NOT EXISTS cm_common_control_objectives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cco_code VARCHAR(64) UNIQUE NOT NULL,                -- e.g. 'CCO-IAM-01'
  title VARCHAR(255) NOT NULL,
  objective TEXT NOT NULL,                             -- SKANDA-authored
  category VARCHAR(32) NOT NULL CHECK (category IN (
    'ORGANIZATIONAL','PEOPLE','PHYSICAL','TECHNOLOGICAL','GOVERNANCE',
    'RISK_MANAGEMENT','PRIVACY','AI_GOVERNANCE','BUSINESS_CONTINUITY')),
  domain VARCHAR(128),
  status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT','ACTIVE','RETIRED')),
  content_version INT NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1
);
DROP TRIGGER IF EXISTS trg_cm_cco_touch ON cm_common_control_objectives;
CREATE TRIGGER trg_cm_cco_touch BEFORE UPDATE ON cm_common_control_objectives
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- ----------------------------------------------------------------------------
-- 2. MAPPINGS (global library rows: tenant_id NULL; tenant overlays: tenant_id set)
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cm_requirement_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,  -- NULL = global library
  source_requirement_id UUID NOT NULL REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  target_kind VARCHAR(16) NOT NULL CHECK (target_kind IN ('CCO','REQUIREMENT')),
  target_cco_id UUID REFERENCES cm_common_control_objectives(id) ON DELETE RESTRICT,
  target_requirement_id UUID REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  relationship VARCHAR(24) NOT NULL
    CHECK (relationship IN ('EQUIVALENT','PARTIAL_ALIGNMENT','RELATED','DEPENDENT','NOT_APPLICABLE')),
  rationale TEXT NOT NULL CHECK (length(btrim(rationale)) > 0),
  coverage_band SMALLINT CHECK (coverage_band IN (25, 50, 75, 100)),
  coverage_method VARCHAR(32) NOT NULL DEFAULT 'NONE'
    CHECK (coverage_method IN ('NONE','REVIEWER_ATTESTED_BAND')),
  residual_gap TEXT,
  confidence NUMERIC(5,4) CHECK (confidence >= 0 AND confidence <= 1),
  confidence_method VARCHAR(32) CHECK (confidence_method IN ('CALIBRATED_GOLDEN_SET','REVIEWER_ATTESTED')),
  validation_status VARCHAR(16) NOT NULL DEFAULT 'PROPOSED'
    CHECK (validation_status IN ('SEEDED','PROPOSED','UNDER_REVIEW','VALIDATED','REJECTED','STALE')),
  source_kind VARCHAR(24) NOT NULL
    CHECK (source_kind IN ('PLATFORM_SEED','PUBLISHED_CROSSWALK','USER','AI_ASSISTANT')),
  source_reference TEXT,
  ai_model_version VARCHAR(128),
  ai_prompt_version VARCHAR(128),
  proposed_by VARCHAR(255) NOT NULL,
  proposed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  validated_by VARCHAR(255),
  validated_at TIMESTAMPTZ,
  rejection_reason TEXT,
  mapping_version INT NOT NULL DEFAULT 1,
  superseded_by UUID REFERENCES cm_requirement_mappings(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,

  -- exactly one target, matching target_kind; no self-mapping
  CONSTRAINT ck_cm_map_target CHECK (
    (target_kind = 'CCO' AND target_cco_id IS NOT NULL AND target_requirement_id IS NULL) OR
    (target_kind = 'REQUIREMENT' AND target_requirement_id IS NOT NULL AND target_cco_id IS NULL
       AND target_requirement_id <> source_requirement_id)
  ),
  -- relationship semantics
  CONSTRAINT ck_cm_map_related_zero CHECK (
    relationship NOT IN ('RELATED','DEPENDENT','NOT_APPLICABLE') OR coverage_band IS NULL),
  CONSTRAINT ck_cm_map_equivalent_band CHECK (
    relationship <> 'EQUIVALENT' OR coverage_band IS NULL OR coverage_band = 100),
  CONSTRAINT ck_cm_map_partial_band CHECK (
    relationship <> 'PARTIAL_ALIGNMENT' OR coverage_band IS NULL OR coverage_band IN (25, 50, 75)),
  CONSTRAINT ck_cm_map_band_method CHECK (
    (coverage_band IS NULL) = (coverage_method = 'NONE')),
  CONSTRAINT ck_cm_map_confidence_method CHECK (
    (confidence IS NULL) = (confidence_method IS NULL)),
  -- a validated partial alignment records what is NOT covered
  CONSTRAINT ck_cm_map_partial_gap CHECK (
    relationship <> 'PARTIAL_ALIGNMENT' OR validation_status <> 'VALIDATED'
    OR (coverage_band IS NOT NULL AND residual_gap IS NOT NULL AND length(btrim(residual_gap)) > 0)),
  -- four-eyes, human-only validation
  CONSTRAINT ck_cm_map_validation CHECK (
    validation_status <> 'VALIDATED' OR (
      validated_by IS NOT NULL AND validated_at IS NOT NULL
      AND validated_by <> proposed_by
      AND validated_by NOT LIKE 'ai:%')),
  CONSTRAINT ck_cm_map_rejection CHECK (
    validation_status <> 'REJECTED' OR (rejection_reason IS NOT NULL AND length(btrim(rejection_reason)) > 0)),
  CONSTRAINT ck_cm_map_ai_source CHECK (
    source_kind <> 'AI_ASSISTANT' OR (proposed_by LIKE 'ai:%' AND ai_model_version IS NOT NULL)),
  CONSTRAINT ck_cm_map_seed_status CHECK (
    source_kind NOT IN ('PLATFORM_SEED','PUBLISHED_CROSSWALK') OR validation_status <> 'PROPOSED')
);

-- One live mapping per scope, source and target.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_map_live ON cm_requirement_mappings (
  COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid),
  source_requirement_id, target_kind,
  COALESCE(target_cco_id, target_requirement_id)
) WHERE validation_status <> 'REJECTED' AND superseded_by IS NULL;
CREATE INDEX IF NOT EXISTS idx_cm_map_tenant_source ON cm_requirement_mappings(tenant_id, source_requirement_id);
CREATE INDEX IF NOT EXISTS idx_cm_map_target_req ON cm_requirement_mappings(target_requirement_id) WHERE target_requirement_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_cm_map_target_cco ON cm_requirement_mappings(target_cco_id) WHERE target_cco_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_cm_map_status ON cm_requirement_mappings(tenant_id, validation_status);

-- Transitions: SEEDED/PROPOSED -> UNDER_REVIEW -> VALIDATED|REJECTED;
-- VALIDATED -> STALE (version change) | REJECTED; STALE -> UNDER_REVIEW.
-- Validated content is immutable except for the status-only moves above.
CREATE OR REPLACE FUNCTION cm_guard_mapping_transition() RETURNS trigger AS $$
BEGIN
  IF OLD.validation_status = NEW.validation_status THEN
    IF OLD.validation_status IN ('VALIDATED','REJECTED') AND (
         NEW.relationship IS DISTINCT FROM OLD.relationship OR
         NEW.coverage_band IS DISTINCT FROM OLD.coverage_band OR
         NEW.residual_gap IS DISTINCT FROM OLD.residual_gap OR
         NEW.rationale IS DISTINCT FROM OLD.rationale OR
         NEW.source_requirement_id IS DISTINCT FROM OLD.source_requirement_id OR
         NEW.target_cco_id IS DISTINCT FROM OLD.target_cco_id OR
         NEW.target_requirement_id IS DISTINCT FROM OLD.target_requirement_id OR
         NEW.validated_by IS DISTINCT FROM OLD.validated_by) THEN
      RAISE EXCEPTION 'CM_MAPPING_IMMUTABLE: a % mapping cannot be edited; supersede it with a new version',
        OLD.validation_status USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF NOT (
       (OLD.validation_status IN ('SEEDED','PROPOSED') AND NEW.validation_status IN ('UNDER_REVIEW','REJECTED')) OR
       (OLD.validation_status = 'UNDER_REVIEW' AND NEW.validation_status IN ('VALIDATED','REJECTED','PROPOSED')) OR
       (OLD.validation_status = 'VALIDATED' AND NEW.validation_status IN ('STALE','REJECTED')) OR
       (OLD.validation_status = 'STALE' AND NEW.validation_status IN ('UNDER_REVIEW','REJECTED'))
     ) THEN
    RAISE EXCEPTION 'CM_INVALID_TRANSITION: % -> % is not permitted', OLD.validation_status, NEW.validation_status
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.validation_status = 'UNDER_REVIEW' AND OLD.validation_status = 'STALE' THEN
    NEW.validated_by := NULL;
    NEW.validated_at := NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_cm_map_transition ON cm_requirement_mappings;
CREATE TRIGGER trg_cm_map_transition BEFORE UPDATE ON cm_requirement_mappings
  FOR EACH ROW EXECUTE FUNCTION cm_guard_mapping_transition();
DROP TRIGGER IF EXISTS trg_cm_map_touch ON cm_requirement_mappings;
CREATE TRIGGER trg_cm_map_touch BEFORE UPDATE ON cm_requirement_mappings
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- New mappings never start VALIDATED: validation is a later, separate human act.
CREATE OR REPLACE FUNCTION cm_guard_mapping_insert() RETURNS trigger AS $$
BEGIN
  IF NEW.validation_status NOT IN ('SEEDED','PROPOSED') THEN
    RAISE EXCEPTION 'CM_INSERT_STATUS: a mapping is created as SEEDED or PROPOSED, not %', NEW.validation_status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_cm_map_insert ON cm_requirement_mappings;
CREATE TRIGGER trg_cm_map_insert BEFORE INSERT ON cm_requirement_mappings
  FOR EACH ROW EXECUTE FUNCTION cm_guard_mapping_insert();

-- Append-only approval record for every mapping state change.
CREATE TABLE IF NOT EXISTS cm_mapping_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,  -- NULL = global library
  mapping_id UUID NOT NULL REFERENCES cm_requirement_mappings(id) ON DELETE RESTRICT,
  action VARCHAR(16) NOT NULL
    CHECK (action IN ('PROPOSE','SUBMIT','VALIDATE','REJECT','MARK_STALE','REOPEN','SUPERSEDE')),
  from_status VARCHAR(16),
  to_status VARCHAR(16) NOT NULL,
  actor_id VARCHAR(255) NOT NULL,
  actor_role VARCHAR(64) NOT NULL,
  reason TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_cm_review_reason CHECK (action NOT IN ('REJECT','MARK_STALE') OR (reason IS NOT NULL AND length(btrim(reason)) > 0))
);
CREATE INDEX IF NOT EXISTS idx_cm_reviews_mapping ON cm_mapping_reviews(mapping_id, at);
DROP TRIGGER IF EXISTS trg_cm_reviews_append_only ON cm_mapping_reviews;
CREATE TRIGGER trg_cm_reviews_append_only BEFORE UPDATE OR DELETE ON cm_mapping_reviews
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

-- ----------------------------------------------------------------------------
-- 3. TENANT SCOPE
-- ----------------------------------------------------------------------------

-- Rejects a child row whose referenced tenant-scoped parent belongs to another
-- tenant. Arguments: parent table, parent id column on NEW (by name).
CREATE OR REPLACE FUNCTION cm_assert_same_tenant() RETURNS trigger AS $$
DECLARE
  v_parent_table TEXT := TG_ARGV[0];
  v_fk_column TEXT := TG_ARGV[1];
  v_parent_id UUID;
  v_parent_tenant UUID;
BEGIN
  EXECUTE format('SELECT ($1).%I', v_fk_column) INTO v_parent_id USING NEW;
  IF v_parent_id IS NULL THEN RETURN NEW; END IF;
  EXECUTE format('SELECT tenant_id FROM %I WHERE id = $1', v_parent_table) INTO v_parent_tenant USING v_parent_id;
  IF v_parent_tenant IS DISTINCT FROM NEW.tenant_id THEN
    RAISE EXCEPTION 'CM_TENANT_MISMATCH: %.% references a % row of another tenant', TG_TABLE_NAME, v_fk_column, v_parent_table
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TABLE IF NOT EXISTS cm_tenant_framework_selections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  framework_version_id UUID NOT NULL REFERENCES cm_framework_versions(id) ON DELETE RESTRICT,
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','REMOVED')),
  selected_by VARCHAR(255) NOT NULL,
  selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  removed_by VARCHAR(255),
  removed_at TIMESTAMPTZ,
  CONSTRAINT uq_cm_selection UNIQUE (tenant_id, framework_version_id),
  CONSTRAINT ck_cm_selection_removed CHECK (status <> 'REMOVED' OR (removed_by IS NOT NULL AND removed_at IS NOT NULL))
);

-- Applicability per (tenant, requirement). Not Applicable needs a justification,
-- a second-person approval and a review date before it leaves the denominator.
CREATE TABLE IF NOT EXISTS cm_applicability_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  requirement_id UUID NOT NULL REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  status VARCHAR(32) NOT NULL DEFAULT 'NOT_ASSESSED'
    CHECK (status IN ('NOT_ASSESSED','APPLICABLE','NOT_APPLICABLE_PENDING_APPROVAL','NOT_APPLICABLE')),
  justification TEXT,
  proposed_by VARCHAR(255) NOT NULL,
  proposed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_by VARCHAR(255),
  approved_at TIMESTAMPTZ,
  review_due_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,
  CONSTRAINT uq_cm_applicability UNIQUE (tenant_id, requirement_id),
  CONSTRAINT ck_cm_na_justified CHECK (
    status NOT IN ('NOT_APPLICABLE_PENDING_APPROVAL','NOT_APPLICABLE')
    OR (justification IS NOT NULL AND length(btrim(justification)) >= 20)),
  CONSTRAINT ck_cm_na_approved CHECK (
    status <> 'NOT_APPLICABLE' OR (
      approved_by IS NOT NULL AND approved_at IS NOT NULL AND review_due_on IS NOT NULL
      AND approved_by <> proposed_by))
);
DROP TRIGGER IF EXISTS trg_cm_applicability_touch ON cm_applicability_decisions;
CREATE TRIGGER trg_cm_applicability_touch BEFORE UPDATE ON cm_applicability_decisions
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- Shared implementation -> requirement links (one implementation, many requirements).
CREATE TABLE IF NOT EXISTS cm_implementation_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  implementation_id UUID NOT NULL REFERENCES tenant_control_implementations(id) ON DELETE CASCADE,
  requirement_id UUID NOT NULL REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  basis_mapping_id UUID REFERENCES cm_requirement_mappings(id) ON DELETE RESTRICT,
  linked_by VARCHAR(255) NOT NULL,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cm_impl_link UNIQUE (tenant_id, implementation_id, requirement_id)
);
CREATE INDEX IF NOT EXISTS idx_cm_impl_link_req ON cm_implementation_links(tenant_id, requirement_id);
DROP TRIGGER IF EXISTS trg_cm_impl_link_tenant ON cm_implementation_links;
CREATE TRIGGER trg_cm_impl_link_tenant BEFORE INSERT OR UPDATE ON cm_implementation_links
  FOR EACH ROW EXECUTE FUNCTION cm_assert_same_tenant('tenant_control_implementations', 'implementation_id');

-- Effectiveness assessments. Assessors are independent of the implementation owner.
CREATE TABLE IF NOT EXISTS cm_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  implementation_id UUID NOT NULL REFERENCES tenant_control_implementations(id) ON DELETE CASCADE,
  requirement_id UUID REFERENCES cm_requirements(id) ON DELETE RESTRICT,  -- framework context, optional
  effectiveness VARCHAR(24) NOT NULL
    CHECK (effectiveness IN ('NOT_ASSESSED','EFFECTIVE','NEEDS_IMPROVEMENT','INEFFECTIVE')),
  method VARCHAR(32) NOT NULL CHECK (method IN ('INSPECTION','INQUIRY','OBSERVATION','REPERFORMANCE','AUTOMATED_TEST')),
  implementation_owner VARCHAR(255) NOT NULL,
  assessed_by VARCHAR(255) NOT NULL,
  assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until DATE,
  notes TEXT,
  CONSTRAINT ck_cm_assessor_independent CHECK (assessed_by <> implementation_owner),
  CONSTRAINT ck_cm_assessor_human CHECK (assessed_by NOT LIKE 'ai:%')
);
CREATE INDEX IF NOT EXISTS idx_cm_assessments_impl ON cm_assessments(tenant_id, implementation_id, assessed_at DESC);
DROP TRIGGER IF EXISTS trg_cm_assessments_append_only ON cm_assessments;
CREATE TRIGGER trg_cm_assessments_append_only BEFORE UPDATE OR DELETE ON cm_assessments
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();
DROP TRIGGER IF EXISTS trg_cm_assessments_tenant ON cm_assessments;
CREATE TRIGGER trg_cm_assessments_tenant BEFORE INSERT ON cm_assessments
  FOR EACH ROW EXECUTE FUNCTION cm_assert_same_tenant('tenant_control_implementations', 'implementation_id');

-- Evidence -> requirement links, each with its own sufficiency judgement.
CREATE TABLE IF NOT EXISTS cm_evidence_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  evidence_id UUID NOT NULL REFERENCES evidence(id) ON DELETE RESTRICT,
  requirement_id UUID NOT NULL REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  implementation_id UUID REFERENCES tenant_control_implementations(id) ON DELETE CASCADE,
  relevance TEXT,
  sufficiency VARCHAR(16) NOT NULL DEFAULT 'NOT_REVIEWED'
    CHECK (sufficiency IN ('NOT_REVIEWED','SUFFICIENT','INSUFFICIENT')),
  reviewer_id VARCHAR(255),
  reviewed_at TIMESTAMPTZ,
  coverage_period_start DATE,
  coverage_period_end DATE,
  linked_by VARCHAR(255) NOT NULL,
  linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,
  CONSTRAINT ck_cm_evlink_reviewed CHECK (
    sufficiency = 'NOT_REVIEWED' OR (reviewer_id IS NOT NULL AND reviewed_at IS NOT NULL AND reviewer_id NOT LIKE 'ai:%')),
  CONSTRAINT ck_cm_evlink_period CHECK (
    coverage_period_start IS NULL OR coverage_period_end IS NULL OR coverage_period_start <= coverage_period_end)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_evidence_link ON cm_evidence_links (
  tenant_id, evidence_id, requirement_id,
  COALESCE(implementation_id, '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX IF NOT EXISTS idx_cm_evlink_req ON cm_evidence_links(tenant_id, requirement_id);
DROP TRIGGER IF EXISTS trg_cm_evlink_touch ON cm_evidence_links;
CREATE TRIGGER trg_cm_evlink_touch BEFORE UPDATE ON cm_evidence_links
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();
DROP TRIGGER IF EXISTS trg_cm_evlink_tenant_ev ON cm_evidence_links;
CREATE TRIGGER trg_cm_evlink_tenant_ev BEFORE INSERT OR UPDATE ON cm_evidence_links
  FOR EACH ROW EXECUTE FUNCTION cm_assert_same_tenant('evidence', 'evidence_id');
DROP TRIGGER IF EXISTS trg_cm_evlink_tenant_impl ON cm_evidence_links;
CREATE TRIGGER trg_cm_evlink_tenant_impl BEFORE INSERT OR UPDATE ON cm_evidence_links
  FOR EACH ROW EXECUTE FUNCTION cm_assert_same_tenant('tenant_control_implementations', 'implementation_id');

-- Residual gaps created from validated partial alignments.
CREATE TABLE IF NOT EXISTS cm_residual_gaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  requirement_id UUID NOT NULL REFERENCES cm_requirements(id) ON DELETE RESTRICT,
  mapping_id UUID NOT NULL REFERENCES cm_requirement_mappings(id) ON DELETE RESTRICT,
  description TEXT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','IN_REMEDIATION','CLOSED')),
  owner VARCHAR(255),
  closed_by VARCHAR(255),
  closed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  row_version INT NOT NULL DEFAULT 1,
  CONSTRAINT uq_cm_residual_gap UNIQUE (tenant_id, requirement_id, mapping_id),
  CONSTRAINT ck_cm_gap_closed CHECK (status <> 'CLOSED' OR (closed_by IS NOT NULL AND closed_at IS NOT NULL))
);
DROP TRIGGER IF EXISTS trg_cm_gap_touch ON cm_residual_gaps;
CREATE TRIGGER trg_cm_gap_touch BEFORE UPDATE ON cm_residual_gaps
  FOR EACH ROW EXECUTE FUNCTION cm_touch_row();

-- ----------------------------------------------------------------------------
-- 4. IMMUTABLE HISTORY
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS cm_readiness_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  framework_version_id UUID NOT NULL REFERENCES cm_framework_versions(id) ON DELETE RESTRICT,
  as_of TIMESTAMPTZ NOT NULL,
  engine_version VARCHAR(32) NOT NULL,
  calculation_spec_version VARCHAR(32) NOT NULL,
  denominator INT NOT NULL CHECK (denominator >= 0),
  credited NUMERIC(12,4) NOT NULL CHECK (credited >= 0),
  readiness_percent NUMERIC(5,2) CHECK (readiness_percent >= 0 AND readiness_percent <= 100),
  formula TEXT NOT NULL,
  counts JSONB NOT NULL DEFAULT '{}'::jsonb,
  deductions JSONB NOT NULL DEFAULT '[]'::jsonb,
  computed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ck_cm_snapshot_bounds CHECK (credited <= denominator),
  CONSTRAINT ck_cm_snapshot_null_when_empty CHECK ((denominator = 0) = (readiness_percent IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_cm_snapshots_lookup ON cm_readiness_snapshots(tenant_id, framework_version_id, as_of DESC);
DROP TRIGGER IF EXISTS trg_cm_snapshots_append_only ON cm_readiness_snapshots;
CREATE TRIGGER trg_cm_snapshots_append_only BEFORE UPDATE OR DELETE ON cm_readiness_snapshots
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

CREATE TABLE IF NOT EXISTS cm_soa_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  framework_version_id UUID NOT NULL REFERENCES cm_framework_versions(id) ON DELETE RESTRICT,
  soa_version INT NOT NULL CHECK (soa_version >= 1),
  payload JSONB NOT NULL,
  payload_sha256 CHAR(64) NOT NULL CHECK (payload_sha256 ~ '^[0-9a-f]{64}$'),
  prepared_by VARCHAR(255) NOT NULL,
  approved_by VARCHAR(255) NOT NULL,
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cm_soa_version UNIQUE (tenant_id, framework_version_id, soa_version),
  CONSTRAINT ck_cm_soa_four_eyes CHECK (approved_by <> prepared_by)
);
DROP TRIGGER IF EXISTS trg_cm_soa_append_only ON cm_soa_versions;
CREATE TRIGGER trg_cm_soa_append_only BEFORE UPDATE OR DELETE ON cm_soa_versions
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

CREATE TABLE IF NOT EXISTS cm_audit_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  label VARCHAR(255) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  framework_version_ids UUID[] NOT NULL,
  payload JSONB NOT NULL,
  payload_sha256 CHAR(64) NOT NULL CHECK (payload_sha256 ~ '^[0-9a-f]{64}$'),
  frozen_by VARCHAR(255) NOT NULL,
  frozen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cm_baseline_label UNIQUE (tenant_id, label),
  CONSTRAINT ck_cm_baseline_period CHECK (period_start <= period_end)
);
DROP TRIGGER IF EXISTS trg_cm_baselines_append_only ON cm_audit_baselines;
CREATE TRIGGER trg_cm_baselines_append_only BEFORE UPDATE OR DELETE ON cm_audit_baselines
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

-- Hash-chained, append-only audit log. One chain per tenant; tenant_id NULL is
-- the global-library chain. seq, prev_hash and hash are always set by the
-- trigger, never by the caller.
CREATE TABLE IF NOT EXISTS cm_audit_log (
  id BIGSERIAL PRIMARY KEY,
  tenant_id UUID REFERENCES tenants(id) ON DELETE RESTRICT,
  seq BIGINT NOT NULL,
  actor_id VARCHAR(255) NOT NULL,
  actor_role VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id VARCHAR(64) NOT NULL,
  before_state JSONB,
  after_state JSONB,
  correlation_id VARCHAR(64),
  at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  prev_hash CHAR(64) NOT NULL,
  hash CHAR(64) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cm_audit_chain ON cm_audit_log (
  COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid), seq);

CREATE OR REPLACE FUNCTION cm_audit_payload(r cm_audit_log) RETURNS TEXT AS $$
  SELECT concat_ws('|',
    COALESCE(r.tenant_id::text, 'GLOBAL'), r.seq::text, r.actor_id, r.actor_role, r.action,
    r.entity_type, r.entity_id, COALESCE(r.before_state::text, ''), COALESCE(r.after_state::text, ''),
    COALESCE(r.correlation_id, ''), to_char(r.at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    r.prev_hash);
$$ LANGUAGE sql IMMUTABLE;

CREATE OR REPLACE FUNCTION cm_audit_chain() RETURNS trigger AS $$
DECLARE
  v_chain UUID := COALESCE(NEW.tenant_id, '00000000-0000-0000-0000-000000000000'::uuid);
  v_last cm_audit_log%ROWTYPE;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('cm_audit_log:' || v_chain::text, 0));
  SELECT * INTO v_last FROM cm_audit_log
   WHERE COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_chain
   ORDER BY seq DESC LIMIT 1;
  IF v_last.id IS NULL THEN
    NEW.seq := 1;
    NEW.prev_hash := repeat('0', 64);
  ELSE
    NEW.seq := v_last.seq + 1;
    NEW.prev_hash := v_last.hash;
  END IF;
  NEW.at := clock_timestamp();
  NEW.hash := encode(digest(cm_audit_payload(NEW), 'sha256'), 'hex');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DROP TRIGGER IF EXISTS trg_cm_audit_chain ON cm_audit_log;
CREATE TRIGGER trg_cm_audit_chain BEFORE INSERT ON cm_audit_log
  FOR EACH ROW EXECUTE FUNCTION cm_audit_chain();
DROP TRIGGER IF EXISTS trg_cm_audit_append_only ON cm_audit_log;
CREATE TRIGGER trg_cm_audit_append_only BEFORE UPDATE OR DELETE ON cm_audit_log
  FOR EACH ROW EXECUTE FUNCTION cm_forbid_mutation();

-- Returns the first broken link in a chain, or no rows when the chain is intact.
CREATE OR REPLACE FUNCTION cm_verify_audit_chain(p_tenant UUID)
RETURNS TABLE (broken_seq BIGINT, problem TEXT) AS $$
DECLARE
  r cm_audit_log%ROWTYPE;
  v_prev CHAR(64) := repeat('0', 64);
  v_expected_seq BIGINT := 1;
BEGIN
  FOR r IN SELECT * FROM cm_audit_log
            WHERE tenant_id IS NOT DISTINCT FROM p_tenant ORDER BY seq LOOP
    IF r.seq <> v_expected_seq THEN
      broken_seq := r.seq; problem := 'sequence gap'; RETURN NEXT; RETURN;
    END IF;
    IF r.prev_hash <> v_prev THEN
      broken_seq := r.seq; problem := 'prev_hash does not match previous entry'; RETURN NEXT; RETURN;
    END IF;
    IF r.hash <> encode(digest(cm_audit_payload(r), 'sha256'), 'hex') THEN
      broken_seq := r.seq; problem := 'hash does not match entry content'; RETURN NEXT; RETURN;
    END IF;
    v_prev := r.hash;
    v_expected_seq := v_expected_seq + 1;
  END LOOP;
END;
$$ LANGUAGE plpgsql STABLE;

-- ----------------------------------------------------------------------------
-- 5. ROW-LEVEL SECURITY
--    Uses get_current_tenant_id() / is_platform_admin() from migration 002,
--    i.e. app.current_tenant_id — the variable the tenant guard sets.
-- ----------------------------------------------------------------------------

-- Global library tables: everyone reads, only a platform session writes.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['cm_content_provenance','cm_framework_versions','cm_requirements',
                           'cm_version_lineage','cm_common_control_objectives'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_global_read ON %I', t);
    EXECUTE format('CREATE POLICY cm_global_read ON %I FOR SELECT USING (true)', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_global_write ON %I', t);
    EXECUTE format('CREATE POLICY cm_global_write ON %I FOR ALL USING (is_platform_admin()) WITH CHECK (is_platform_admin())', t);
  END LOOP;
END $$;

-- Mixed tables (global rows + tenant overlays).
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['cm_requirement_mappings','cm_mapping_reviews','cm_audit_log'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_mixed_read ON %I', t);
    EXECUTE format('CREATE POLICY cm_mixed_read ON %I FOR SELECT USING (
      tenant_id IS NULL OR tenant_id = get_current_tenant_id())', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_mixed_write ON %I', t);
    EXECUTE format('CREATE POLICY cm_mixed_write ON %I FOR ALL USING (
      (tenant_id IS NULL AND is_platform_admin()) OR (tenant_id IS NOT NULL AND tenant_id = get_current_tenant_id()))
      WITH CHECK (
      (tenant_id IS NULL AND is_platform_admin()) OR (tenant_id IS NOT NULL AND tenant_id = get_current_tenant_id()))', t);
  END LOOP;
END $$;

-- Tenant tables: own tenant only, no platform bypass.
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['cm_tenant_framework_selections','cm_applicability_decisions','cm_implementation_links',
                           'cm_assessments','cm_evidence_links','cm_residual_gaps','cm_readiness_snapshots',
                           'cm_soa_versions','cm_audit_baselines'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS cm_tenant_isolation ON %I', t);
    EXECUTE format('CREATE POLICY cm_tenant_isolation ON %I FOR ALL
      USING (tenant_id = get_current_tenant_id()) WITH CHECK (tenant_id = get_current_tenant_id())', t);
  END LOOP;
END $$;
