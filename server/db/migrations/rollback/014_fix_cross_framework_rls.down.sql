-- ============================================================================
-- ROLLBACK FOR MIGRATION 014 — restores the 009 policies exactly as written
-- (including the app.current_tenant defect) and removes FORCE RLS.
-- Path: server/db/migrations/rollback/014_fix_cross_framework_rls.down.sql
-- ============================================================================
DO $$
DECLARE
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
    IF to_regclass('public.' || pairs[i][1]) IS NULL THEN CONTINUE; END IF;
    EXECUTE format('ALTER TABLE %I NO FORCE ROW LEVEL SECURITY', pairs[i][1]);
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I', pairs[i][2], pairs[i][1]);
    EXECUTE format('CREATE POLICY %I ON %I FOR ALL USING (tenant_id = current_setting(''app.current_tenant'', true))',
                   pairs[i][2], pairs[i][1]);
  END LOOP;
END $$;
