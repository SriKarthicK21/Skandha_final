-- ============================================================================
-- SKANDA TENANT ONBOARDING: ADDITIVE SCHEMA MIGRATION
-- Migration Identifier: 017_tenant_onboarding_foundation
-- Discovery Path: docs/skanda-onboarding/proposed-migrations/ (ISOLATED - NOT AUTO-APPLIED)
-- Engines: SQLite 3.35+ / PostgreSQL 15+
-- ============================================================================

-- 1. Onboarding Session Lifecycle Table
CREATE TABLE IF NOT EXISTS onb_sessions (
  id                          TEXT PRIMARY KEY,
  tenant_id                   TEXT NOT NULL,
  organization_id             TEXT NOT NULL,
  status                      TEXT NOT NULL DEFAULT 'NOT_STARTED', -- 'NOT_STARTED', 'IN_PROGRESS', 'ASSESSMENT_PENDING', 'REVIEW_REQUIRED', 'APPROVAL_PENDING', 'APPROVED', 'EXPIRED', 'ABANDONED'
  experience_mode             TEXT NOT NULL DEFAULT 'GUIDED',     -- 'GUIDED', 'PROFESSIONAL', 'CONSULTANT'
  current_stage               INTEGER NOT NULL DEFAULT 1,
  progress_percentage         INTEGER NOT NULL DEFAULT 0,
  row_version                 INTEGER NOT NULL DEFAULT 1,
  started_at                  TEXT NOT NULL,
  last_saved_at               TEXT NOT NULL,
  completed_at                TEXT,
  metadata_json               TEXT
);

CREATE INDEX IF NOT EXISTS idx_onb_sessions_tenant ON onb_sessions(tenant_id);
CREATE INDEX IF NOT EXISTS idx_onb_sessions_status ON onb_sessions(status);

-- 2. Declared Organization Profile Table
CREATE TABLE IF NOT EXISTS onb_org_profiles (
  id                          TEXT PRIMARY KEY,
  session_id                  TEXT NOT NULL REFERENCES onb_sessions(id) ON DELETE CASCADE,
  tenant_id                   TEXT NOT NULL,
  legal_name                  TEXT NOT NULL,
  trading_name                TEXT,
  registration_number         TEXT,
  industry_sector             TEXT NOT NULL,
  country_code                TEXT NOT NULL, -- ISO 3166-1 alpha-2
  region_code                 TEXT,
  address_line1               TEXT,
  city                        TEXT,
  postal_code                 TEXT,
  website_url                 TEXT,
  employee_count_tier         TEXT NOT NULL,
  exact_employee_count        INTEGER,
  primary_contact_name        TEXT NOT NULL,
  primary_contact_email       TEXT NOT NULL,
  primary_contact_phone       TEXT,
  ciso_name                   TEXT,
  ciso_email                  TEXT,
  dpo_name                    TEXT,
  dpo_email                   TEXT,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_onb_org_profiles_tenant ON onb_org_profiles(tenant_id);

-- 3. Immutable Profile Versions & Approval Snapshots
CREATE TABLE IF NOT EXISTS onb_profile_versions (
  id                          TEXT PRIMARY KEY,
  session_id                  TEXT NOT NULL REFERENCES onb_sessions(id) ON DELETE CASCADE,
  tenant_id                   TEXT NOT NULL,
  version_number              INTEGER NOT NULL,
  profile_snapshot_json       TEXT NOT NULL,
  diff_from_previous_json     TEXT,
  approval_basis              TEXT NOT NULL, -- 'single-person approval, no independent review' | 'independent review'
  approved_by_email           TEXT NOT NULL,
  approved_at                 TEXT NOT NULL,
  UNIQUE(session_id, version_number)
);

CREATE INDEX IF NOT EXISTS idx_onb_profile_versions_tenant ON onb_profile_versions(tenant_id);

-- 4. Dynamic Questionnaire Responses Table (Optimistic Locking & Staleness)
CREATE TABLE IF NOT EXISTS onb_responses (
  id                          TEXT PRIMARY KEY,
  session_id                  TEXT NOT NULL REFERENCES onb_sessions(id) ON DELETE CASCADE,
  tenant_id                   TEXT NOT NULL,
  stage_number                INTEGER NOT NULL,
  question_id                 TEXT NOT NULL,
  answer_type                 TEXT NOT NULL,
  response_value_json         TEXT NOT NULL,
  is_unknown                  INTEGER NOT NULL DEFAULT 0,        -- 1 if marked UNKNOWN
  is_not_applicable           INTEGER NOT NULL DEFAULT 0,        -- 1 if marked N/A
  provenance_source           TEXT NOT NULL DEFAULT 'USER_INPUT', -- 'USER_INPUT' | 'ADAPTED_UCME'
  actor_email                 TEXT NOT NULL,
  actor_role                  TEXT NOT NULL,
  row_version                 INTEGER NOT NULL DEFAULT 1,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  UNIQUE(session_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_onb_responses_tenant ON onb_responses(tenant_id);

-- 5. Idempotent Provisioning Jobs Ledger Table
CREATE TABLE IF NOT EXISTS onb_provisioning_jobs (
  id                          TEXT PRIMARY KEY,
  idempotency_key             TEXT NOT NULL UNIQUE,
  session_id                  TEXT NOT NULL REFERENCES onb_sessions(id),
  tenant_id                   TEXT NOT NULL,
  status                      TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'PROVISIONING', 'COMPLETED', 'FAILED', 'COMPENSATING'
  current_step                TEXT,
  step_state_json             TEXT NOT NULL DEFAULT '{}',
  result_summary_json         TEXT,
  error_message               TEXT,
  attempt_count               INTEGER NOT NULL DEFAULT 0,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  completed_at                TEXT
);

CREATE INDEX IF NOT EXISTS idx_onb_jobs_tenant ON onb_provisioning_jobs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_onb_jobs_status ON onb_provisioning_jobs(status);

-- 6. Tenant Module Activation Registry Table
CREATE TABLE IF NOT EXISTS tenant_module_activations (
  id                          TEXT PRIMARY KEY,
  tenant_id                   TEXT NOT NULL,
  module_id                   TEXT NOT NULL,
  is_activated                INTEGER NOT NULL DEFAULT 1,
  activated_at                TEXT NOT NULL,
  activated_by                TEXT NOT NULL,
  nav_placement               TEXT NOT NULL DEFAULT 'SIDEBAR', -- 'SIDEBAR' | 'EXPLORE_MORE'
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  UNIQUE(tenant_id, module_id)
);

CREATE INDEX IF NOT EXISTS idx_module_activations_tenant ON tenant_module_activations(tenant_id);

-- 7. Document Intake & Quarantine Ledger Table (ONB-3B)
CREATE TABLE IF NOT EXISTS onb_intake_documents (
  id                          TEXT PRIMARY KEY,
  session_id                  TEXT NOT NULL REFERENCES onb_sessions(id) ON DELETE CASCADE,
  tenant_id                   TEXT NOT NULL,
  file_name                   TEXT NOT NULL,
  file_size_bytes             INTEGER NOT NULL,
  claimed_mime_type           TEXT NOT NULL,
  detected_mime_type          TEXT NOT NULL,
  sha256_hash                 TEXT NOT NULL,
  quarantine_status           TEXT NOT NULL DEFAULT 'QUARANTINED', -- 'QUARANTINED', 'VERIFIED_CLEAN', 'REJECTED_SECURITY'
  antivirus_scan_status       TEXT NOT NULL DEFAULT 'PENDING',     -- 'PENDING', 'CLEAN', 'INFECTED'
  rejection_reason            TEXT,
  storage_quarantine_path     TEXT NOT NULL,
  uploaded_by                 TEXT NOT NULL,
  uploaded_at                 TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_onb_intake_tenant ON onb_intake_documents(tenant_id);
