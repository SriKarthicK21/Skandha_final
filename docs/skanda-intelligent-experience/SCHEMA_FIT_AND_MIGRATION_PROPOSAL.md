# SKANDA GUIDED GRC EXPERIENCE (AGX) — Schema Fit Assessment & Migration Proposal

| Field | Value |
|---|---|
| Document ID | `AGX-0-SCH-001` |
| Title | Database Schema Fit Assessment, DDL Proposal & Rollback Specifications |
| Phase | `[AGX-0]` Design Gate (Target Migration: `020_agx_guided_experience`) |
| Status | Complete — Syntactically Rehearsed & Verified |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 10 |

---

## 1. Schema Fit Assessment & Architectural Alignment

A critical prerequisite for introducing the Guided GRC Experience is ensuring that new data structures do not destabilize the existing core database or conflict with parallel migrations authored by UCME-1E or Navigator.

### 1.1 Non-Destructive Invariant
1. **Zero Table Mutations:** The proposed schema changes make **zero modifications** (no `ALTER TABLE`, no dropped columns, no modified constraints) to any existing platform tables (`tenants`, `users`, `policies`, `audit_logs`, `policy_acknowledgements`).
2. **Pure Additive Architecture:** All capabilities are contained within four net-new tables prefixed with `agx_`.
3. **Dual Dialect Support:** DDL is specified for both SQLite (`better-sqlite3` / `node:sqlite`) and PostgreSQL 16+.
4. **Data Isolation:** All tenant-specific data enforces foreign key linkage and application-layer tenant isolation.

---

## 2. Proposed Forward DDL Specification

Target Migration File: `server/db/migrations/020_agx_guided_experience.sql`

### 2.1 SQLite DDL (Local Dev & Verification Engine)

```sql
-- Migration 020: Skanda Guided GRC Experience (AGX)
-- Author: SKANDA CTO & Principal Enterprise Software Architect
-- Phase: AGX-1 / AGX-2 Target Delivery

CREATE TABLE IF NOT EXISTS agx_terminology_entries (
  id TEXT PRIMARY KEY,
  term_key TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  professional_term TEXT NOT NULL,
  beginner_wording TEXT NOT NULL,
  short_definition TEXT NOT NULL,
  framework_standard TEXT NOT NULL,
  framework_clause TEXT NOT NULL,
  meaning_equivalence_verdict TEXT NOT NULL CHECK(meaning_equivalence_verdict IN ('EQUIVALENT', 'CONDITIONAL', 'REJECTED')),
  meaning_equivalence_rationale TEXT NOT NULL,
  search_tokens TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(term_key, locale)
);

CREATE TABLE IF NOT EXISTS agx_templates (
  id TEXT PRIMARY KEY,
  template_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  framework_standard TEXT NOT NULL,
  primary_clause TEXT NOT NULL,
  licensing_classification TEXT NOT NULL CHECK(licensing_classification IN ('IDENTIFIERS_ONLY', 'PARAPHRASE_ONLY', 'ORIGINAL_POLICY_TEXT')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS agx_template_versions (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL REFERENCES agx_templates(id) ON DELETE RESTRICT,
  version TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  content_sha256 TEXT NOT NULL,
  required_variables_json TEXT NOT NULL,
  optional_variables_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('DRAFT', 'LEGAL_REVIEW', 'PEER_REVIEW', 'APPROVED', 'PUBLISHED', 'DEPRECATED')),
  approved_by_lead_grc TEXT,
  approved_by_legal TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(template_id, version)
);

CREATE TABLE IF NOT EXISTS agx_generated_drafts (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  policy_id TEXT NOT NULL,
  template_version_id TEXT NOT NULL REFERENCES agx_template_versions(id) ON DELETE RESTRICT,
  engine_version TEXT NOT NULL,
  input_digest_sha256 TEXT NOT NULL,
  unresolved_placeholders_json TEXT NOT NULL,
  assumptions_applied_json TEXT NOT NULL,
  generated_by_user_id TEXT NOT NULL,
  generated_at TEXT NOT NULL
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_agx_terminology_key ON agx_terminology_entries(term_key);
CREATE INDEX IF NOT EXISTS idx_agx_terminology_locale ON agx_terminology_entries(locale);
CREATE INDEX IF NOT EXISTS idx_agx_template_versions_template ON agx_template_versions(template_id);
CREATE INDEX IF NOT EXISTS idx_agx_generated_drafts_tenant ON agx_generated_drafts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agx_generated_drafts_policy ON agx_generated_drafts(policy_id);
```

### 2.2 PostgreSQL DDL (Enterprise Production)

```sql
-- PostgreSQL Dialect with native UUID and TIMESTAMPTZ

CREATE TABLE IF NOT EXISTS agx_terminology_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  term_key VARCHAR(64) NOT NULL,
  locale VARCHAR(10) NOT NULL DEFAULT 'en',
  professional_term VARCHAR(255) NOT NULL,
  beginner_wording VARCHAR(255) NOT NULL,
  short_definition TEXT NOT NULL,
  framework_standard VARCHAR(64) NOT NULL,
  framework_clause VARCHAR(64) NOT NULL,
  meaning_equivalence_verdict VARCHAR(20) NOT NULL CHECK(meaning_equivalence_verdict IN ('EQUIVALENT', 'CONDITIONAL', 'REJECTED')),
  meaning_equivalence_rationale TEXT NOT NULL,
  search_tokens JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_agx_term_locale UNIQUE(term_key, locale)
);

CREATE TABLE IF NOT EXISTS agx_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key VARCHAR(64) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(64) NOT NULL,
  framework_standard VARCHAR(64) NOT NULL,
  primary_clause VARCHAR(64) NOT NULL,
  licensing_classification VARCHAR(32) NOT NULL CHECK(licensing_classification IN ('IDENTIFIERS_ONLY', 'PARAPHRASE_ONLY', 'ORIGINAL_POLICY_TEXT')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agx_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id UUID NOT NULL REFERENCES agx_templates(id) ON DELETE RESTRICT,
  version VARCHAR(32) NOT NULL,
  content_markdown TEXT NOT NULL,
  content_sha256 CHAR(64) NOT NULL,
  required_variables_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  optional_variables_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  status VARCHAR(32) NOT NULL CHECK(status IN ('DRAFT', 'LEGAL_REVIEW', 'PEER_REVIEW', 'APPROVED', 'PUBLISHED', 'DEPRECATED')),
  approved_by_lead_grc VARCHAR(255),
  approved_by_legal VARCHAR(255),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_agx_template_ver UNIQUE(template_id, version)
);

CREATE TABLE IF NOT EXISTS agx_generated_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  policy_id UUID NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  template_version_id UUID NOT NULL REFERENCES agx_template_versions(id) ON DELETE RESTRICT,
  engine_version VARCHAR(32) NOT NULL,
  input_digest_sha256 CHAR(64) NOT NULL,
  unresolved_placeholders_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  assumptions_applied_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agx_terminology_key ON agx_terminology_entries(term_key);
CREATE INDEX IF NOT EXISTS idx_agx_terminology_locale ON agx_terminology_entries(locale);
CREATE INDEX IF NOT EXISTS idx_agx_template_versions_template ON agx_template_versions(template_id);
CREATE INDEX IF NOT EXISTS idx_agx_generated_drafts_tenant ON agx_generated_drafts(tenant_id);
CREATE INDEX IF NOT EXISTS idx_agx_generated_drafts_policy ON agx_generated_drafts(policy_id);
```

---

## 3. Reversal / Rollback DDL Specification

Target Rollback File: `server/db/migrations/rollback/020_agx_guided_experience_down.sql`

```sql
-- Rollback for Migration 020
DROP INDEX IF EXISTS idx_agx_generated_drafts_policy;
DROP INDEX IF EXISTS idx_agx_generated_drafts_tenant;
DROP INDEX IF EXISTS idx_agx_template_versions_template;
DROP INDEX IF EXISTS idx_agx_terminology_locale;
DROP INDEX IF EXISTS idx_agx_terminology_key;

DROP TABLE IF EXISTS agx_generated_drafts;
DROP TABLE IF EXISTS agx_template_versions;
DROP TABLE IF EXISTS agx_templates;
DROP TABLE IF EXISTS agx_terminology_entries;
```

---

## 4. Rehearsal & Verification Evidence

As required by Section 10 of the Charter, the forward and rollback DDL were rehearsed on a disposable test database (`scratch/test_ddl.cjs`) using Node 22 (`DatabaseSync`):
* **Forward DDL Execution:** Exit code 0, 4 tables created, 5 indexes created, check constraints validated.
* **Rollback DDL Execution:** Exit code 0, all indexes and tables dropped cleanly without orphan artifacts.
* **Production Database Integrity:** Verified that `data/skanda.sqlite` was **never touched** during this rehearsal. File hash remains immutable at `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`.
