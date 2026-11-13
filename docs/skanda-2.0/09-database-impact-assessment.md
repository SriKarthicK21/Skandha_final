# 09 — Database Impact Assessment

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Principles | Additive and reversible migrations; extend existing entities; no table/column dropped without dependency analysis and approval (operating rules 5–7); every tenant-owned row carries `tenant_id NOT NULL` |

## 1. Current persistence map [V]

| Store | Location | Holds | Tenant scoping | Durability |
|---|---|---|---|---|
| SQLite (30 tables) | `data/skanda.sqlite`; DDL inline in `server/db/sqliteManager.ts:173-716` | tenants, organizations, assets, risks, controls, evidence, findings, security_exceptions, connectors, audit_logs, policies, soa_* (3), management_review* (2), capa_* (2), ztna_* (13), schema_migrations | `tenant_id` columns; queries mostly filtered | Durable |
| SQLite (lazy) | `platform_audit_ledger` (`DurableAuditLedger.ts`) | Hash-chained audit records | `tenant_id NOT NULL` + index | Durable, append-only triggers |
| JSON — global blob | `data/grc_database.json` | Entire browser state: 14 tenants, 6 users, risks, evidence, findings, audits, audit trail | **None** — one file for all tenants (F-01) | Durable, last-writer-wins |
| JSON — module stores | `auth_store.json`, `policy_governance_store.json`, `live_monitoring_store.json`, `questionnaire*`, `continuous_compliance_db.json`, `billing_entitlements.json` | Per module | In-record `tenantId` | Durable, single-writer |
| In-memory | ~107 module-level `Map`/arrays | Enterprise risk OS, onboarding/discovery sessions, implementation journeys, workflow tasks, TPRM scans, clean-room engagements, telemetry events, AI cache | Mixed; some unscoped (F-11) | **Lost on restart** |
| Browser | React state + `localStorage` keys `${LOCAL_STORAGE_KEY}_*` | Tenants, users, risks, evidence, audits, findings seeded from `INITIAL_*` | Client-side filtering only | Per browser |
| PostgreSQL (optional) | `PolicyRepository`, `LiveMonitoringRepository`, `QuestionnaireRepository` use `pg.Pool` when `DATABASE_URL` set; `PostgresGrcRepository` **delegates to JSON** | — | RLS defined in `002_rls_policies.sql` but `SET LOCAL app.current_tenant_id` **never executed** | — |
| SQL migration files | `server/db/migrations/001–012*.sql` | PostgreSQL DDL | — | **No runner** — never applied |

Observed local data: SQLite `risks`, `controls`, `evidence`, `findings`, `organizations`, `policies` = **0 rows**; working records exist only in browser/JSON blob.

## 2. Target data architecture

**Decision proposed (needs approval, doc 00 D1):** PostgreSQL as the single system of record for SaaS, with SQLite retained for the desktop edition behind the same repository interface. All entities accessed through a request-scoped repository that requires `TenantContext`; PostgreSQL RLS enforced as defence-in-depth via `SET LOCAL` inside each transaction.

```mermaid
erDiagram
  TENANTS ||--o{ USERS : has
  TENANTS ||--o{ DEPARTMENTS : has
  DEPARTMENTS ||--o{ USER_DEPARTMENTS : grants
  USERS ||--o{ USER_DEPARTMENTS : member
  TENANTS ||--o{ DISCOVERY_RESPONSES : answers
  TENANTS ||--o{ TENANT_FRAMEWORKS : selects
  FRAMEWORK_VERSIONS ||--o{ REQUIREMENTS : contains
  TENANT_FRAMEWORKS }o--|| FRAMEWORK_VERSIONS : pins
  TENANTS ||--o{ ROADMAPS : plans
  ROADMAPS ||--o{ ROADMAP_ACTIVITIES : contains
  ROADMAP_ACTIVITIES ||--o{ ACTIVITY_DEPENDENCIES : requires
  TENANTS ||--o{ RISKS : registers
  TENANTS ||--o{ CONTROLS : implements
  CONTROLS ||--o{ CONTROL_REQUIREMENT_LINKS : satisfies
  REQUIREMENTS ||--o{ CONTROL_REQUIREMENT_LINKS : mapped
  TENANTS ||--o{ EVIDENCE : stores
  EVIDENCE ||--o{ EVIDENCE_LINKS : supports
  TENANTS ||--o{ APPROVALS : records
  TENANTS ||--o{ AI_INTERACTIONS : logs
  TENANTS ||--o{ FINDINGS : raises
  FINDINGS ||--o{ CAPA_RCA_RECORDS : corrected_by
```

## 3. Entity changes — extend, don't duplicate

| Entity | Existing | Change | Type | Tenant scope |
|---|---|---|---|---|
| `tenants` | ✓ | Add `experience_mode` (`A`/`B`/`C`, default `B` for existing tenants to preserve behaviour), `onboarding_state`, `industry`, `employee_band`, `data_residency` | Extend | Root |
| `users` | JSON `auth_store` only | Create table; migrate from JSON; add `mfa_enrolled_at`, `preferred_mode` (nullable override), `status` | New table (replaces file, keeps file read-only for rollback) | `tenant_id NOT NULL` |
| `roles`, `user_roles` | Code constants | Persist tenant role assignments; unify vocabularies (doc 10 §4) | New | tenant |
| `departments`, `user_departments` | **Not found** | New; enables ABAC | New | tenant |
| `discovery_sessions`, `discovery_responses`, `discovery_recommendations` | In-memory (`OnboardingService`, `OrganizationalDiscoveryEngine`) | Persist current in-memory shapes 1:1; recommendation `status` (`draft`/`accepted`/`rejected`/`approved`), `approved_by`, `approved_at` | New (persist existing model) | tenant |
| `framework_versions`, `requirements` | Static TS (`src/data/*`) | Load catalogues as versioned reference data (global, read-only); `edition`, `source`, `review_status` | New (reference) | Global (no tenant data) |
| `tenant_frameworks` | `tenants.selected_frameworks` (JSON text) | Normalise; add `applicability_status`, `confirmed_by`, `scope_statement_id` | New + keep column (dual-write during transition) | tenant |
| `control_requirement_links` | `frameworkMappingData.ts` | Global mappings + tenant overrides; `strength`, `source`, `review_status` | New | global + tenant |
| `roadmaps`, `roadmap_activities`, `activity_dependencies`, `activity_overrides` | In-memory `ImplementationOrchestrationService` | Persist and generalise stages→activities; fields per doc 08 §3 | New (persist existing model) | tenant |
| `risks` | ✓ (0 rows) + browser + in-memory risk OS | Extend with fields from `EnterpriseRiskRecord` (inherent/residual L×I, appetite ref, treatment, owner, `department_id`, review_due) | Extend; **consolidate 3 stores** | tenant (+ department) |
| `risk_methodologies`, `risk_appetite` | In-memory (`'GLOBAL'` key) | Persist per tenant, versioned | New | tenant |
| `controls` | ✓ (0 rows) | Add `implementation_status`, `effectiveness_status`, `owner_id`, `department_id`, `last_tested_at` | Extend | tenant |
| `evidence` | ✓ (0 rows) + browser + vault + pipeline Map + CCM JSON | Add `storage_key`, `sha256`, `scan_status`, `review_status`, `reviewed_by`, `expires_at`, `source` (`upload`/`integration`/`import`), `department_id` | Extend; **consolidate 5 paths** | tenant |
| `evidence_links` | — | Evidence ↔ requirement/control/activity | New | tenant |
| `soa_baselines`, `soa_baseline_controls`, `soa_exclusion_approvals` | ✓ | Add `framework_version_id` (multi-framework SoA); no other change | Extend | tenant |
| `findings`, `capa_rca_records`, `capa_effectiveness_evaluations` | ✓ | Add FK `finding_id` on CAPA where missing; `audit_id` | Extend | tenant |
| `audits`, `audit_engagements` | Browser / in-memory clean room | Persist; engagement `starts_at`/`ends_at`, scope | New | tenant |
| `approvals` | Scattered (SoA, policy, journey) | Generic approval record: subject, decision, approver, rationale, SoD check result | New (shared) | tenant |
| `ai_interactions` | **Not found** | Prompt hash, redacted prompt, context record IDs, sources, model, output hash, user, action proposed/taken | New | tenant |
| `certifications` | Browser registry | Certificate, body, scope, dates, audit plan | New | tenant |
| `entitlements`, `usage_events` | JSON + Map | Persist; enforce | New | tenant |
| `platform_audit_ledger` | ✓ | Reuse for all audit events (AI, overrides, approvals) | Reuse | tenant |

## 4. Migration plan

A migration runner is a prerequisite (none exists for SQL files; inline DDL is idempotent `CREATE IF NOT EXISTS`).

| ID | Migration | Forward | Rollback | Risk |
|---|---|---|---|---|
| MIG-000 | Introduce migration runner + `schema_migrations` versioning for both SQLite and PostgreSQL; baseline current 30 tables as version 1 | No schema change | Remove runner (no data impact) | Low |
| MIG-001 | `tenants` add columns (`experience_mode` default `'B'`, etc.) | `ALTER TABLE ADD COLUMN` | SQLite ≥ 3.35 `DROP COLUMN` or ignore unused column; PG `DROP COLUMN` | Low |
| MIG-002 | `users`, `roles`, `user_roles`, `departments`, `user_departments` | Create; backfill users from `auth_store.json` (file retained, read-only) | Drop new tables; auth service flag back to JSON | Medium (auth) |
| MIG-003 | Discovery tables | Create; services dual-write memory+DB behind flag | Flag off; drop tables | Low |
| MIG-004 | Reference catalogue tables; loader from `src/data/*` (checksummed) | Create + load | Drop | Low |
| MIG-005 | `tenant_frameworks` + backfill from `tenants.selected_frameworks` | Create; dual-write | Drop; column untouched | Low |
| MIG-006 | Roadmap tables | Create; journey service persists | Flag off | Medium |
| MIG-007 | Extend `risks`, create methodology/appetite; **import** browser/JSON-blob risks per tenant with `source='legacy_blob'` and `review_status='requires_attestation'` | Additive | Delete rows where `source='legacy_blob'`; drop new columns | **High** (data correctness) |
| MIG-008 | Extend `controls`, `evidence`; create `evidence_links`; move vault files to `storage_key` scheme `tenants/{tenantId}/evidence/{sha256}` | Additive; copy files (don't move) | Revert pointer; original files untouched | Medium |
| MIG-009 | `approvals`, `ai_interactions`, `audits`, `audit_engagements`, `certifications` | Create | Drop | Low |
| MIG-010 | `entitlements`, `usage_events` (import `billing_entitlements.json`) | Create | Drop; file retained | Low |
| MIG-011 | PostgreSQL only: RLS policies on all tenant tables; connection wrapper sets `SET LOCAL app.current_tenant_id` | Enable RLS | `ALTER TABLE … DISABLE ROW LEVEL SECURITY` | Medium |

Each migration ships with: forward script, rollback script, row-count/checksum verification, and a test in the regression suite. A pre-migration backup and **restore test** is mandatory for MIG-002, MIG-007, MIG-008.

## 5. Legacy blob migration (F-01) — special handling

1. Freeze writes to `/api/persistence/save` behind a flag (read-only mode) once server entities exist.
2. Parse `data/grc_database.json`; partition records by `tenantId`; records without a tenant are quarantined, not assigned.
3. Import into server tables as `requires_attestation`; tenant admins review in a "Confirm imported data" task.
4. Demo/seed records (`INITIAL_*`, IDs such as `tenant-acme`, `tenant_skanda`) go to an explicit `demo` tenant only, never to customer tenants.
5. Keep the original file read-only for one release as rollback source.

## 6. Tenant-scoping rules (enforced by tests)

| Rule | Mechanism |
|---|---|
| Every tenant table has `tenant_id NOT NULL` and a composite index starting with `tenant_id` | Schema lint test |
| Repository methods take `ctx: TenantContext` as first parameter (non-optional) | TypeScript signature + lint |
| No `SELECT … WHERE id = ?` without `tenant_id` on tenant tables | Static query test |
| PostgreSQL: RLS `USING (tenant_id = current_setting('app.current_tenant_id')::uuid)` | Integration test with two tenants |
| Department-scoped tables have `department_id`; ABAC predicate applied in repository for P4/P5 roles | Authorisation tests |
| Global reference tables contain no tenant data | Schema review |

## 7. Duplicate consolidation summary

| Concept | Today | Target |
|---|---|---|
| Risk | 3 stores | `risks` |
| Evidence | 5 paths | `evidence` + `evidence_links` + object storage |
| Roadmap/journey | 1 server engine + 4 client views | `roadmaps` / `roadmap_activities` |
| Approvals | Per-module fields | `approvals` (modules keep their own fields; generic record added for audit) |
| Users/tenants | Browser seed + JSON + SQLite | `tenants`, `users` |
