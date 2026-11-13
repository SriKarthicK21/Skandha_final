# 09 — Database and API Impact

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal — nothing applied.** No migration was written to disk or executed. |
| Baseline | 12 migrations in `server/db/migrations/`; tenant framework choice stored as JSON text (`server/db/sqliteManager.ts:189-190`); cross-framework tables already exist in `009_cross_framework_compliance_engine.sql`. |
| Isolation model | PostgreSQL + RLS in production, SQLite for local tests — per `docs/ai-guardian/00-decision-log.md` D1. Every new table follows it: `tenant_id NOT NULL`, composite indexes starting with `tenant_id`, RLS policy, repository guard. |

---

## 1. Existing structures we build on

| Table | Evidence | Used for |
|---|---|---|
| `cross_framework_mappings` | `009:21-45` | Requirement ↔ control relationships, with relationship type, rationale, limitations, verification status, reviewer/approver, history |
| `governed_evidence_vault` | `009:50` | Reusable evidence with custody |
| `evidence_qualification_evaluations` | `009:82` | Per-(evidence, requirement) qualification — the mechanism that prevents "one document satisfies everything" |
| `independent_framework_assessments` | `009:114` | Per-framework assessment, independent of other frameworks |
| `change_impact_reassessment_events` | `009:138` | Reassessment after a change |
| `tenants` | `server/db/sqliteManager.ts:189-190` | `selected_frameworks TEXT`, `selected_framework_requirements TEXT` |

**Blocker:** `cross_framework_mappings.framework_code` has `CHECK (framework_code IN ('ISO_27001_2022','SOC_2_TYPE_2','MAS_TRM_2021'))` (`009:25`). Only three of 26 catalogued frameworks can be mapped today.

---

## 2. Proposed schema (approval required)

### 2.1 New tables

```sql
-- Customer intent, separate from activation
CREATE TABLE tenant_framework_selection (
  id                 VARCHAR(96) PRIMARY KEY,
  tenant_id          VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  framework_code     VARCHAR(64) NOT NULL,
  framework_version  VARCHAR(32),
  status             VARCHAR(32) NOT NULL CHECK (status IN
                       ('RECOMMENDED','SELECTED_PENDING_ACTIVATION','DEFERRED','REJECTED','ACTIVE','DEACTIVATED')),
  reason             TEXT,
  decided_by_user_id VARCHAR(96),
  decided_at         TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, framework_code)
);

CREATE TABLE tenant_framework_activation (
  id                     VARCHAR(96) PRIMARY KEY,
  tenant_id              VARCHAR(96) NOT NULL REFERENCES tenants(tenant_code) ON DELETE CASCADE,
  framework_code         VARCHAR(64) NOT NULL,
  framework_version      VARCHAR(32) NOT NULL,
  business_objective     TEXT NOT NULL,
  scope                  JSONB,
  status                 VARCHAR(32) NOT NULL CHECK (status IN
                           ('DRAFT','PENDING_APPROVAL','ACTIVE','REJECTED','SUSPENDED','DEACTIVATED','CANCELLED')),
  activation_owner_user_id VARCHAR(96) NOT NULL,
  approved_by_user_id    VARCHAR(96),
  activated_at           TIMESTAMPTZ,
  next_review_date       DATE NOT NULL,
  deactivated_at         TIMESTAMPTZ,
  deactivation_reason    TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX uq_tfa_active
  ON tenant_framework_activation (tenant_id, framework_code, framework_version)
  WHERE status IN ('ACTIVE','PENDING_APPROVAL');
CREATE INDEX idx_tfa_tenant_status ON tenant_framework_activation (tenant_id, status);
```

### 2.2 Additive columns

| Table | Column | Purpose | Notes |
|---|---|---|---|
| tasks (canonical) | `framework_references JSONB DEFAULT '[]'` | `[{frameworkCode, requirementCode}]` | enables `04` §2 traceability |
| tasks | `shared_class VARCHAR(24)` | `SHARED` / `PARTIALLY_SHARED` / `FRAMEWORK_SPECIFIC` | default `PROPOSED` until reviewed |
| `cross_framework_mappings` | `framework_id VARCHAR(96) REFERENCES master catalog` | fixes the alias problem | — |
| controls (`UnifiedControl`) | `linked_procedure_ids JSONB DEFAULT '[]'` | closes `03` M-1 | — |
| tenant settings | `default_framework_view VARCHAR(24)` | "all / one framework" preference | presentation only |

### 2.3 Constraint change

Widen `cross_framework_mappings.framework_code` from three literals to any code present in the catalog (FK or validated `IN` list generated from master data). **This is the single most important migration in the programme**: without it, five of the brief's example customers (C, D, E, F and HIPAA/NIST cases) cannot be delivered.

### 2.4 Migration plan

| Step | Forward | Rollback |
|---|---|---|
| M1 | Create two new tables + indexes + RLS policies | Drop both tables |
| M2 | Backfill selections from `selected_frameworks`, `status='ACTIVE_LEGACY'`, owner/date only where the tenant row has them | Delete rows where `status='ACTIVE_LEGACY'` |
| M3 | Backfill activations as `DRAFT` where scope/objective are unknown (never invented) | Delete `DRAFT` rows created by migration |
| M4 | Widen `framework_code` constraint | Restore original CHECK (only safe before new rows exist) |
| M5 | Add task columns + backfill `framework_references` from existing target module where unambiguous, else `[]` | Drop columns |
| M6 | Dual-write `selected_frameworks` from the activation service for one release | Stop dual-write; column is authoritative again |

All steps are additive; no column is dropped in the first release. M4's rollback is only safe before any new-framework mapping is written — sequence M4 last if that risk matters.

---

## 3. API impact

### 3.1 Existing endpoints reused unchanged

`GET /api/v1/frameworks`, `/:id`, `/:id/versions`, `/requirements`, `/controls`, `/mappings`, `/applicability`, `/coverage` (`server/frameworkFactoryRoutes.ts:6-18`); `POST /api/v1/frameworks/:id/assess`, `/compare`.

### 3.2 New endpoints (all tenant-from-token, permission-checked, audited)

| Method | Path | Permission | Audit |
|---|---|---|---|
| GET | `/api/v1/frameworks/catalog` | `frameworks.read` | `framework.catalog.viewed` |
| GET | `/api/v1/tenants/me/frameworks` | `frameworks.read` | `framework.selection.viewed` |
| POST | `/api/v1/tenants/me/frameworks/selection` | `frameworks.select` | `framework.selection.changed` |
| POST | `/api/v1/tenants/me/frameworks/{code}/activation` | `frameworks.activate` | `framework.activation.submitted` |
| POST | `/api/v1/tenants/me/frameworks/{code}/activation/decision` | `frameworks.approve` | `framework.activation.approved` / `.rejected` |
| POST | `/api/v1/tenants/me/frameworks/{code}/deactivate` | `frameworks.deactivate` | `framework.deactivated` |
| GET | `/api/v1/tenants/me/frameworks/{code}/impact` | `frameworks.read` | `framework.impact.viewed` |
| GET | `/api/v1/tenants/me/navigation` | session | `navigation.viewed` |
| GET | `/api/v1/tenants/me/entitlements` | `billing.read` or admin | `entitlement.viewed` |

Response rules: `Cache-Control: private, no-store`; another tenant's id → `404`; body/query tenant → `403 TENANT_MISMATCH`; no fabricated counts (`02` §4).

### 3.3 Changed contracts (backward compatible)

| Endpoint | Change |
|---|---|
| `GET /api/v1/frameworks/:id/controls` | Adds `mappingStatus` and `coverageLimitations` (additive fields) |
| Task/plan responses | Add `frameworkReferences`, `sharedClass` (additive) |
| `GET /api/v1/billing/entitlements` | Adds `frameworksUsed` / `frameworksAllowed` (additive) |

No existing field is removed or renamed in this programme.

---

## 4. Data-integrity rules

1. `framework_code` must resolve to the master catalog; unknown code → `400 VALIDATION_ERROR`.
2. An activation cannot reference a framework absent from the tenant's selection.
3. A mapping cannot reference a requirement code absent from `frameworkRequirementsMasterData`.
4. Deleting a tenant cascades to selections/activations; deleting a framework from the catalog is forbidden (deactivate instead).
5. Deactivation never deletes rows; it sets status and dates.
6. Every write path is guarded by the same repository pattern used elsewhere, with a two-tenant negative test per table.

## 5. Decisions needed

- **C-2** — new tables + backfill (§2.1, §2.4).
- **C-6** — widen the `framework_code` constraint.
- **C-8** — task columns for framework traceability.
- **C-17** — confirm PostgreSQL/RLS as the production target for these tables (consistent with AI Guardian D1) and SQLite parity for tests.
