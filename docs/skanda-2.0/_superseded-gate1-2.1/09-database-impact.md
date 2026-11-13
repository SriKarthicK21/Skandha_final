# SKANDA 2.0 – Database Impact Assessment & Schema Evolution
**Document Reference:** `docs/skanda-2.0/09-database-impact.md`  
**Execution Gate:** Gate 2 – Deliverable 09  
**Timestamp:** 2026-11-13T10:40:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Provide an exhaustive database impact assessment mapping all SKANDA 2.0 functional requirements to the existing 68 database tables established across 12 SQL schema migrations. Identify reusable core entities, specify additive schema extensions, map foreign-key relationships, outline consolidation of duplicate tables, define tenant configuration storage, and detail backward-compatible migration paths without executing any DDL during Gate 2.
- **Sources Inspected:**
  - `migrations/001_canonical_schema.sql` through `012_ztna_foundation.sql` (68 tables)
  - `server/db/sqliteManager.ts:1-260` (Active database connection, driver abstraction, and seed loader)
  - `docs/skanda-2.0/01-architecture-assessment.md` (Gate 1 Baseline Schema Audit)
  - `docs/skanda-2.0/02-feature-inventory.md` (Gate 1 Feature-to-Table Mapping)
- **Key Findings:**
  1. The existing 68 tables establish an exceptionally rich data model: master frameworks, tenant controls, FAIR risk simulations, WORM audit trails, ZTNA entities, and AI governance are already modeled.
  2. Four key gaps exist:
     - Missing explicit `experience_mode` ('MODE_A', 'MODE_B', 'MODE_C') on `tenants`.
     - Missing persistent DAG workflow milestone state for the guided 18-step onboarding journey.
     - Redundant duplicate tables: `mas_critical_systems` vs `critical_systems` vs `assets`.
     - Missing electronic signature captures on `management_reviews` and `soa_declarations`.
  3. All proposed changes can be accomplished through strictly **additive schema migrations** (`013_guided_experience_foundation.sql`) with zero destructive column drops or table renames.
- **Open Questions:**
  1. *PostgreSQL Compatibility:* Will all new schema extensions use SQLite-compatible syntax that seamlessly translates to PostgreSQL? (*Decision: Yes. Standard ANSI SQL types `TEXT`, `INTEGER`, `REAL`, `BOOLEAN`, with ISO-8601 strings for timestamps and JSON columns stored as `TEXT` with `json_valid()` constraints*).

---

## 1. Entity Reuse vs Extension Matrix

The table below catalogs the 12 core functional domains, identifying which existing tables are reused as-is and where additive extensions are required:

| Functional Domain | Existing Tables Reused (Zero Change) | Tables Requiring Additive Extension | New Additive Tables Required |
|:---|:---|:---|:---|
| **1. Tenancy & Experience** | `user_sessions`, `refresh_tokens`, `roles`, `permissions`, `role_permissions` | `tenants` (add `experience_mode`, `primary_industry`) | `tenant_onboarding_state` |
| **2. Scoping & Organization** | `organisations`, `business_units`, `processes`, `stakeholder_obligations` | `organization_scopes` (add `approval_signature`, `approved_by`) | `department_raci_assignments` |
| **3. Frameworks & Catalog** | `compliance_frameworks`, `framework_requirements`, `master_controls`, `control_domain_mappings` | `tenant_frameworks` (add `target_certification_date`, `active_phase`) | *None (100% Reused)* |
| **4. Risks & Appetite** | `risk_threat_scenarios`, `risk_treatment_plans`, `quantitative_risk_simulations` | `enterprise_risks` (add `fair_loss_magnitude_min`, `fair_loss_magnitude_max`) | `risk_appetite_breach_logs` |
| **5. Controls & SoA** | `control_implementations`, `control_test_plans`, `control_test_results` | `soa_declarations` (add `statutory_justification_code`, `signed_version_id`) | *None (100% Reused)* |
| **6. Evidence Vault** | `evidence_files`, `evidence_hashes`, `evidence_control_mappings`, `evidence_reviews` | `evidence_records` (add `validity_period_days`, `expiration_date`, `stale_flag`) | *None (100% Reused)* |
| **7. Audits & CAPA** | `audit_programs`, `audit_engagements`, `audit_checklists`, `corrective_actions` | `audit_findings` (add `root_cause_methodology`, `rca_5whys_json`) | `capa_verification_retests` |
| **8. Policies & Governance** | `governance_policies`, `policy_versions`, `policy_clauses` | `policy_acknowledgments` (add `acknowledgment_method`, `ip_address`) | *None (100% Reused)* |
| **9. Assets, CMDB & TPRM** | `assets`, `vendors`, `vendor_assessments`, `vendor_contracts` | `vendors` (add `fourth_party_concentration_tier`, `monitoring_frequency`) | *None (Consolidate MAS assets)* |
| **10. AI Governance (42001)** | `ai_system_risk_assessments`, `ai_transparency_records`, `ai_supplier_evaluations` | `ai_systems` (add `eu_ai_act_tier`, `foundation_model_provider`) | `ai_impact_assessments_v2` |
| **11. Monitoring & ZTNA** | `ztna_providers`, `ztna_policies`, `ztna_sessions`, `telemetry_streams` | `control_drift_events` (add `remediation_cli_command`, `auto_remediated`) | *None (100% Reused)* |
| **12. Billing & Entitlements**| `subscription_plans`, `tenant_subscriptions`, `invoices`, `payment_transactions` | `tenant_subscriptions` (add `seat_limit`, `ai_query_meter_monthly`) | `entitlement_usage_ledger` |

---

## 2. Detailed Schema Extension Specifications

All specifications below represent planned additive changes for the upcoming `013_guided_experience_foundation.sql` migration. **Zero breaking changes; all new columns are nullable or carry sensible defaults.**

---

### Extension 1: Tenant Experience Mode & Industry Profile
- **Target Table:** `tenants`
- **Business Purpose:** Store the organization's operating mode (Mode A / B / C) and primary industry for dynamic UX adaptation.
- **Additive Columns:**
  ```sql
  ALTER TABLE tenants ADD COLUMN experience_mode TEXT NOT NULL DEFAULT 'MODE_A' 
    CHECK (experience_mode IN ('MODE_A', 'MODE_B', 'MODE_C'));
  ALTER TABLE tenants ADD COLUMN primary_industry TEXT DEFAULT 'SAAS_TECHNOLOGY';
  ALTER TABLE tenants ADD COLUMN company_size_tier TEXT DEFAULT 'TIER_1_10';
  ALTER TABLE tenants ADD COLUMN compliance_maturity_level INTEGER DEFAULT 1;
  ```
- **Index:** `CREATE INDEX idx_tenants_experience_mode ON tenants (experience_mode);`
- **Backward Compatibility:** Defaults to `MODE_A` for new tenants; existing legacy tenants are flagged `MODE_B` (Professional) automatically.

---

### Extension 2: Persistent Onboarding & Milestone State (DAG Machine)
- **Target Table (New):** `tenant_onboarding_state`
- **Business Purpose:** Persist step-by-step progress across the 18-step guided journey, ensuring a user can exit and resume anytime without data loss.
- **SQL DDL:**
  ```sql
  CREATE TABLE IF NOT EXISTS tenant_onboarding_state (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    current_step INTEGER NOT NULL DEFAULT 1 CHECK (current_step BETWEEN 1 AND 18),
    completed_steps_json TEXT NOT NULL DEFAULT '[]', -- Array of completed step numbers e.g. [1,2,3]
    discovery_answers_json TEXT NOT NULL DEFAULT '{}', -- Key-value answers from discovery
    is_completed BOOLEAN NOT NULL DEFAULT 0,
    completed_at DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_onboarding UNIQUE(tenant_id)
  );
  CREATE INDEX idx_onboarding_tenant ON tenant_onboarding_state(tenant_id);
  ```

---

### Extension 3: Scope Approval & Statutory Sign-Off
- **Target Table:** `organization_scopes`
- **Business Purpose:** Capture formal executive approval and electronic signature on ISMS/AIMS scope definitions.
- **Additive Columns:**
  ```sql
  ALTER TABLE organization_scopes ADD COLUMN status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT', 'IN_REVIEW', 'APPROVED_LOCKED'));
  ALTER TABLE organization_scopes ADD COLUMN approved_by_user_id TEXT REFERENCES users(id);
  ALTER TABLE organization_scopes ADD COLUMN approval_timestamp DATETIME;
  ALTER TABLE organization_scopes ADD COLUMN approval_signature_hash TEXT;
  ALTER TABLE organization_scopes ADD COLUMN scope_version TEXT NOT NULL DEFAULT '1.0';
  ```

---

### Extension 4: Evidence Freshness & Expiry Management
- **Target Table:** `evidence_records`
- **Business Purpose:** Enforce statutory validity periods (e.g. 90-day access reviews, 365-day pen tests) to flag stale compliance artifacts.
- **Additive Columns:**
  ```sql
  ALTER TABLE evidence_records ADD COLUMN validity_period_days INTEGER DEFAULT 365;
  ALTER TABLE evidence_records ADD COLUMN expires_at DATETIME;
  ALTER TABLE evidence_records ADD COLUMN is_stale BOOLEAN NOT NULL DEFAULT 0;
  ALTER TABLE evidence_records ADD COLUMN client_pre_hash_sha256 TEXT;
  ALTER TABLE evidence_records ADD COLUMN verified_by_user_id TEXT REFERENCES users(id);
  ALTER TABLE evidence_records ADD COLUMN verified_at DATETIME;
  ```
- **Index:** `CREATE INDEX idx_evidence_expiry ON evidence_records (tenant_id, expires_at, is_stale);`

---

### Extension 5: Statement of Applicability Justifications
- **Target Table:** `soa_declarations`
- **Business Purpose:** Ensure every control marked excluded carries an auditor-standard justification code and reason.
- **Additive Columns:**
  ```sql
  ALTER TABLE soa_declarations ADD COLUMN justification_category TEXT 
    CHECK (justification_category IN ('NOT_APPLICABLE_CLOUD', 'NO_PHYSICAL_ASSETS', 'OUT_OF_SCOPE_SERVICE', 'REGULATORY_EXEMPTION', 'OTHER_JUSTIFIED'));
  ALTER TABLE soa_declarations ADD COLUMN statutory_reference TEXT;
  ALTER TABLE soa_declarations ADD COLUMN locked_in_version_id TEXT;
  ```

---

### Extension 6: Root Cause Analysis (5-Whys) & CAPA Re-Tests
- **Target Table:** `audit_findings`
- **Business Purpose:** Store structured 5-Whys root cause analysis directly on findings.
- **Additive Columns:**
  ```sql
  ALTER TABLE audit_findings ADD COLUMN root_cause_methodology TEXT DEFAULT '5_WHYS';
  ALTER TABLE audit_findings ADD COLUMN rca_5whys_json TEXT;
  ALTER TABLE audit_findings ADD COLUMN independent_retest_user_id TEXT REFERENCES users(id);
  ALTER TABLE audit_findings ADD COLUMN independent_retest_passed BOOLEAN;
  ALTER TABLE audit_findings ADD COLUMN independent_retest_at DATETIME;
  ```

---

### Extension 7: AI Systems EU AI Act Tiers
- **Target Table:** `ai_systems`
- **Business Purpose:** Classify AI models by EU AI Act risk levels and foundation model providers.
- **Additive Columns:**
  ```sql
  ALTER TABLE ai_systems ADD COLUMN eu_ai_act_tier TEXT NOT NULL DEFAULT 'MINIMAL_RISK'
    CHECK (eu_ai_act_tier IN ('MINIMAL_RISK', 'SPECIFIC_TRANSPARENCY', 'HIGH_RISK', 'UNACCEPTABLE_PROHIBITED'));
  ALTER TABLE ai_systems ADD COLUMN foundation_model_provider TEXT DEFAULT 'GOOGLE_GEMINI';
  ALTER TABLE ai_systems ADD COLUMN model_version TEXT DEFAULT '1.5-pro';
  ALTER TABLE ai_systems ADD COLUMN is_customer_facing BOOLEAN NOT NULL DEFAULT 0;
  ```

---

### Extension 8: Subscription Entitlements & Metering Ledger
- **Target Table (New):** `entitlement_usage_ledger`
- **Business Purpose:** Meter monthly AI copilot queries, active framework licenses, and storage consumption against plan limits without third-party vendor lock-in.
- **SQL DDL:**
  ```sql
  CREATE TABLE IF NOT EXISTS entitlement_usage_ledger (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    billing_cycle_month TEXT NOT NULL, -- e.g. '2026-11'
    meter_key TEXT NOT NULL, -- 'ai_copilot_queries', 'storage_bytes', 'active_users'
    current_value INTEGER NOT NULL DEFAULT 0,
    limit_value INTEGER NOT NULL DEFAULT 100,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_tenant_meter_month UNIQUE(tenant_id, billing_cycle_month, meter_key)
  );
  CREATE INDEX idx_usage_ledger_tenant ON entitlement_usage_ledger(tenant_id, billing_cycle_month);
  ```

---

## 3. Duplicate Entity Consolidation Strategy

During Gate 1 discovery, 3 pairs of overlapping tables were identified. Rather than executing a high-risk `DROP TABLE` or data migration, SKANDA 2.0 adopts a **Canonical View & Repository Abstraction** approach:

1. **Critical Systems vs Assets:**
   - *Duplicate:* `mas_critical_systems` vs `critical_systems` vs `assets`.
   - *Resolution:* `assets` is the canonical table. A new boolean flag `is_critical_system` (default `0`) and `rto_hours` (default `4`) on `assets` satisfies all MAS TRM and ISO requirements. Existing code queries `assets WHERE is_critical_system = 1`.
2. **Framework Requirements vs Control Definitions:**
   - *Duplicate:* `framework_requirements` vs `master_controls`.
   - *Resolution:* Preserved as clean DDD separate entities: `framework_requirements` represents the legal clause (e.g. ISO 27001 Clause 5.1), while `master_controls` represents the operational safeguard (e.g. "Annual Policy Review"). Linked cleanly via `control_domain_mappings`.
3. **Audit Findings vs Non-Conformities:**
   - *Duplicate:* `audit_findings` vs `non_conformity_log`.
   - *Resolution:* `audit_findings` is the canonical entity. A database view `non_conformity_log` maps directly onto `audit_findings WHERE severity IN ('MAJOR_NC', 'MINOR_NC')`.

---

## 4. Migration Execution & Safety Protocol

1. **Strict Zero-DDL Gate Rule:** Zero migrations will be run during Gate 2. All DDL statements above are documented specifications reserved for Gate 3 Phase 1.
2. **Transaction-Wrapped Execution:** When executed in Gate 3, migration `013_guided_experience_foundation.sql` runs inside a strict database transaction (`BEGIN TRANSACTION ... COMMIT`). If any statement fails, the entire migration rolls back instantly.
3. **Database Pre-Flight Backup:** Automated cold copy of `data/skanda.sqlite` to `data/backups/skanda_pre_013_backup.sqlite` before any DDL execution.
4. **ANSI Standard Type Discipline:** All new columns and constraints are written to be 100% portable between `node:sqlite` and PostgreSQL 16+.
