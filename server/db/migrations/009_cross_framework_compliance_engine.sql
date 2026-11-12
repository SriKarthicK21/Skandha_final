-- ============================================================================
-- SKANDA CROSS-FRAMEWORK INHERITED COMPLIANCE ENGINE (MIGRATION 009)
-- Path: server/db/migrations/009_cross_framework_compliance_engine.sql
--
-- Governing Frameworks:
--   1. ISO/IEC 27001:2022 (ISMS Clauses 4-10 & 93 Annex A Controls)
--   2. AICPA SOC 2 Type II (Trust Services Criteria 2017/2022 Points of Focus)
--   3. MAS TRM Guidelines 2021 (Monetary Authority of Singapore TRM & Notice 655)
--
-- Architectural Principles:
--   - Create Once, Comply with Many: Evidence reused via governed references, NOT duplicated files.
--   - Zero Artificial Equivalence: Similar titles do not imply compliance equivalence.
--   - 8-Dimension Qualification: Relevance, Scope, Assessment Period, Freshness, Completeness, Provenance, Testing, Human Review.
--   - Strict Tenant Isolation: RLS on tenant_id text session variable.
--   - Immutable Audit Trail & Cryptographic Verification.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. VERSIONED CONTROL MAPPINGS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS cross_framework_mappings (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  framework_code VARCHAR(64) NOT NULL CHECK (framework_code IN ('ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021')),
  framework_version VARCHAR(32) NOT NULL,
  requirement_id VARCHAR(64) NOT NULL,
  requirement_title VARCHAR(256) NOT NULL,
  organizational_control_id VARCHAR(64) NOT NULL,
  relationship_type VARCHAR(32) NOT NULL CHECK (relationship_type IN ('FULL', 'PARTIAL', 'SUPPORTING', 'NO_MAPPING')),
  mapping_version INTEGER NOT NULL DEFAULT 1,
  mapping_rationale TEXT NOT NULL,
  coverage_limitations TEXT,
  source_provenance VARCHAR(256) NOT NULL,
  verification_status VARCHAR(32) NOT NULL CHECK (verification_status IN ('VERIFIED', 'UNDER_REVIEW', 'PROPOSED', 'DEPRECATED')),
  reviewer VARCHAR(128) NOT NULL,
  approver VARCHAR(128) NOT NULL,
  effective_date TIMESTAMPTZ NOT NULL,
  last_review_date TIMESTAMPTZ NOT NULL,
  history JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cfm_tenant_framework ON cross_framework_mappings(tenant_id, framework_code);
CREATE INDEX IF NOT EXISTS idx_cfm_org_control ON cross_framework_mappings(tenant_id, organizational_control_id);

-- ----------------------------------------------------------------------------
-- 2. GOVERNED REUSABLE EVIDENCE VAULT TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS governed_evidence_vault (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  title VARCHAR(256) NOT NULL,
  description TEXT NOT NULL,
  source_system VARCHAR(128) NOT NULL,
  owner VARCHAR(128) NOT NULL,
  owner_role VARCHAR(128) NOT NULL,
  system_scope VARCHAR(256) NOT NULL,
  environment_scope VARCHAR(64) NOT NULL CHECK (environment_scope IN ('PRODUCTION', 'STAGING', 'HYBRID_MULTI_CLOUD', 'CORPORATE_IT')),
  assessment_period_start TIMESTAMPTZ NOT NULL,
  assessment_period_end TIMESTAMPTZ NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  sha256_hash VARCHAR(64) NOT NULL,
  storage_reference_uri TEXT NOT NULL,
  file_format VARCHAR(32) NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  freshness_status VARCHAR(32) NOT NULL CHECK (freshness_status IN ('FRESH', 'AGING', 'STALE', 'EXPIRED')),
  verification_status VARCHAR(32) NOT NULL CHECK (verification_status IN ('VERIFIED', 'AUDITOR_CONFIRMED', 'PENDING_VALIDATION', 'REJECTED', 'REVOKED')),
  provenance_trail JSONB NOT NULL DEFAULT '[]'::jsonb,
  linked_control_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_gev_tenant_freshness ON governed_evidence_vault(tenant_id, freshness_status);
CREATE INDEX IF NOT EXISTS idx_gev_tenant_verification ON governed_evidence_vault(tenant_id, verification_status);

-- ----------------------------------------------------------------------------
-- 3. 8-DIMENSION EVIDENCE QUALIFICATION EVALUATIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS evidence_qualification_evaluations (
  id VARCHAR(160) PRIMARY KEY, -- format: tenant:evidenceId:framework:reqId
  tenant_id VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  evidence_id VARCHAR(128) NOT NULL REFERENCES governed_evidence_vault(id) ON DELETE CASCADE,
  framework_code VARCHAR(64) NOT NULL CHECK (framework_code IN ('ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021')),
  requirement_id VARCHAR(64) NOT NULL,
  qualification_status VARCHAR(32) NOT NULL CHECK (qualification_status IN (
    'SUPPORTED',
    'PARTIALLY_SUPPORTED',
    'INSUFFICIENT_EVIDENCE',
    'MISSING_EVIDENCE',
    'STALE_EVIDENCE',
    'SCOPE_MISMATCH',
    'CONTRADICTORY_EVIDENCE',
    'PENDING_REVIEW',
    'NOT_ASSESSED'
  )),
  relevance_score NUMERIC(5,2) NOT NULL,
  dimension_results JSONB NOT NULL,
  qualification_rationale TEXT NOT NULL,
  residual_gap_analysis TEXT,
  additional_testing_required BOOLEAN NOT NULL DEFAULT FALSE,
  human_review_required BOOLEAN NOT NULL DEFAULT FALSE,
  assessed_by VARCHAR(128) NOT NULL,
  evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eqe_tenant_req ON evidence_qualification_evaluations(tenant_id, framework_code, requirement_id);

-- ----------------------------------------------------------------------------
-- 4. INDEPENDENT FRAMEWORK ASSESSMENTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS independent_framework_assessments (
  id VARCHAR(160) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  framework_code VARCHAR(64) NOT NULL CHECK (framework_code IN ('ISO_27001_2022', 'SOC_2_TYPE_2', 'MAS_TRM_2021')),
  framework_name VARCHAR(256) NOT NULL,
  evaluation_timestamp TIMESTAMPTZ NOT NULL,
  total_requirements INTEGER NOT NULL,
  supported_count INTEGER NOT NULL,
  partially_supported_count INTEGER NOT NULL,
  insufficient_count INTEGER NOT NULL,
  stale_count INTEGER NOT NULL,
  scope_mismatch_count INTEGER NOT NULL,
  missing_count INTEGER NOT NULL,
  compliance_readiness_score NUMERIC(5,2) NOT NULL,
  requirement_results JSONB NOT NULL,
  executive_insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ifa_tenant_fw ON independent_framework_assessments(tenant_id, framework_code);

-- ----------------------------------------------------------------------------
-- 5. CHANGE IMPACT REASSESSMENT EVENTS & AUDIT LOG TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS change_impact_reassessment_events (
  id VARCHAR(128) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  trigger_event VARCHAR(64) NOT NULL CHECK (trigger_event IN (
    'EVIDENCE_MODIFIED',
    'EVIDENCE_EXPIRED',
    'EVIDENCE_REVOKED',
    'CONTROL_CHANGED',
    'MAPPING_UPDATED',
    'SCOPE_UPDATED',
    'MANUAL_REASSESSMENT'
  )),
  trigger_target_id VARCHAR(128) NOT NULL,
  trigger_description TEXT NOT NULL,
  affected_controls JSONB NOT NULL DEFAULT '[]'::jsonb,
  affected_requirements JSONB NOT NULL DEFAULT '[]'::jsonb,
  status_transitions JSONB NOT NULL DEFAULT '[]'::jsonb,
  remediation_tasks_created JSONB NOT NULL DEFAULT '[]'::jsonb,
  cryptographic_seal VARCHAR(128) NOT NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cire_tenant_executed ON change_impact_reassessment_events(tenant_id, executed_at DESC);

-- ----------------------------------------------------------------------------
-- 6. ROW-LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE cross_framework_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE governed_evidence_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_qualification_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE independent_framework_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE change_impact_reassessment_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY cfm_tenant_isolation ON cross_framework_mappings
  FOR ALL USING (tenant_id = current_setting('app.current_tenant', true));

CREATE POLICY gev_tenant_isolation ON governed_evidence_vault
  FOR ALL USING (tenant_id = current_setting('app.current_tenant', true));

CREATE POLICY eqe_tenant_isolation ON evidence_qualification_evaluations
  FOR ALL USING (tenant_id = current_setting('app.current_tenant', true));

CREATE POLICY ifa_tenant_isolation ON independent_framework_assessments
  FOR ALL USING (tenant_id = current_setting('app.current_tenant', true));

CREATE POLICY cire_tenant_isolation ON change_impact_reassessment_events
  FOR ALL USING (tenant_id = current_setting('app.current_tenant', true));
