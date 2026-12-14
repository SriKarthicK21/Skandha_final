-- SKANDA ZTNA — P1 item 7 (ADR-010) — rollback of the additive Decision Intelligence schema.
-- Applied ONLY to disposable databases during rehearsal. Drops the objects created by
-- server/repositories/ZtnaDecisionRepository.ts (DECISION_INTELLIGENCE_DDL). It does not
-- touch ztna_decisions rows. Run inside a transaction.
BEGIN IMMEDIATE;
DROP INDEX IF EXISTS idx_ztna_dreason_agg;
DROP INDEX IF EXISTS idx_ztna_decisions_risk;
DROP INDEX IF EXISTS idx_ztna_decisions_agg;
-- Virtual generated column (no stored data). Requires SQLite >= 3.35.
ALTER TABLE ztna_decisions DROP COLUMN di_identity_risk_level;
DROP TRIGGER IF EXISTS trg_ztna_dreplay_no_delete;
DROP TRIGGER IF EXISTS trg_ztna_dreplay_no_update;
DROP INDEX IF EXISTS idx_ztna_dreplay_decision;
DROP TABLE IF EXISTS ztna_decision_replays;
DROP TRIGGER IF EXISTS trg_ztna_dreason_no_delete;
DROP TRIGGER IF EXISTS trg_ztna_dreason_no_update;
DROP INDEX IF EXISTS idx_ztna_dreason_code;
DROP TABLE IF EXISTS ztna_decision_reasons;
DROP TRIGGER IF EXISTS trg_ztna_dexpl_no_delete;
DROP TRIGGER IF EXISTS trg_ztna_dexpl_no_update;
DROP INDEX IF EXISTS idx_ztna_dexpl_coverage;
DROP INDEX IF EXISTS idx_ztna_dexpl_decision;
DROP TABLE IF EXISTS ztna_decision_explanations;
DROP TRIGGER IF EXISTS trg_ztna_decisions_no_delete;
DROP TRIGGER IF EXISTS trg_ztna_decisions_no_update;
DROP INDEX IF EXISTS idx_ztna_decisions_policy;
DROP INDEX IF EXISTS idx_ztna_decisions_subject;
DROP INDEX IF EXISTS idx_ztna_decisions_app;
DROP INDEX IF EXISTS idx_ztna_decisions_outcome;
DROP INDEX IF EXISTS idx_ztna_decisions_keyset;
DROP INDEX IF EXISTS ux_ztna_decisions_tenant_id;
COMMIT;
