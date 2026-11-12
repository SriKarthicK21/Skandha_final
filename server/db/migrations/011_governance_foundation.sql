-- ============================================================================
-- SKANDA ENTERPRISE GRC: GOVERNANCE FOUNDATION MIGRATION (011)
-- Path: server/db/migrations/011_governance_foundation.sql
--
-- Standards:
--   - ISO/IEC 27001:2022 (Clause 6.1.3 SoA, Clause 9.3 MRM, Clause 10 CAPA)
--   - ISO 19011:2018 (Management System Auditing & Nonconformity Evaluation)
--
-- Tables:
--   1. soa_baselines - Cryptographically sealed SoA versions (SHA-256)
--   2. soa_baseline_controls - Control states frozen per baseline snapshot
--   3. soa_exclusion_approvals - Dual-custody exclusion requests & approvals
--   4. management_reviews - Clause 9.3 MRM sessions, minutes & digital seals
--   5. management_review_actions - MRM action items & governance assignments
--   6. capa_rca_records - Root Cause Analysis (5-Whys & Ishikawa Fishbone)
--   7. capa_effectiveness_evaluations - Clause 10.2(c) mandatory effectiveness checks
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. STATEMENT OF APPLICABILITY (SoA) BASELINES & CONTROLS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS soa_baselines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  version_label VARCHAR(32) NOT NULL, -- e.g. 'v1.0', 'v1.1', 'v2.0'
  title VARCHAR(255) NOT NULL,
  canonical_sha256 VARCHAR(64) NOT NULL, -- Deterministic UTF-8 canonical SHA-256
  published_by VARCHAR(255) NOT NULL,
  approver_ciso VARCHAR(255),
  approver_legal VARCHAR(255),
  approval_status VARCHAR(32) NOT NULL DEFAULT 'DRAFT', -- DRAFT, UNDER_REVIEW, APPROVED, FROZEN, SUPERSEDED
  total_controls INT NOT NULL DEFAULT 93,
  included_controls_count INT NOT NULL DEFAULT 93,
  excluded_controls_count INT NOT NULL DEFAULT 0,
  change_summary TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  frozen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_soa_version UNIQUE (tenant_id, version_label)
);

CREATE INDEX IF NOT EXISTS idx_soa_baselines_tenant ON soa_baselines(tenant_id);
CREATE INDEX IF NOT EXISTS idx_soa_baselines_status ON soa_baselines(tenant_id, approval_status);

CREATE TABLE IF NOT EXISTS soa_baseline_controls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  baseline_id UUID NOT NULL REFERENCES soa_baselines(id) ON DELETE CASCADE,
  tenant_id VARCHAR(96) NOT NULL,
  control_code VARCHAR(64) NOT NULL, -- e.g. 'A.5.15'
  title VARCHAR(500) NOT NULL,
  theme VARCHAR(64) NOT NULL, -- Organizational, People, Physical, Technological
  applicable BOOLEAN NOT NULL DEFAULT true,
  justification TEXT,
  implementation_status VARCHAR(64) NOT NULL DEFAULT 'Implemented',
  linked_risk_ids JSONB DEFAULT '[]'::jsonb,
  linked_evidence_ids JSONB DEFAULT '[]'::jsonb,
  exclusion_rationale_type VARCHAR(64), -- STATUTORY_EXEMPTION, NOT_APPLICABLE_TO_OPERATIONS, OUTSOURCED_NO_DIRECT_CONTROL, OTHER
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_baseline_control UNIQUE (baseline_id, control_code)
);

CREATE INDEX IF NOT EXISTS idx_soa_baseline_ctrl_baseline ON soa_baseline_controls(baseline_id);
CREATE INDEX IF NOT EXISTS idx_soa_baseline_ctrl_code ON soa_baseline_controls(control_code);

-- ----------------------------------------------------------------------------
-- 2. DUAL-CUSTODY EXCLUSION APPROVALS (Clause 6.1.3)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS soa_exclusion_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  control_code VARCHAR(64) NOT NULL,
  justification TEXT NOT NULL,
  exclusion_rationale_type VARCHAR(64) NOT NULL,
  requested_by VARCHAR(255) NOT NULL,
  requested_at TIMESTAMPTZ DEFAULT NOW(),
  ciso_approver VARCHAR(255),
  ciso_approved_at TIMESTAMPTZ,
  ciso_signature_hash VARCHAR(64),
  legal_approver VARCHAR(255),
  legal_approved_at TIMESTAMPTZ,
  legal_signature_hash VARCHAR(64),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_tenant_pending_exclusion UNIQUE (tenant_id, control_code, status)
);

CREATE INDEX IF NOT EXISTS idx_exclusion_approvals_tenant ON soa_exclusion_approvals(tenant_id, status);

-- ----------------------------------------------------------------------------
-- 3. MANAGEMENT REVIEW MEETINGS (Clause 9.3)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS management_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  meeting_title VARCHAR(500) NOT NULL,
  meeting_date DATE NOT NULL,
  chair_person VARCHAR(255) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'Scheduled', -- Scheduled, In Session, Minutes Approved, Signed Off
  attendees JSONB DEFAULT '[]'::jsonb,
  agenda_items JSONB DEFAULT '[]'::jsonb,
  decisions_and_improvements TEXT,
  resource_needs_allocated TEXT,
  conclusions TEXT,
  signoff_timestamp TIMESTAMPTZ,
  signoff_signatory VARCHAR(255),
  signoff_hash VARCHAR(64),
  quorum_met BOOLEAN DEFAULT true,
  live_metrics_snapshot JSONB DEFAULT '{}'::jsonb,
  version INT DEFAULT 1,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_management_reviews_tenant ON management_reviews(tenant_id);
CREATE INDEX IF NOT EXISTS idx_management_reviews_date ON management_reviews(tenant_id, meeting_date DESC);

CREATE TABLE IF NOT EXISTS management_review_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id UUID NOT NULL REFERENCES management_reviews(id) ON DELETE CASCADE,
  tenant_id VARCHAR(96) NOT NULL,
  action_text TEXT NOT NULL,
  owner VARCHAR(255) NOT NULL,
  due_date DATE NOT NULL,
  priority VARCHAR(32) DEFAULT 'High', -- High, Medium, Low
  status VARCHAR(32) DEFAULT 'Open', -- Open, In Progress, Completed, Escalated
  linked_task_id VARCHAR(64),
  completion_notes TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mrm_actions_review ON management_review_actions(review_id);
CREATE INDEX IF NOT EXISTS idx_mrm_actions_tenant ON management_review_actions(tenant_id, status);

-- ----------------------------------------------------------------------------
-- 4. CAPA ROOT CAUSE ANALYSIS & MANDATORY EFFECTIVENESS EVALUATIONS (Clause 10)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS capa_rca_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  finding_id VARCHAR(64) NOT NULL,
  method VARCHAR(32) NOT NULL, -- 5_WHYS, ISHIKAWA, HYBRID
  five_whys_steps JSONB DEFAULT '[]'::jsonb,
  ishikawa_categories JSONB DEFAULT '{}'::jsonb,
  root_cause_statement TEXT NOT NULL,
  contributing_factors TEXT,
  preventive_measures TEXT,
  conducted_by VARCHAR(255) NOT NULL,
  approved_by VARCHAR(255),
  conducted_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_capa_rca_finding ON capa_rca_records(tenant_id, finding_id);

CREATE TABLE IF NOT EXISTS capa_effectiveness_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id VARCHAR(96) NOT NULL,
  capa_id VARCHAR(64) NOT NULL,
  finding_id VARCHAR(64) NOT NULL,
  evaluated_by VARCHAR(255) NOT NULL,
  evaluation_date DATE NOT NULL,
  is_effective BOOLEAN NOT NULL,
  recurrence_observed BOOLEAN NOT NULL DEFAULT false,
  evidence_id VARCHAR(64),
  evaluation_notes TEXT NOT NULL,
  followup_required BOOLEAN DEFAULT false,
  followup_due_date DATE,
  reopened_capa_id VARCHAR(64),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_capa_effectiveness_capa ON capa_effectiveness_evaluations(tenant_id, capa_id);
