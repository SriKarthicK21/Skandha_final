-- ============================================================================
-- ROLLBACK MIGRATION 015: UNIFIED CONTROL MAPPING ENGINE FOUNDATION
-- Path: server/db/migrations/rollback/015_unified_control_mapping_foundation.down.sql
-- ============================================================================

-- 1. Drop Canonical View
DROP VIEW IF EXISTS cm_effective_mappings_v;

-- 2. Drop Tenant Inheritance Tables and Policies
DROP TABLE IF EXISTS cm_tenant_control_version_history CASCADE;
DROP TABLE IF EXISTS cm_tenant_control_overrides CASCADE;

-- 3. Revert Applicability Decision Constraints & Columns
ALTER TABLE cm_applicability_decisions DROP CONSTRAINT IF EXISTS ck_cm_conditional_applicability;
ALTER TABLE cm_applicability_decisions DROP CONSTRAINT IF EXISTS ck_cm_applicability_status_v2;
ALTER TABLE cm_applicability_decisions DROP COLUMN IF EXISTS conditions;

ALTER TABLE cm_applicability_decisions ADD CONSTRAINT ck_cm_applicability_status_v1
  CHECK (status IN ('NOT_ASSESSED', 'APPLICABLE', 'NOT_APPLICABLE_PENDING_APPROVAL', 'NOT_APPLICABLE'));

-- 4. Revert Mapping Partial Indexes & Relationship Constraints
DROP INDEX IF EXISTS uq_cm_map_global_target_cco;
DROP INDEX IF EXISTS uq_cm_map_global_target_req;
DROP INDEX IF EXISTS uq_cm_map_tenant_target_cco;
DROP INDEX IF EXISTS uq_cm_map_tenant_target_req;

ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS ck_cm_map_not_equivalent_reason_v2;
ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS ck_cm_map_direct_alignment_band_v2;
ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS ck_cm_map_equivalent_band_v2;
ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS ck_cm_map_related_zero_v2;
ALTER TABLE cm_requirement_mappings DROP CONSTRAINT IF EXISTS ck_cm_map_relationship_v2;

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_relationship_v1
  CHECK (relationship IN ('EQUIVALENT', 'PARTIAL_ALIGNMENT', 'RELATED', 'DEPENDENT', 'NOT_APPLICABLE'));

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_related_zero_v1
  CHECK (relationship NOT IN ('RELATED', 'DEPENDENT', 'NOT_APPLICABLE') OR coverage_band IS NULL);

ALTER TABLE cm_requirement_mappings ADD CONSTRAINT ck_cm_map_equivalent_band_v1
  CHECK (relationship <> 'EQUIVALENT' OR coverage_band IS NULL OR coverage_band = 100);

-- 5. Revert Unified Controls (cm_common_control_objectives) Columns & Indexes
DROP INDEX IF EXISTS uq_cm_cco_control_id;
DROP INDEX IF EXISTS idx_cm_cco_activity;

ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS superseded_by_control_id;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS is_retired;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS implementation_method;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS suggested_evidence_type;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS baseline_guidance;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS frequency;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS control_id;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS activity_id;

-- 6. Drop Business Activities Entity
DROP TABLE IF EXISTS cm_business_activities CASCADE;
