-- ============================================================================
-- SKANDA UCME: MIGRATION 016 — LIBRARY AND IMPORT PIPELINE GOVERNANCE
-- Dual-Stack PostgreSQL & SQLite Native DDL
-- Author: Principal Enterprise Architect & Database Architect
-- Date: 2026-11-18
--
-- Adds:
-- 1. cm_activity_control_associations (Many-to-Many Activity-to-Control mapping)
-- 2. cm_import_jobs (12-state governed import pipeline with hash-bound four-eyes approval)
-- 3. Additive columns on cm_business_activities for Business Mode (6 questions) and operational DAG
-- 4. Additive columns on cm_common_control_objectives for assessment approach and provenance
-- ============================================================================

-- 1. Net-New Table: Activity-to-Control Associations (Many-to-Many Join Table)
CREATE TABLE IF NOT EXISTS cm_activity_control_associations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES cm_business_activities(id) ON DELETE CASCADE,
  control_id UUID NOT NULL REFERENCES cm_common_control_objectives(id) ON DELETE CASCADE,
  association_type VARCHAR(32) NOT NULL DEFAULT 'PRIMARY' CHECK (association_type IN ('PRIMARY', 'SUPPORTING')),
  rationale TEXT,
  is_mandatory BOOLEAN NOT NULL DEFAULT true,
  prerequisites JSONB NOT NULL DEFAULT '[]'::jsonb,
  validation_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_VALIDATION' CHECK (validation_status IN (
    'PENDING_VALIDATION',
    'RECOMMENDED',
    'REVIEWED',
    'VERIFIED'
  )),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_cm_activity_control UNIQUE (activity_id, control_id)
);

CREATE INDEX IF NOT EXISTS idx_cm_aca_activity ON cm_activity_control_associations (activity_id);
CREATE INDEX IF NOT EXISTS idx_cm_aca_control ON cm_activity_control_associations (control_id);

-- 2. Net-New Table: Governed Import Jobs & Batch Audit
CREATE TABLE IF NOT EXISTS cm_import_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope VARCHAR(16) NOT NULL CHECK (scope IN ('GLOBAL', 'TENANT')),
  tenant_id UUID REFERENCES tenants(id),
  target_entity VARCHAR(32) NOT NULL CHECK (target_entity IN (
    'BUSINESS_ACTIVITIES',
    'UNIFIED_CONTROLS',
    'ACTIVITY_ASSOCIATIONS',
    'FRAMEWORK_MAPPINGS',
    'FRAMEWORK_REQUIREMENTS'
  )),
  file_name VARCHAR(255) NOT NULL,
  file_size_bytes INT NOT NULL,
  content_hash VARCHAR(64) NOT NULL,
  target_catalogue_version VARCHAR(32),
  manifest_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  payload_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(32) NOT NULL DEFAULT 'Uploaded' CHECK (status IN (
    'Uploaded',
    'Validating',
    'Validated',
    'ValidationFailed',
    'PendingApproval',
    'Approved',
    'Rejected',
    'Expired',
    'Committing',
    'Committed',
    'Failed',
    'RolledBack'
  )),
  uploaded_by VARCHAR(128) NOT NULL,
  approved_by VARCHAR(128),
  approved_at TIMESTAMPTZ,
  approval_hash VARCHAR(64),
  approval_expires_at TIMESTAMPTZ,
  committed_at TIMESTAMPTZ,
  total_records INT NOT NULL DEFAULT 0,
  valid_records INT NOT NULL DEFAULT 0,
  error_records INT NOT NULL DEFAULT 0,
  errors_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  rollback_plan_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cm_import_scope_status ON cm_import_jobs (scope, status);
CREATE INDEX IF NOT EXISTS idx_cm_import_hash ON cm_import_jobs (content_hash);

-- 3. Additive Columns on cm_business_activities (Business Mode 6 Questions & DAG fields)
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS business_importance VARCHAR(32) DEFAULT 'MEDIUM' CHECK (business_importance IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW'));
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS suggested_frequency VARCHAR(64) DEFAULT 'PERIODIC_QUARTERLY';
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS prerequisites JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS dependencies JSONB DEFAULT '[]'::jsonb;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS suggested_evidence_types JSONB DEFAULT '[]'::jsonb;

-- Six Business-Mode Plain Language Questions
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS what_needs_to_be_done TEXT;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS why_it_matters TEXT;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS who_should_do_it TEXT;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS when_cadence TEXT;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS what_records_to_keep TEXT;
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS what_happens_if_not_done TEXT;

-- Provenance and Validation
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS data_class VARCHAR(32) DEFAULT 'SKANDA_AUTHORED';
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS authoring_method VARCHAR(64) DEFAULT 'AI_ASSISTED_ENGINEERING';
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS source_reference VARCHAR(255);
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS verification_status VARCHAR(32) DEFAULT 'PENDING_VALIDATION';
ALTER TABLE cm_business_activities ADD COLUMN IF NOT EXISTS import_batch_id UUID;

-- 4. Additive Columns on cm_common_control_objectives (Assessment Approach & Provenance)
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS suggested_assessment_approach TEXT;
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS data_class VARCHAR(32) DEFAULT 'SKANDA_AUTHORED';
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS authoring_method VARCHAR(64) DEFAULT 'AI_ASSISTED_ENGINEERING';
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS source_reference VARCHAR(255);
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS verification_status VARCHAR(32) DEFAULT 'PENDING_VALIDATION';
ALTER TABLE cm_common_control_objectives ADD COLUMN IF NOT EXISTS import_batch_id UUID;

-- 5. Row-Level Security for PostgreSQL Enterprise
ALTER TABLE cm_activity_control_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE cm_import_jobs ENABLE ROW LEVEL SECURITY;
