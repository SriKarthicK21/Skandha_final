-- ============================================================================
-- ROLLBACK FOR MIGRATION 013 (control mapping engine)
-- Path: server/db/migrations/rollback/013_control_mapping_engine.down.sql
--
-- Drops only the cm_* objects created by 013, in dependency order. Tables from
-- 001/002 (tenants, frameworks, tenant_control_implementations, evidence and
-- their policies/functions) are not touched.
--
-- WARNING: this deletes all data held in cm_* tables, including the
-- append-only audit log and frozen baselines. Export them first
-- (pg_dump -t 'cm_*') if the rollback happens after real use.
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS cm_audit_log CASCADE;
DROP TABLE IF EXISTS cm_audit_baselines CASCADE;
DROP TABLE IF EXISTS cm_soa_versions CASCADE;
DROP TABLE IF EXISTS cm_readiness_snapshots CASCADE;
DROP TABLE IF EXISTS cm_residual_gaps CASCADE;
DROP TABLE IF EXISTS cm_evidence_links CASCADE;
DROP TABLE IF EXISTS cm_assessments CASCADE;
DROP TABLE IF EXISTS cm_implementation_links CASCADE;
DROP TABLE IF EXISTS cm_applicability_decisions CASCADE;
DROP TABLE IF EXISTS cm_tenant_framework_selections CASCADE;
DROP TABLE IF EXISTS cm_mapping_reviews CASCADE;
DROP TABLE IF EXISTS cm_requirement_mappings CASCADE;
DROP TABLE IF EXISTS cm_common_control_objectives CASCADE;
DROP TABLE IF EXISTS cm_version_lineage CASCADE;
DROP TABLE IF EXISTS cm_requirements CASCADE;
DROP TABLE IF EXISTS cm_framework_versions CASCADE;
DROP TABLE IF EXISTS cm_content_provenance CASCADE;

DROP FUNCTION IF EXISTS cm_verify_audit_chain(UUID);
DROP FUNCTION IF EXISTS cm_audit_chain();
DROP FUNCTION IF EXISTS cm_audit_payload(cm_audit_log);
DROP FUNCTION IF EXISTS cm_assert_same_tenant();
DROP FUNCTION IF EXISTS cm_guard_mapping_insert();
DROP FUNCTION IF EXISTS cm_guard_mapping_transition();
DROP FUNCTION IF EXISTS cm_guard_version_activation();
DROP FUNCTION IF EXISTS cm_guard_requirement_freeze();
DROP FUNCTION IF EXISTS cm_touch_row();
DROP FUNCTION IF EXISTS cm_forbid_mutation();

DO $$
BEGIN
  IF to_regclass('public.schema_migrations') IS NOT NULL THEN
    DELETE FROM schema_migrations WHERE version IN ('013_control_mapping_engine', '013_control_mapping_engine.sql');
  END IF;
END $$;

COMMIT;
