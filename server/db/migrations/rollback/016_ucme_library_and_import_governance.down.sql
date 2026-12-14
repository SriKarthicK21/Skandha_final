-- ============================================================================
-- SKANDA UCME: MIGRATION 016 ROLLBACK
-- ============================================================================

DROP TABLE IF EXISTS cm_activity_control_associations;
DROP TABLE IF EXISTS cm_import_jobs;

ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS business_importance;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS suggested_frequency;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS prerequisites;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS dependencies;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS suggested_evidence_types;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS what_needs_to_be_done;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS why_it_matters;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS who_should_do_it;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS when_cadence;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS what_records_to_keep;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS what_happens_if_not_done;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS data_class;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS authoring_method;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS source_reference;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS verification_status;
ALTER TABLE cm_business_activities DROP COLUMN IF EXISTS import_batch_id;

ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS suggested_assessment_approach;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS data_class;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS authoring_method;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS source_reference;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS verification_status;
ALTER TABLE cm_common_control_objectives DROP COLUMN IF EXISTS import_batch_id;
