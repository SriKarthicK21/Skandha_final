-- ============================================================================
-- FIX ROW-LEVEL SECURITY FOR CROSS-FRAMEWORK TABLES (MIGRATION 014)
-- Path: server/db/migrations/014_fix_cross_framework_rls.sql
--
-- Closes CM-P0-04. Migration 009 compared tenant_id with
-- current_setting('app.current_tenant'), a variable the platform never sets
-- (server/lib/tenantGuard.ts sets app.tenant_id and app.current_tenant_id).
-- With RLS enabled every query returned zero rows; the tempting "fix" of
-- disabling RLS would have removed isolation. 009 also did not FORCE RLS
-- (so the table owner bypassed it) and had no WITH CHECK clause.
--
-- 009 keys these tables by tenants.tenant_code (text), so the policy reads the
-- text setting directly rather than the UUID helper from 002.
--
-- Rollback: server/db/migrations/rollback/014_fix_cross_framework_rls.down.sql
-- ============================================================================

DO $$
DECLARE
  t TEXT;
  p TEXT;
  pairs TEXT[][] := ARRAY[
    ARRAY['cross_framework_mappings',           'cfm_tenant_isolation'],
    ARRAY['governed_evidence_vault',            'gev_tenant_isolation'],
    ARRAY['evidence_qualification_evaluations', 'eqe_tenant_isolation'],
    ARRAY['independent_framework_assessments',  'ifa_tenant_isolation'],
    ARRAY['change_impact_reassessment_events',  'cire_tenant_isolation']
  ];
  i INT;
BEGIN
  FOR i IN 1 .. array_length(pairs, 1) LOOP
    t := pairs[i][1];
    p := pairs[i][2];
    IF to_regclass('public.' || t) IS NULL THEN
      RAISE NOTICE 'skipping %, table not present', t;
      CONTINUE;
    END IF;
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', p, t);
    EXECUTE format(
      'CREATE POLICY %I ON %I FOR ALL
         USING (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), ''''))
         WITH CHECK (tenant_id = NULLIF(current_setting(''app.current_tenant_id'', true), ''''))',
      p, t);
  END LOOP;
END $$;
