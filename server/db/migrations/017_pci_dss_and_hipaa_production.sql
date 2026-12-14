-- ============================================================================
-- SKANDA ENTERPRISE GRC: PCI DSS v4.0.1 & HIPAA COMPLIANCE RLS SCHEMA (MIGRATION 017)
-- Path: server/db/migrations/017_pci_dss_and_hipaa_production.sql
--
-- Production PostgreSQL DDL with mandatory tenant Row-Level Security (RLS)
-- and covering indexes for multi-tenant isolation.
-- Rollback: server/db/migrations/rollback/017_pci_dss_and_hipaa_production.down.sql
-- ============================================================================

-- ── PCI DSS v4.0.1 Tables ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS pci_requirement_assessments (
  tenant_id TEXT NOT NULL,
  req_id TEXT NOT NULL,
  status TEXT NOT NULL,
  customized_rationale TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL DEFAULT '',
  evidence_ref TEXT NOT NULL DEFAULT '',
  last_reviewed_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, req_id)
);

CREATE TABLE IF NOT EXISTS pci_cde_scope_assets (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  asset_name TEXT NOT NULL,
  environment_zone TEXT NOT NULL,
  card_data_treatment TEXT NOT NULL,
  network_segment_vlan TEXT NOT NULL DEFAULT '',
  mfa_enforced_req842 BOOLEAN NOT NULL DEFAULT FALSE,
  encryption_at_rest_verified BOOLEAN NOT NULL DEFAULT FALSE,
  segmentation_verified BOOLEAN NOT NULL DEFAULT FALSE,
  owner TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS pci_asv_pentest_scans (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  scan_type TEXT NOT NULL,
  vendor_or_qsa TEXT NOT NULL,
  scan_date DATE NOT NULL,
  next_due_date DATE NOT NULL,
  open_cvss4_plus_vulns INTEGER NOT NULL DEFAULT 0,
  scan_result TEXT NOT NULL,
  attestation_ref TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS pci_targeted_risk_analyses (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  requirement_ref TEXT NOT NULL,
  control_activity TEXT NOT NULL,
  defined_frequency TEXT NOT NULL,
  likelihood INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
  risk_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  justification TEXT NOT NULL DEFAULT '',
  approved_by TEXT NOT NULL DEFAULT '',
  review_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS pci_saq_profiles (
  tenant_id TEXT PRIMARY KEY,
  entity_role TEXT NOT NULL,
  merchant_level TEXT NOT NULL,
  saq_type TEXT NOT NULL,
  acquirer_name TEXT NOT NULL DEFAULT '',
  qsa_firm TEXT NOT NULL DEFAULT '',
  annual_scope_confirmed_date DATE,
  target_aoc_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pci_tpsp_vendors (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  service_scope TEXT NOT NULL,
  epayments_handled BOOLEAN NOT NULL DEFAULT TRUE,
  aoc_status TEXT NOT NULL,
  aoc_verified_date DATE,
  aoc_expiry_date DATE,
  req1285_matrix_signed BOOLEAN NOT NULL DEFAULT FALSE,
  shared_responsibilities TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS pci_payment_scripts (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  page_path TEXT NOT NULL,
  script_url TEXT NOT NULL,
  provider_name TEXT NOT NULL DEFAULT '',
  business_justification TEXT NOT NULL,
  integrity_method TEXT NOT NULL,
  sri_digest_sha384 TEXT NOT NULL DEFAULT '',
  tamper_alert_active BOOLEAN NOT NULL DEFAULT FALSE,
  approval_status TEXT NOT NULL,
  authorized_by TEXT NOT NULL DEFAULT '',
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

-- ── HIPAA Tables ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS hipaa_safeguard_assessments (
  tenant_id TEXT NOT NULL,
  spec_id TEXT NOT NULL,
  status TEXT NOT NULL,
  addressable_rationale TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL DEFAULT '',
  evidence_ref TEXT NOT NULL DEFAULT '',
  last_reviewed_by TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, spec_id)
);

CREATE TABLE IF NOT EXISTS hipaa_ephi_risk_analyses (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  asset_system TEXT NOT NULL,
  ephi_repository TEXT NOT NULL,
  threat_vulnerability TEXT NOT NULL,
  existing_controls TEXT NOT NULL DEFAULT '',
  likelihood INTEGER NOT NULL CHECK (likelihood BETWEEN 1 AND 5),
  impact INTEGER NOT NULL CHECK (impact BETWEEN 1 AND 5),
  risk_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  mitigation_plan TEXT NOT NULL DEFAULT '',
  owner TEXT NOT NULL DEFAULT '',
  target_date TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'OPEN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS hipaa_baa_registers (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  vendor_name TEXT NOT NULL,
  service_scope TEXT NOT NULL,
  subcontractor_ephi BOOLEAN NOT NULL DEFAULT FALSE,
  agreement_status TEXT NOT NULL,
  executed_date DATE,
  renewal_date DATE,
  security_addendum_verified BOOLEAN NOT NULL DEFAULT FALSE,
  encryption_at_rest_verified BOOLEAN NOT NULL DEFAULT FALSE,
  breach_sla_hours INTEGER NOT NULL DEFAULT 72,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

CREATE TABLE IF NOT EXISTS hipaa_breach_incidents (
  tenant_id TEXT NOT NULL,
  id TEXT NOT NULL,
  incident_title TEXT NOT NULL,
  discovery_date DATE NOT NULL,
  affected_individuals_count INTEGER NOT NULL DEFAULT 0,
  ephi_involved_categories TEXT NOT NULL DEFAULT '',
  factor1_nature_probability TEXT NOT NULL DEFAULT '',
  factor2_unauthorized_recipient TEXT NOT NULL DEFAULT '',
  factor3_actually_viewed TEXT NOT NULL DEFAULT '',
  factor4_mitigation_extent TEXT NOT NULL DEFAULT '',
  low_probability_determination TEXT NOT NULL DEFAULT 'PENDING_ASSESSMENT',
  notification_deadline_60d DATE NOT NULL,
  hhs_ocr_tier TEXT NOT NULL,
  media_notice_required BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'TRIAGE',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, id)
);

-- ── Indexes ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_pci_req_tenant ON pci_requirement_assessments(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_pci_cde_tenant ON pci_cde_scope_assets(tenant_id, environment_zone);
CREATE INDEX IF NOT EXISTS idx_pci_scan_tenant ON pci_asv_pentest_scans(tenant_id, scan_type, scan_date);
CREATE INDEX IF NOT EXISTS idx_pci_tra_tenant ON pci_targeted_risk_analyses(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_pci_tpsp_tenant ON pci_tpsp_vendors(tenant_id, aoc_status);
CREATE INDEX IF NOT EXISTS idx_pci_script_tenant ON pci_payment_scripts(tenant_id, approval_status);

-- ── Mandatory Tenant Row-Level Security (RLS) ────────────────────────────────
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'pci_requirement_assessments',
    'pci_cde_scope_assets',
    'pci_asv_pentest_scans',
    'pci_targeted_risk_analyses',
    'pci_saq_profiles',
    'pci_tpsp_vendors',
    'pci_payment_scripts',
    'hipaa_safeguard_assessments',
    'hipaa_ephi_risk_analyses',
    'hipaa_baa_registers',
    'hipaa_breach_incidents'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I USING (tenant_id = current_setting(''app.current_tenant_id'', true)) WITH CHECK (tenant_id = current_setting(''app.current_tenant_id'', true))',
      tbl
    );
  END LOOP;
END $$;
