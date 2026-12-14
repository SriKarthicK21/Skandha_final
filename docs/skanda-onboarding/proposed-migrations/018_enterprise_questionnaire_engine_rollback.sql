-- ============================================================================
-- SKANDA ENTERPRISE ONBOARDING & ASSESSMENT ENGINE: MIGRATION 018 ROLLBACK
-- Path: docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine_rollback.sql
-- ============================================================================

DROP TABLE IF EXISTS onb_assessment_recommendations;
DROP TABLE IF EXISTS onb_assessment_results;
DROP TABLE IF EXISTS onb_assessment_snapshots;
DROP TABLE IF EXISTS onb_assessment_response_history;
DROP TABLE IF EXISTS onb_assessment_responses;
DROP TABLE IF EXISTS onb_assessment_sessions;
DROP TABLE IF EXISTS onb_question_definitions;
DROP TABLE IF EXISTS onb_questionnaire_versions;
DROP TABLE IF EXISTS onb_question_packs;
