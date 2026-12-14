-- ============================================================================
-- SKANDA ENTERPRISE ONBOARDING & ASSESSMENT ENGINE: MIGRATION 018
-- Path: docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql
--
-- PROPOSED ADDITIVE MIGRATION (NOT applied to authoritative database).
-- Rehearsed exclusively on isolated disposable databases outside the repository.
-- Introduces relational stores for questionnaire packs, versioned definitions,
-- scoped assessment sessions, append-only response revisions, immutable snapshots,
-- and separated scoring results.
-- ============================================================================

-- 1. Question Packs
CREATE TABLE IF NOT EXISTS onb_question_packs (
  pack_id TEXT PRIMARY KEY,
  industry TEXT,
  framework TEXT,
  title TEXT NOT NULL,
  description TEXT,
  author_type TEXT NOT NULL DEFAULT 'AI_AUTHORED', -- 'AI_AUTHORED' | 'HUMAN_AUTHORED'
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

-- 2. Questionnaire Versions (Immutable once published)
CREATE TABLE IF NOT EXISTS onb_questionnaire_versions (
  id TEXT PRIMARY KEY,
  pack_id TEXT NOT NULL REFERENCES onb_question_packs(pack_id) ON DELETE RESTRICT,
  version TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT', -- DRAFT, UNDER_REVIEW, APPROVED, PUBLISHED, DEPRECATED, ARCHIVED
  review_status TEXT NOT NULL DEFAULT 'UNREVIEWED', -- UNREVIEWED, UNDER_REVIEW, REVIEWED
  content_hash TEXT, -- Canonical SHA-256 digest at publication
  stages_json TEXT NOT NULL DEFAULT '[]',
  author_id TEXT NOT NULL,
  reviewer_id TEXT,
  publisher_id TEXT,
  rejection_reason TEXT,
  review_checklist_json TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
  CONSTRAINT uq_pack_version UNIQUE (pack_id, version)
);

CREATE INDEX IF NOT EXISTS idx_onb_qversions_pack ON onb_questionnaire_versions(pack_id, status);

-- 3. Question Definitions
CREATE TABLE IF NOT EXISTS onb_question_definitions (
  id TEXT PRIMARY KEY,
  version_id TEXT NOT NULL REFERENCES onb_questionnaire_versions(id) ON DELETE CASCADE,
  question_key TEXT, -- Stable canonical key across packs (e.g. 'sec.auth.mfa_enforced')
  stage INTEGER NOT NULL,
  section TEXT NOT NULL,
  text_key TEXT NOT NULL,
  plain_wording TEXT,
  professional_wording TEXT,
  why_ask TEXT,
  answer_type TEXT NOT NULL,
  required INTEGER NOT NULL DEFAULT 0,
  options_json TEXT,
  condition_json TEXT,
  scoring_json TEXT,
  mappings_json TEXT,
  named_validator TEXT DEFAULT 'NONE',
  review_after_days INTEGER DEFAULT 365,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_qdefs_version ON onb_question_definitions(version_id, stage, display_order);
CREATE INDEX IF NOT EXISTS idx_onb_qdefs_canonical ON onb_question_definitions(question_key);

-- 4. Assessment Sessions (Scoped per tenant, business unit, country)
CREATE TABLE IF NOT EXISTS onb_assessment_sessions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  version_id TEXT NOT NULL REFERENCES onb_questionnaire_versions(id) ON DELETE RESTRICT,
  scope_org_unit TEXT,
  scope_business_unit TEXT,
  scope_country TEXT,
  status TEXT NOT NULL DEFAULT 'IN_PROGRESS', -- IN_PROGRESS, SUBMITTED, ABANDONED
  experience_mode TEXT NOT NULL DEFAULT 'BEGINNER', -- BEGINNER, PROFESSIONAL
  row_version INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 1,
  created_by TEXT NOT NULL,
  submitted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_asess_tenant ON onb_assessment_sessions(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_onb_asess_scope ON onb_assessment_sessions(tenant_id, scope_business_unit, scope_country);

-- 5. Assessment Responses (Active answer store with branch states)
CREATE TABLE IF NOT EXISTS onb_assessment_responses (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES onb_assessment_sessions(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  question_key TEXT,
  value_json TEXT,
  state TEXT NOT NULL DEFAULT 'ANSWERED', -- ANSWERED, NOT_SURE, DECLINED, INACTIVE
  provenance TEXT NOT NULL DEFAULT 'CUSTOMER_DECLARED', -- CUSTOMER_DECLARED, CUSTOMER_CONFIRMED, SYSTEM_DERIVED, REUSED_FROM_PRIOR_ANSWER
  provenance_source TEXT,
  inactivated_at TEXT,
  inactivated_reason TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc')),
  CONSTRAINT uq_session_question UNIQUE (session_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_onb_aresponses_tenant ON onb_assessment_responses(tenant_id, question_key, state);

-- 6. Assessment Response History (Append-only audit trail of changes)
CREATE TABLE IF NOT EXISTS onb_assessment_response_history (
  history_id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  value_json TEXT,
  state TEXT NOT NULL,
  provenance TEXT NOT NULL,
  changed_by TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_aresp_hist ON onb_assessment_response_history(session_id, question_id, revision);

-- 7. Assessment Snapshots (Immutable upon submission)
CREATE TABLE IF NOT EXISTS onb_assessment_snapshots (
  snapshot_hash TEXT PRIMARY KEY, -- SHA-256 of canonical snapshot payload
  session_id TEXT NOT NULL REFERENCES onb_assessment_sessions(id) ON DELETE RESTRICT,
  tenant_id TEXT NOT NULL,
  version_id TEXT NOT NULL,
  snapshot_payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_asnaps_session ON onb_assessment_snapshots(session_id);

-- 8. Assessment Results (Separated 5 concepts, immutable)
CREATE TABLE IF NOT EXISTS onb_assessment_results (
  id TEXT PRIMARY KEY,
  snapshot_hash TEXT NOT NULL REFERENCES onb_assessment_snapshots(snapshot_hash) ON DELETE RESTRICT,
  session_id TEXT NOT NULL REFERENCES onb_assessment_sessions(id) ON DELETE RESTRICT,
  tenant_id TEXT NOT NULL,
  scoring_model_version TEXT NOT NULL,
  engine_version TEXT NOT NULL,
  completion_percentage REAL NOT NULL,
  answered_count INTEGER NOT NULL,
  total_applicable INTEGER NOT NULL,
  maturity_status TEXT NOT NULL, -- 'CALCULATED' | 'AWAITING_APPROVAL' (DEC-02)
  average_maturity_level REAL, -- NULL if AWAITING_APPROVAL
  practice_distribution_json TEXT NOT NULL,
  control_effectiveness TEXT NOT NULL DEFAULT 'NOT_ASSESSED',
  compliance_status TEXT NOT NULL DEFAULT 'NOT_ASSESSED',
  evaluated_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_aresults_tenant ON onb_assessment_results(tenant_id, session_id);

-- 9. Assessment Recommendations (Traceable rules)
CREATE TABLE IF NOT EXISTS onb_assessment_recommendations (
  id TEXT PRIMARY KEY,
  result_id TEXT NOT NULL REFERENCES onb_assessment_results(id) ON DELETE CASCADE,
  rule_id TEXT NOT NULL,
  category TEXT NOT NULL,
  prompt TEXT NOT NULL,
  triggered_question_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now', 'utc'))
);

CREATE INDEX IF NOT EXISTS idx_onb_arecomms_result ON onb_assessment_recommendations(result_id);
