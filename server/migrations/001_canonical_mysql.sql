-- ============================================================================
-- SKANDA ENTERPRISE GRC: MYSQL CANONICAL SCHEMA
-- File: server/migrations/001_canonical_mysql.sql
-- Database: skanda_grc
-- Version: 001_canonical_mysql
-- ============================================================================

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS skanda_grc
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE skanda_grc;

-- -----------------------------------------------------
-- schema_migrations table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------
-- tenants table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  tenant_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  contact_email TEXT NOT NULL,
  industry_type TEXT NOT NULL,
  country TEXT NOT NULL,
  subscription_tier TEXT DEFAULT 'ENTERPRISE',
  is_active INTEGER DEFAULT 1,
  settings JSON DEFAULT '{}',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for tenants
CREATE INDEX IF NOT EXISTS idx_tenants_tenant_code ON tenants(tenant_code);
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);
CREATE INDEX IF NOT EXISTS idx_tenants_is_active ON tenants(is_active);

-- -----------------------------------------------------
-- organizations table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS organizations (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  org_code TEXT NOT NULL,
  legal_name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  country TEXT NOT NULL,
  industry TEXT NOT NULL,
  scope_statement TEXT NOT NULL,
  status TEXT DEFAULT 'ACTIVE',
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL,
  UNIQUE KEY uq_tenant_org (tenant_id, org_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for organizations
CREATE INDEX IF NOT EXISTS idx_organizations_tenant ON organizations(tenant_id);

-- -----------------------------------------------------
-- assets table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  organization_id TEXT,
  asset_tag TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  criticality TEXT NOT NULL,
  owner TEXT NOT NULL,
  classification TEXT NOT NULL,
  status TEXT DEFAULT 'ACTIVE',
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for assets
CREATE INDEX IF NOT EXISTS idx_assets_tenant ON assets(tenant_id);
CREATE INDEX IF NOT EXISTS idx_assets_organization ON assets(organization_id);

-- -----------------------------------------------------
-- risks table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS risks (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  organization_id TEXT,
  risk_code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  likelihood INTEGER NOT NULL,
  impact INTEGER NOT NULL,
  inherent_score INTEGER NOT NULL,
  residual_score INTEGER,
  status TEXT NOT NULL,
  treatment TEXT,
  treatment_plan TEXT,
  owner TEXT,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for risks
CREATE INDEX IF NOT EXISTS idx_risks_tenant ON risks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_risks_score ON risks(inherent_score DESC);

-- -----------------------------------------------------
-- controls table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS controls (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  control_code TEXT NOT NULL,
  standard TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL,
  effectiveness TEXT NOT NULL,
  implementation_status TEXT NOT NULL,
  owner TEXT,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tenant_control (tenant_id, control_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for controls
CREATE INDEX IF NOT EXISTS idx_controls_tenant ON controls(tenant_id);

-- -----------------------------------------------------
-- evidence table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS evidence (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  control_id TEXT,
  control_code TEXT,
  title TEXT NOT NULL,
  file_name TEXT,
  file_path TEXT,
  sha256_hash CHAR(64) NOT NULL DEFAULT 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
  status TEXT NOT NULL DEFAULT 'Verified',
  reviewed_by TEXT,
  reviewer_notes TEXT,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for evidence
CREATE INDEX IF NOT EXISTS idx_evidence_tenant ON evidence(tenant_id);
CREATE INDEX IF NOT EXISTS idx_evidence_control ON evidence(control_id);

-- -----------------------------------------------------
-- findings table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS findings (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  finding_code TEXT NOT NULL,
  title TEXT NOT NULL,
  severity TEXT NOT NULL,
  category TEXT,
  status TEXT NOT NULL,
  root_cause TEXT,
  remediation_plan TEXT,
  due_date TIMESTAMP NULL,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for findings
CREATE INDEX IF NOT EXISTS idx_findings_tenant ON findings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings(severity);

-- -----------------------------------------------------
-- security_exceptions table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS security_exceptions (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  exception_code TEXT NOT NULL,
  title TEXT NOT NULL,
  reason TEXT NOT NULL,
  compensating_controls TEXT,
  approved_by TEXT,
  expiry_date TIMESTAMP NULL,
  status TEXT NOT NULL,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for security_exceptions
CREATE INDEX IF NOT EXISTS idx_exceptions_tenant ON security_exceptions(tenant_id);

-- -----------------------------------------------------
-- connectors table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS connectors (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  status TEXT NOT NULL,
  health_score REAL DEFAULT 100,
  last_sync_at TIMESTAMP NULL,
  error_message TEXT,
  config JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_tenant_provider (tenant_id, provider)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for connectors
CREATE INDEX IF NOT EXISTS idx_connectors_tenant ON connectors(tenant_id);

-- -----------------------------------------------------
-- audit_logs table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  actor TEXT NOT NULL,
  details TEXT,
  timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  integrity_hash CHAR(64) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for audit_logs
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant ON audit_logs(tenant_id);

-- -----------------------------------------------------
-- policies table
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS policies (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL,
  content TEXT,
  owner TEXT,
  data JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Indexes for policies
CREATE INDEX IF NOT EXISTS idx_policies_tenant ON policies(tenant_id);
CREATE INDEX IF NOT EXISTS idx_policies_code ON policies(code);

-- -----------------------------------------------------
-- schema_migrations seed
-- -----------------------------------------------------
INSERT IGNORE INTO schema_migrations (version, applied_at) VALUES ('001_canonical_mysql', NOW());

-- ============================================================================
-- End of Schema
-- ============================================================================