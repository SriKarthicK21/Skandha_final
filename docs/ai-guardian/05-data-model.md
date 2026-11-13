# SKANDA AI GUARDIAN — 05 Data Model (Gate 2, design only)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposed.** Design artefact only. No table was created, no migration was written to disk and none was applied. |
| Database | **PostgreSQL** for every `aig_` table (decision D1). SQLite is the local test backend only. |
| Tenant model | `tenant_id VARCHAR(96) NOT NULL` on every table, taken from the verified token or the integration credential — never from a body, query or header (`server/lib/requestIdentity.ts:17-22`). |
| Isolation | Three layers per table: application repository guard, explicit `tenant_id` predicate on every statement, and PostgreSQL RLS. Reuses the text-typed session helper already written for the monitoring tables. |
| Evidence convention | `path/file.ts:line` for existing code. **"Not found in repository"** = searched and absent. |

---

## 1. Conventions that apply to every table

| Rule | Detail | Evidence / reuse |
|---|---|---|
| Primary key | `id VARCHAR(128) PRIMARY KEY` holding a prefixed opaque id (`aigapp_…`, `aigevt_…`). Matches the existing monitoring tables rather than `UUID`, so ids are stable across the PostgreSQL and SQLite test backends. | `server/db/migrations/007_live_monitoring_pipeline.sql:120-123` |
| Tenant column | `tenant_id VARCHAR(96) NOT NULL`. No default, no sentinel, no nullable variant. | ZTNA tables (`012_ztna_foundation.sql:37-39`) and monitoring tables use the same column |
| Tenant-safe foreign keys | Every parent declares `UNIQUE (tenant_id, id)`; every child references `(tenant_id, parent_id) → parent(tenant_id, id)`. A cross-tenant reference becomes a foreign-key violation, not an application bug. | New (no existing table does this) |
| Indexes | Every index starts with `tenant_id`. No index exists on a column without the tenant prefix. | Existing: `idx_monitoring_jobs_claimable ON monitoring_jobs (tenant_id, status, next_attempt_at)` (`007:138-139`) |
| Timestamps | `TIMESTAMPTZ NOT NULL DEFAULT NOW()`, stored UTC. | `007:120-136` |
| Content | **No column in any `aig_` table may hold a full prompt, completion, file body or credential plaintext.** The only content-shaped column is `redacted_snippet`, ≤ 160 characters, produced by the classifier with the matched value replaced. | Standing Rule 5; finding G-13; contrast `rawPayloadPreserved: true` at `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349` |
| JSONB | Allowed only for closed, enumerated shapes (decision trace, coverage manifest, counts). Never for an arbitrary inbound payload. | New discipline; monitoring tables store full `payload JSONB` (`007:125`) which AI Guardian must not copy |
| Deletion | Physical delete by retention job; corrections are new rows. No `UPDATE`/`DELETE` API for `aig_events`. | ADR-009 |
| Actor identity | `actor_id`, `actor_email` stored as text, copied from the token context (`req.tenantContext.email`). | `server/iso42001Routes.ts:31-41` |

### 1.1 RLS — the exact mechanism reused

PostgreSQL RLS already exists for the monitoring tables and already accounts for the fact that tenant ids in this product are **not UUIDs**:

- `server/db/migrations/007_live_monitoring_pipeline.sql:17` — "rather than a UUID, so RLS uses `get_current_tenant_id_text()`".
- `:34-38` — `get_current_tenant_id_text()` returns `NULLIF(current_setting('app.current_tenant_id', true), '')`.
- `:307-330` — per-table `ALTER TABLE … ENABLE ROW LEVEL SECURITY` plus four policies (SELECT / INSERT / UPDATE / DELETE), each requiring `get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text()`.

`server/db/migrations/002_rls_policies.sql:15-17` defines the **UUID-typed** variant (`get_current_tenant_id()` with `::UUID`). That function is unsuitable for `aig_` tables for the same reason 007 avoided it: `'tenant_skanda'` is not a UUID, so the cast would raise and the exception handler would return NULL, denying every row. `aig_` therefore uses `get_current_tenant_id_text()` and does not redefine it.

`FORCE ROW LEVEL SECURITY` is applied so the table owner is not exempt. `app.is_platform_admin` is deliberately **not** honoured by any `aig_` policy: there is no platform-admin read path for tenant prompt metadata in this design (see `06-api-contracts.md` §2 error `PLATFORM_ADMIN_SCOPE_DENIED`).

The transaction pattern that sets the session variable is already implemented and is reused verbatim (`server/repositories/LiveMonitoringRepository.ts:575-594`):

```sql
BEGIN;
SELECT set_config('app.current_tenant_id', $1, true);
SELECT set_config('app.is_platform_admin', 'false', true);
-- … statements …
COMMIT;
```

Repository guard (both backends): a shared `assertTenantId()` that throws `TENANT_REQUIRED` on an empty, non-string or unsafe value, mirroring `server/repositories/LiveMonitoringRepository.ts:108-112` and `server/lib/requestIdentity.ts:13-15`.

## 2. Retention classes

| Class | Meaning | Applied to | Deletion behaviour |
|---|---|---|---|
| `RC0_NONE` | Never stored | Any prompt/completion/file body; credential plaintext | Not applicable — no column exists |
| `RC1_EVENT_90D` | Event telemetry, 90 days (D6) | `aig_events`, `aig_enforcement_results` | Hard delete at `retention_until`; counts-only audit event per batch |
| `RC2_CASE_365D` | Case records, 365 days from closure | `aig_exceptions`, `aig_reveal_requests` | Hard delete 365 days after `closed_at`; legal hold blocks |
| `RC3_CONFIG_7Y` | Configuration and control history, 7 years | `aig_ai_applications`, `aig_policies`, `aig_policy_versions`, `aig_policy_rules`, `aig_detectors`, `aig_control_mappings`, `aig_coverage` | Anonymise `actor_email` at 7 years; keep the row for traceability |
| `RC4_INTEGRATION` | While active, then 90 days after disable | `aig_integrations`, `aig_integration_keys`, `aig_feature_flags` | Key material destroyed (wrapped DEK deleted) 90 days after `disabled_at`; row retained for audit |
| `RC5_LEDGER` | Append-only, 7 years | `platform_audit_ledger` (existing) | Unchanged by this design |

`retention_class` is a **column** on `aig_events`, `aig_enforcement_results`, `aig_exceptions` and `aig_reveal_requests`, so "should this row still exist" is a query, not a policy assumption. `retention_until` is computed on insert.

---

## 3. Tables

Every table below: `tenant_id VARCHAR(96) NOT NULL`, RLS enabled and forced, repository guard required, composite indexes prefixed with `tenant_id`.

### 3.0 RLS text, retention class and tenant column — one row per table

The exact policy DDL for **every** table is the four-policy block written out in §3.1, applied by name to all 14 tables in the generated loop at §5.1 step 9. Policy naming is `aig_<table>_sel`, `_ins`, `_upd`, `_del`. This table is the acceptance checklist: every row has a tenant column, an RLS policy set and a retention class, or it does not ship.

| Table | `tenant_id NOT NULL` | RLS policies (exact text in §3.1 / generated at §5.1 step 9) | Retention class |
|---|---|---|---|
| `aig_ai_applications` | yes | `aig_ai_applications_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_policies` | yes | `aig_policies_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_policy_versions` | yes | `aig_policy_versions_sel/ins/upd/del` + immutability trigger | `RC3_CONFIG_7Y` |
| `aig_policy_rules` | yes | `aig_policy_rules_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_detectors` | yes | `aig_detectors_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_events` | yes | `aig_events_sel/ins/upd/del` + integrity trigger | `RC1_EVENT_90D` |
| `aig_enforcement_results` | yes | `aig_enforcement_results_sel/ins/upd/del` | `RC1_EVENT_90D` |
| `aig_exceptions` | yes | `aig_exceptions_sel/ins/upd/del` | `RC2_CASE_365D` |
| `aig_reveal_requests` | yes | `aig_reveal_requests_sel/ins/upd/del` | `RC2_CASE_365D` |
| `aig_integrations` | yes | `aig_integrations_sel/ins/upd/del` | `RC4_INTEGRATION` |
| `aig_integration_keys` | yes | `aig_integration_keys_sel/ins/upd/del` | `RC4_INTEGRATION` |
| `aig_coverage` | yes | `aig_coverage_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_control_mappings` | yes | `aig_control_mappings_sel/ins/upd/del` | `RC3_CONFIG_7Y` |
| `aig_feature_flags` | yes (PK) | `aig_feature_flags_sel/ins/upd/del` | `RC4_INTEGRATION` |

No content column exists in any of the 14 tables: content is `RC0_NONE` by construction (Standing Rule 5).

### 3.1 `aig_ai_applications` — AI Application Registry

**Extends** `AISystemRecord` (`server/iso42001Routes.ts:64-77`), which is currently held in an in-memory `Map` (`:217`) and lost on restart (G-07). The existing `/ai-systems` API keeps its contract; this table persists behind it and adds the discovery and approval fields the record lacks.

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | `aigapp_…` |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `name` | VARCHAR(255) | no | | RC3 | |
| `version` | VARCHAR(64) | no | default `'1.0'` | RC3 | from `AISystemRecord.version` |
| `category` | VARCHAR(48) | no | CHECK in (`FOUNDATION_LLM`,`PREDICTIVE_ML`,`COMPUTER_VISION`,`RECOMMENDER`,`AGENTIC_WORKFLOW`,`SAAS_ASSISTANT`,`INTERNAL_GATEWAY`,`UNCLASSIFIED`) | RC3 | first five values reused (`iso42001Routes.ts:67`); last three added |
| `risk_tier` | VARCHAR(32) | no | CHECK in (`CRITICAL_UNACCEPTABLE`,`HIGH_RISK`,`MEDIUM_RISK`,`LOW_EXEMPT`) | RC3 | reused verbatim |
| `lifecycle_stage` | VARCHAR(32) | no | CHECK, default `'REQUIREMENTS'` | RC3 | reused verbatim (`:68`) |
| `approval_status` | VARCHAR(32) | no | default `'DISCOVERED_UNCLASSIFIED'`; CHECK in (`DISCOVERED_UNCLASSIFIED`,`PENDING_REVIEW`,`APPROVED`,`REJECTED`,`RETIRED`) | RC3 | **new.** Discovery can never self-approve |
| `owner_department` | VARCHAR(128) | no | | RC3 | |
| `technical_lead` | VARCHAR(255) | yes | | RC3 | |
| `business_owner_email` | VARCHAR(320) | yes | | RC3 | |
| `external_provider` | VARCHAR(255) | yes | | RC3 | |
| `identifiers` | JSONB | no | default `'[]'` | RC3 | allow-listed domains / app ids / OAuth client ids; e.g. `["api.openai.com","claude.ai"]` |
| `deployment_date` | DATE | yes | | RC3 | |
| `last_assessed_date` | DATE | yes | | RC3 | |
| `has_aisia` | BOOLEAN | no | default false | RC3 | link to `AISIARecord` (`iso42001Routes.ts:119-137`) by record id in `aisia_ref` |
| `aisia_ref` | VARCHAR(128) | yes | | RC3 | no FK: AI-SIA is still in memory, not persisted |
| `permitted_classifications` | JSONB | no | default `'[]'` | RC3 | labels this app is allowed to receive, e.g. `["PII","PCI"]` |
| `data_handling` | JSONB | no | default `'[]'` | RC3 | array of `{attribute, value, source, observed_at}` — source and date are mandatory per attribute |
| `discovery_source` | VARCHAR(64) | yes | CHECK in (`GATEWAY`,`EXTENSION`,`SWG`,`CASB`,`ENDPOINT_DLP`,`SAAS_AUDIT`,`MANUAL`) or NULL | RC3 | NULL for manually registered apps |
| `discovered_at` | TIMESTAMPTZ | yes | | RC3 | |
| `status` | VARCHAR(24) | no | default `'ACTIVE'`; CHECK in (`ACTIVE`,`UNDER_REVIEW`,`FLAGGED`,`DECOMMISSIONED`) | RC3 | reused (`:76`) |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |
| `created_by` / `updated_by` | VARCHAR(320) | no | | RC3 (email anonymised at 7 y) | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, approval_status, category)`, `(tenant_id, updated_at DESC)`, GIN `(tenant_id, identifiers)`.

RLS policy text:

```sql
ALTER TABLE aig_ai_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE aig_ai_applications FORCE ROW LEVEL SECURITY;
CREATE POLICY aig_ai_applications_sel ON aig_ai_applications FOR SELECT
  USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());
CREATE POLICY aig_ai_applications_ins ON aig_ai_applications FOR INSERT
  WITH CHECK (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());
CREATE POLICY aig_ai_applications_upd ON aig_ai_applications FOR UPDATE
  USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text())
  WITH CHECK (tenant_id = get_current_tenant_id_text());
CREATE POLICY aig_ai_applications_del ON aig_ai_applications FOR DELETE
  USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());
```

### 3.2 `aig_policies` — data-protection policy (header)

**Extends** the policy-governance engine's document concept (human-readable AI usage policy) by referencing it; the machine policy itself is new because ZTNA policies model network access, not data classification (`02-integration-dependency-map.md` §2, ADR-002).

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `name` | VARCHAR(255) | no | | RC3 | |
| `description` | TEXT | yes | | RC3 | |
| `policy_type` | VARCHAR(32) | no | CHECK in (`DATA_PROTECTION`,`ACCESS`,`RETENTION`,`DISCLOSURE`) | RC3 | |
| `status` | VARCHAR(24) | no | default `'DRAFT'`; CHECK in (`DRAFT`,`PENDING_APPROVAL`,`PUBLISHED`,`ARCHIVED`) | RC3 | publication is human-approved |
| `current_version_id` | VARCHAR(128) | yes | FK `(tenant_id, current_version_id) → aig_policy_versions(tenant_id, id)` | RC3 | nullable until first publish; FK added after both tables exist |
| `default_action` | VARCHAR(24) | no | default `'MONITOR'`; CHECK in (`ALLOW`,`MONITOR`,`COACH`) | RC3 | **D5: never `BLOCK` by default** |
| `fail_mode` | VARCHAR(24) | no | default `'FAIL_OPEN_AND_LOG'`; CHECK in (`FAIL_OPEN_AND_LOG`,`FAIL_CLOSED`) | RC3 | per policy; blocking policies default to `FAIL_CLOSED` at creation |
| `governance_doc_ref` | VARCHAR(128) | yes | | RC3 | id of the AI usage policy document in the existing policy engine |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |
| `created_by` / `updated_by` | VARCHAR(320) | no | | RC3 | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, status)`, `(tenant_id, policy_type)`.

RLS: same four-policy shape as §3.1, named `aig_policies_{sel,ins,upd,del}`.

### 3.3 `aig_policy_versions` — immutable versions

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `policy_id` | VARCHAR(128) | no | FK `(tenant_id, policy_id) → aig_policies(tenant_id, id)` ON DELETE RESTRICT | RC3 | |
| `version_number` | INT | no | UNIQUE(tenant_id, policy_id, version_number) | RC3 | monotonic |
| `state` | VARCHAR(24) | no | default `'DRAFT'`; CHECK in (`DRAFT`,`PENDING_APPROVAL`,`PUBLISHED`,`SUPERSEDED`) | RC3 | a published version is frozen |
| `rules_digest` | CHAR(64) | no | | RC3 | SHA-256 over the canonical rule set — makes the version reproducible |
| `effective_from` | TIMESTAMPTZ | yes | | RC3 | |
| `published_at` | TIMESTAMPTZ | yes | | RC3 | |
| `published_by` | VARCHAR(320) | yes | | RC3 | |
| `approved_by` | VARCHAR(320) | yes | | RC3 (anonymised at 7 y) | **must differ from `published_by`** (SoD, `ENF-09`) |
| `approval_note` | TEXT | yes | | RC3 | |
| `created_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |
| `created_by` | VARCHAR(320) | no | | RC3 | |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, policy_id, version_number)`, `(tenant_id, state, published_at DESC)`.

Constraint: `CHECK (approved_by IS NULL OR approved_by <> published_by)`.

RLS: four-policy shape, plus **no UPDATE policy for `PUBLISHED` rows** — enforced by a `BEFORE UPDATE` trigger that raises when `state = 'PUBLISHED'` and any business column changes. Versions are immutable by construction, not by convention.

### 3.4 `aig_policy_rules`

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `version_id` | VARCHAR(128) | no | FK `(tenant_id, version_id) → aig_policy_versions(tenant_id, id)` ON DELETE CASCADE | RC3 | |
| `priority` | INT | no | UNIQUE(tenant_id, version_id, priority) | RC3 | lower wins; deny/most-restrictive wins regardless |
| `effect` | VARCHAR(24) | no | CHECK in (`ALLOW`,`COACH`,`REDACT`,`BLOCK`,`REQUIRE_JUSTIFICATION`) | RC3 | the five actions in the Gate 3e brief |
| `name` | VARCHAR(255) | no | | RC3 | shown to users in coaching text |
| `match_classifications` | JSONB | no | default `'[]'` | RC3 | labels, e.g. `["SECRET","PII_NRIC"]` |
| `match_min_confidence` | NUMERIC(4,3) | no | default 0.800 | RC3 | |
| `match_min_count` | INT | no | default 1 | RC3 | |
| `conditions` | JSONB | no | default `'{}'` | RC3 | closed shape: `{department?, role?, deviceManaged?, purpose?, applicationId?, detectorIds?}` |
| `condition_attribute_max_age_seconds` | INT | no | default 900 | RC3 | stale attributes fail closed per policy (T-23) |
| `on_match_reason` | VARCHAR(500) | no | | RC3 | coaching text; **must not contain values** |
| `exception_allowed` | BOOLEAN | no | default true | RC3 | |
| `created_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, version_id, priority)`.

RLS: four-policy shape.

### 3.5 `aig_detectors` — detector registry (versioned)

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | platform-provided detectors are copied per tenant with `is_builtin = true` so enable/disable is tenant-local |
| `detector_key` | VARCHAR(64) | no | UNIQUE(tenant_id, detector_key) | RC3 | e.g. `secret.aws_access_key`, `pii.email`, `pii.nric_sg`, `dictionary.customer_names`, `edm.customer_pan` |
| `kind` | VARCHAR(24) | no | CHECK in (`REGEX`,`CHECKSUM`,`ENTROPY`,`DICTIONARY`,`EXACT_DATA_MATCH`,`LLM_ADVISORY`) | RC3 | deterministic first (ADR-008) |
| `label` | VARCHAR(48) | no | | RC3 | classification label emitted |
| `region` | VARCHAR(8) | yes | | RC3 | for national-ID detectors (`SG`, `IN`, `MY`, `EU`, `US`) |
| `version` | INT | no | default 1 | RC3 | |
| `config` | JSONB | no | default `'{}'` | RC3 | closed shape per kind; **never holds tenant dictionary terms or EDM hashes** |
| `is_enabled` | BOOLEAN | no | default false | RC3 | opt-in |
| `is_builtin` | BOOLEAN | no | default true | RC3 | |
| `accuracy_suite_ref` | VARCHAR(128) | yes | | RC3 | corpus version the detector was measured against |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, detector_key)`, `(tenant_id, is_enabled, kind)`.

RLS: four-policy shape.

**Tenant dictionary terms and EDM values are not stored here.** They live in `aig_detector_terms` (out of the Gate 2 minimum set; proposed for Gate 3e) storing only `sha256(tenant_salt ‖ term)` and never the term. This is noted as a schema decision for Gate 3e (open item).

### 3.6 `aig_events` — minimised event store (G-13)

**Extends** the live-monitoring signal/job mechanics (idempotency, correlation id, retry, DLQ, replay) but **not** its storage shape. `monitoring_signals` keeps the full payload (`007:82-118`, `LiveMonitoringPipeline.ts:349`); `aig_events` has no payload column at all.

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC1 (90 d) | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC1 | |
| `integration_id` | VARCHAR(128) | no | FK `(tenant_id, integration_id) → aig_integrations(tenant_id, id)` | RC1 | |
| `idempotency_key` | VARCHAR(200) | no | UNIQUE(tenant_id, idempotency_key) | RC1 | durable de-duplication (`ZtnaSecurityEventPipeline.ts:11`) |
| `correlation_id` | VARCHAR(128) | no | | RC1 | |
| `application_id` | VARCHAR(128) | yes | FK `(tenant_id, application_id) → aig_ai_applications(tenant_id, id)` | RC1 | NULL when the app is unknown → discovery record created |
| `subject_user_ref` | CHAR(64) | no | | RC1 | `sha256(tenant_salt ‖ userId)` — never the raw user id |
| `subject_department` | VARCHAR(128) | yes | | RC1 | attribute snapshot as used by the decision |
| `subject_role` | VARCHAR(64) | yes | | RC1 | |
| `device_managed` | BOOLEAN | yes | | RC1 | `NULL` = unknown, evaluated fail-closed |
| `purpose_code` | VARCHAR(64) | yes | | RC1 | |
| `attribute_source` | VARCHAR(64) | yes | e.g. `ztna_identity_links`, `SCIM` | RC1 | T-23 |
| `attribute_observed_at` | TIMESTAMPTZ | yes | | RC1 | freshness |
| `direction` | VARCHAR(16) | no | CHECK in (`PROMPT`,`RESPONSE`,`TOOL_CALL`,`UPLOAD`) | RC1 | responses are classified too (Gate 4) |
| `channel` | VARCHAR(32) | no | CHECK in (`GATEWAY`,`INTERNAL_TOOL`,`EXTENSION`,`WEBHOOK`) | RC1 | |
| `content_sha256` | CHAR(64) | no | | RC1 | hash of the normalised content; **the content itself is RC0** |
| `content_bytes` | INT | no | | RC1 | size only |
| `labels` | JSONB | no | default `'[]'` | RC1 | `[{label, detector_key, detector_version, confidence, match_count}]` |
| `match_count` | INT | no | default 0 | RC1 | total across labels |
| `redacted_snippet` | VARCHAR(160) | yes | | RC1 | matched values replaced; the only content-shaped column |
| `normalisation_applied` | JSONB | no | default `'[]'` | RC1 | e.g. `["NFKC","STRIP_ZERO_WIDTH"]` (T-13) |
| `detector_set_version` | VARCHAR(64) | no | | RC1 | reproducibility (T-14) |
| `policy_id` | VARCHAR(128) | yes | FK `(tenant_id, policy_id) → aig_policies(tenant_id, id)` | RC1 | |
| `policy_version_id` | VARCHAR(128) | yes | FK `(tenant_id, policy_version_id) → aig_policy_versions(tenant_id, id)` | RC1 | |
| `decision_trace` | JSONB | yes | | RC1 | ordered entries `{step, input, outcome, source, observedAt}` — never includes content |
| `incident_ref` | VARCHAR(128) | yes | | RC1 | forward reference to the platform incident entity (ADR-003); no FK yet |
| `retention_class` | VARCHAR(32) | no | default `'RC1_EVENT_90D'` | RC1 | |
| `retention_until` | TIMESTAMPTZ | no | computed `occurred_at + 90 days` | RC1 | legal hold overrides (ADR-009) |
| `legal_hold` | BOOLEAN | no | default false | RC1 | blocks deletion |
| `occurred_at` | TIMESTAMPTZ | no | | RC1 | time at the enforcement point |
| `received_at` | TIMESTAMPTZ | no | default NOW() | RC1 | |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, idempotency_key)`, `(tenant_id, occurred_at DESC)`, `(tenant_id, application_id, occurred_at DESC)`, `(tenant_id, policy_id, occurred_at DESC)`, `(tenant_id, retention_until) WHERE legal_hold = false`, GIN `(tenant_id, labels)`.

RLS: four-policy shape. **No UPDATE policy for anything except `legal_hold` and `incident_ref`** — enforced by a trigger that rejects changes to `content_sha256`, `labels`, `match_count`, `occurred_at`, `tenant_id`.

Dead-letter note: when classification fails permanently, the dead letter stores `{event_id, integration_id, failure_reason, attempt_count, correlation_id}` only. It never stores the content, which is why AI Guardian cannot reuse `monitoring_dead_letters.payload` (`007:145-163`) unchanged.

### 3.7 `aig_enforcement_results` — truthful enforcement (Standing Rule 7)

**Extends** the ZTNA enforcement state machine (`server/services/ztna/ZtnaEnforcementService.ts:8-15`, `ztna_enforcement_actions`), mapped onto the AI Guardian result set.

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC1 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC1 | |
| `event_id` | VARCHAR(128) | no | FK `(tenant_id, event_id) → aig_events(tenant_id, id)` ON DELETE CASCADE | RC1 | |
| `decision_id` | VARCHAR(128) | no | UNIQUE(tenant_id, decision_id) | RC1 | |
| `requested_action` | VARCHAR(24) | no | CHECK in (`ALLOW`,`COACH`,`REDACT`,`BLOCK`,`REQUIRE_JUSTIFICATION`) | RC1 | what the PDP decided |
| `result` | VARCHAR(48) | no | CHECK in (`CONFIRMED_BLOCKED`,`CONFIRMED_REDACTED`,`CONFIRMED_ALLOWED`,`CONFIRMED_COACHED`,`ENFORCEMENT_REQUESTED_UNCONFIRMED`,`ENFORCEMENT_FAILED`,`NOT_ENFORCEABLE_MONITOR_ONLY`) | RC1 | **the only permitted vocabulary** |
| `confirmation_method` | VARCHAR(48) | yes | CHECK in (`GATEWAY_PRE_CALL`,`GATEWAY_POST_CALL`,`PROVIDER_READBACK`,`ADAPTER_UNSUPPORTED`) or NULL | RC1 | required for any `CONFIRMED_*` |
| `confirmation_evidence` | JSONB | yes | | RC1 | closed shape: `{observedAt, gatewayRequestId, providerCallMade: bool}` — never content |
| `requested_at` | TIMESTAMPTZ | no | | RC1 | |
| `confirmed_at` | TIMESTAMPTZ | yes | | RC1 | |
| `latency_ms` | INT | yes | | RC1 | measured, not estimated |
| `failure_reason` | VARCHAR(500) | yes | | RC1 | required when `ENFORCEMENT_FAILED` |
| `reconciled_at` | TIMESTAMPTZ | yes | | RC1 | reconciliation read (T-27) |
| `fail_mode_applied` | VARCHAR(24) | yes | | RC1 | which policy fail mode produced the outcome |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, decision_id)`, `(tenant_id, result, requested_at DESC)`, `(tenant_id, event_id)`, `(tenant_id, result) WHERE result = 'ENFORCEMENT_REQUESTED_UNCONFIRMED'`.

Constraint (the core truthfulness rule, enforced by the database, not the UI):

```sql
ALTER TABLE aig_enforcement_results ADD CONSTRAINT aig_enforcement_confirmation_required
  CHECK (
    result NOT LIKE 'CONFIRMED_%'
    OR (confirmed_at IS NOT NULL AND confirmation_method IS NOT NULL)
  );
ALTER TABLE aig_enforcement_results ADD CONSTRAINT aig_enforcement_failure_reason_required
  CHECK (result <> 'ENFORCEMENT_FAILED' OR failure_reason IS NOT NULL);
```

RLS: four-policy shape.

### 3.8 `aig_exceptions` — time-boxed human-approved exceptions

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC2 (365 d after close) | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC2 | |
| `policy_id` | VARCHAR(128) | no | FK `(tenant_id, policy_id) → aig_policies(tenant_id, id)` | RC2 | |
| `rule_id` | VARCHAR(128) | yes | FK `(tenant_id, rule_id) → aig_policy_rules(tenant_id, id)` | RC2 | NULL = whole policy |
| `application_id` | VARCHAR(128) | yes | FK | RC2 | |
| `subject_user_ref` | CHAR(64) | yes | | RC2 | hashed; NULL = tenant-wide (requires higher approval) |
| `justification` | VARCHAR(2000) | no | | RC2 | **human-written; no AI-generated approval** |
| `requested_by` | VARCHAR(320) | no | | RC2 | |
| `approved_by` | VARCHAR(320) | yes | | RC2 (anonymised) | must differ from `requested_by` |
| `status` | VARCHAR(24) | no | default `'PENDING'`; CHECK in (`PENDING`,`APPROVED`,`REJECTED`,`EXPIRED`,`REVOKED`) | RC2 | |
| `valid_from` / `valid_until` | TIMESTAMPTZ | yes | | RC2 | max 90 days per exception |
| `closed_at` | TIMESTAMPTZ | yes | | RC2 | starts the 365-day clock |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC2 | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, status, valid_until)`, `(tenant_id, policy_id, status)`.

Constraint: `CHECK (approved_by IS NULL OR approved_by <> requested_by)`.

RLS: four-policy shape.

### 3.9 `aig_reveal_requests` — two-person unmasking

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC2 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC2 | |
| `event_id` | VARCHAR(128) | no | FK `(tenant_id, event_id) → aig_events(tenant_id, id)` | RC2 | |
| `field` | VARCHAR(32) | no | CHECK in (`SUBJECT_USER`,`REDACTED_SNIPPET`,`APPLICATION`) | RC2 | which masked field |
| `reason_code` | VARCHAR(64) | no | | RC2 | controlled vocabulary |
| `reason_text` | VARCHAR(2000) | no | | RC2 | human-written |
| `requested_by` | VARCHAR(320) | no | | RC2 | |
| `requested_at` | TIMESTAMPTZ | no | default NOW() | RC2 | |
| `approved_by` | VARCHAR(320) | yes | | RC2 | **must differ** |
| `approved_at` | TIMESTAMPTZ | yes | | RC2 | |
| `status` | VARCHAR(24) | no | default `'PENDING'`; CHECK in (`PENDING`,`APPROVED`,`REJECTED`,`EXPIRED`,`REVOKED`) | RC2 | |
| `reveal_expires_at` | TIMESTAMPTZ | yes | | RC2 | ≤ 60 minutes after approval |
| `revealed_value_digest` | CHAR(64) | yes | | RC2 | hash of what was shown, so the act is provable without storing the value |
| `closed_at` | TIMESTAMPTZ | yes | | RC2 | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, status, requested_at DESC)`, `(tenant_id, event_id)`.

Constraints: `CHECK (approved_by IS NULL OR approved_by <> requested_by)`, `CHECK (status <> 'APPROVED' OR (approved_at IS NOT NULL AND reveal_expires_at IS NOT NULL))`.

Note: **the revealed value is never stored.** The response is produced at request time and the digest records that it happened. There is no column where an unmasked secret or PII value can persist.

RLS: four-policy shape.

### 3.10 `aig_integrations` — authorised channels

**Extends** the ZTNA adapter/binding concept (`server/services/ztna/adapters/IZtnaProviderAdapter.ts:34-78`) and live-monitoring `IntegrationBinding` (`signalNormalization.ts:32`). It also carries the coverage manifest as data.

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC4 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC4 | |
| `kind` | VARCHAR(32) | no | CHECK in (`AI_GATEWAY`,`OPENAI_COMPATIBLE`,`BROWSER_EXTENSION`,`SWG`,`CASB`,`ENDPOINT_DLP`,`SAAS_AUDIT`) | RC4 | |
| `name` | VARCHAR(255) | no | UNIQUE(tenant_id, name) | RC4 | |
| `status` | VARCHAR(24) | no | default `'DISABLED'`; CHECK in (`DISABLED`,`ENABLED`,`DEGRADED`,`REVOKED`) | RC4 | default off |
| `capabilities` | JSONB | no | default `'{}'` | RC4 | `{observe, decide, enforce, confirm, health}` booleans — the coverage manifest |
| `coverage_scope` | JSONB | no | default `'[]'` | RC4 | what traffic this integration actually sees, e.g. `["gateway_routes:/api/ai/*"]` |
| `config` | JSONB | no | default `'{}'` | RC4 | non-secret settings only |
| `credential_key_id` | VARCHAR(128) | yes | FK `(tenant_id, credential_key_id) → aig_integration_keys(tenant_id, id)` | RC4 | reference to the **active** key; the secret is never a column here |
| `last_health_at` | TIMESTAMPTZ | yes | | RC4 | |
| `last_health_status` | VARCHAR(24) | yes | CHECK in (`HEALTHY`,`DEGRADED`,`UNREACHABLE`,`NOT_IMPLEMENTED`) | RC4 | `NOT_IMPLEMENTED` is a first-class, honest value |
| `disabled_at` | TIMESTAMPTZ | yes | | RC4 | starts the 90-day key-destruction clock |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC4 | |
| `created_by` | VARCHAR(320) | no | | RC4 | |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, name)`, `(tenant_id, status, kind)`.

RLS: four-policy shape. Additionally, `SELECT` on this table returns rows without any secret material because **no secret column exists**.

### 3.11 `aig_integration_keys` — per-integration, per-tenant signing credentials (G-08, ADR-004)

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC4 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC4 | |
| `integration_id` | VARCHAR(128) | no | FK `(tenant_id, integration_id) → aig_integrations(tenant_id, id)` ON DELETE CASCADE | RC4 | |
| `key_ref` | VARCHAR(255) | no | UNIQUE(tenant_id, key_ref) | RC4 | opaque public identifier presented by the sender (`X-AIG-Key-Id`) |
| `wrapped_key_ref` | TEXT | no | | RC4 | **KMS-wrapped** secret reference — envelope-encrypted DEK produced by `IKmsProvider.wrapKey`; never the plaintext secret (ADR-005) |
| `kms_key_id` | VARCHAR(255) | no | | RC4 | which CMK wrapped it |
| `kms_key_version` | VARCHAR(64) | no | | RC4 | rotation provenance (T-47) |
| `algorithm` | VARCHAR(24) | no | default `'HMAC_SHA256'` | RC4 | matches the existing verifier (`ZtnaSecurityEventPipeline.ts:63-65`) |
| `state` | VARCHAR(24) | no | CHECK in (`ACTIVE`,`PENDING_ACTIVATION`,`RETIRED`) | RC4 | two `ACTIVE` keys allowed during rotation |
| `activated_at` | TIMESTAMPTZ | no | default NOW() | RC4 | |
| `retires_at` | TIMESTAMPTZ | yes | | RC4 | overlap window |
| `retired_at` | TIMESTAMPTZ | yes | | RC4 | |
| `created_by` | VARCHAR(320) | no | | RC4 | |
| `created_at` | TIMESTAMPTZ | no | default NOW() | RC4 | |

Indexes: `UNIQUE (tenant_id, id)`, `UNIQUE (tenant_id, key_ref)`, `(tenant_id, integration_id, state)`.

Constraint: at most two `ACTIVE` rows per integration — enforced by a partial unique index on `(tenant_id, integration_id) WHERE state = 'ACTIVE'` combined with a trigger, since a partial unique index cannot express "at most two".

RLS: four-policy shape. The service layer never returns `wrapped_key_ref` in any response (`06-api-contracts.md` §2).

### 3.12 `aig_coverage` — coverage snapshots (truthful metrics, Standing Rule 8)

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `snapshot_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |
| `integration_id` | VARCHAR(128) | yes | FK | RC3 | NULL = tenant-wide rollup |
| `window_start` / `window_end` | TIMESTAMPTZ | no | | RC3 | the period the numbers cover |
| `events_total` | INT | no | default 0 | RC3 | computed from `aig_events` |
| `events_covered` | INT | no | default 0 | RC3 | events from integrations whose capability is `observe` |
| `decisions_total` | INT | no | default 0 | RC3 | |
| `confirmed_total` | INT | no | default 0 | RC3 | from `aig_enforcement_results` |
| `unconfirmed_total` | INT | no | default 0 | RC3 | |
| `failed_total` | INT | no | default 0 | RC3 | |
| `not_enforceable_total` | INT | no | default 0 | RC3 | |
| `coverage_scope` | JSONB | no | default `'[]'` | RC3 | the human-readable scope this row measures — required for display |
| `gaps` | JSONB | no | default `'[]'` | RC3 | known uncovered surfaces, shown not hidden |
| `source_query_digest` | CHAR(64) | no | | RC3 | SHA-256 of the query definition, so a number can be reproduced |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, snapshot_at DESC)`, `(tenant_id, integration_id, snapshot_at DESC)`.

Rule: every row is written by the coverage computation, never seeded. A tenant with no data gets **no row** and the API returns `{available: false, reason: 'NO_DATA'}`, not zeros dressed as results.

RLS: four-policy shape.

### 3.13 `aig_control_mappings` — ISO 42001 traceability

**Extends** the existing SoA / control-library concept by reference only. `controlCode` values come **exclusively** from `src/data/iso42001MasterData.ts` (38 codes, `:304`–`:896`). The server copy `AUTHENTIC_ANNEX_A_CONTROLS` (`server/iso42001Routes.ts:156`) is deliberately not used (G-05).

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `id` | VARCHAR(128) | no | PK | RC3 | |
| `tenant_id` | VARCHAR(96) | no | UNIQUE(tenant_id, id) | RC3 | |
| `control_code` | VARCHAR(16) | no | UNIQUE(tenant_id, control_code, subject_type, subject_id) | RC3 | must exist in the master data; validated in the service layer and by a CHECK against a generated allow-list |
| `subject_type` | VARCHAR(32) | no | CHECK in (`POLICY`,`EVENT_TYPE`,`ENFORCEMENT_RESULT`,`INTEGRATION`,`INCIDENT_TYPE`,`COVERAGE`) | RC3 | what the control is evidenced by |
| `subject_id` | VARCHAR(128) | yes | | RC3 | NULL for a type-level mapping |
| `mapping_note` | VARCHAR(1000) | yes | | RC3 | human-written rationale |
| `status` | VARCHAR(32) | no | default `'PROPOSED_REQUIRES_GRC_REVIEW'`; CHECK in (`PROPOSED_REQUIRES_GRC_REVIEW`,`CONFIRMED_BY_REVIEWER`,`REJECTED`) | RC3 | **default is the only permitted starting state** |
| `reviewer_name` | VARCHAR(255) | yes | | RC3 | required by the CHECK when `CONFIRMED_BY_REVIEWER` |
| `reviewed_at` | TIMESTAMPTZ | yes | | RC3 | |
| `review_note` | VARCHAR(1000) | yes | | RC3 | |
| `created_at` / `updated_at` | TIMESTAMPTZ | no | default NOW() | RC3 | |
| `created_by` | VARCHAR(320) | no | | RC3 | |

Indexes: `UNIQUE (tenant_id, id)`, `(tenant_id, control_code, status)`, `(tenant_id, status)`.

Constraint: `CHECK (status <> 'CONFIRMED_BY_REVIEWER' OR (reviewer_name IS NOT NULL AND reviewed_at IS NOT NULL))`.

No AI process may set `status` to `CONFIRMED_BY_REVIEWER` — only a named human reviewer (Standing Rule 10). The UI must display `PROPOSED_REQUIRES_GRC_REVIEW` verbatim, and no screen may claim conformity.

RLS: four-policy shape.

### 3.14 `aig_feature_flags` — per-tenant enablement (all default OFF)

Proposed as its own table rather than reusing `ztna_feature_flags`, so two domains' keys never share a row (open item O-5).

| Column | Type | Null | Key / default | Retention | Notes |
|---|---|---|---|---|---|
| `tenant_id` | VARCHAR(96) | no | PK | RC4 | one row per tenant |
| `flags` | JSONB | no | default `'{}'` | RC4 | closed key set: `{enabled, coachingEnabled, blockingEnabled, captureEnabled, llmClassifierEnabled, notificationsEnabled, extensionEnabled}` |
| `updated_at` | TIMESTAMPTZ | no | default NOW() | RC4 | |
| `updated_by` | VARCHAR(320) | no | | RC4 | |

Default when no row exists: every flag `false`. Reuses the sanitise-and-audit pattern of `ZtnaFeatureFlagService.updateFlags` (`:63-109`): unknown keys rejected, non-boolean rejected, change audited with previous and new state.

RLS: four-policy shape on `tenant_id` (PK).

---

## 4. Table → existing entity map (per `02-integration-dependency-map.md` §2)

| New table | Extends / references | Not duplicating because |
|---|---|---|
| `aig_ai_applications` | `AISystemRecord` (`server/iso42001Routes.ts:64-77`) | One AI registry (G-07); the in-memory Map is replaced, not paralleled |
| `aig_policies`, `aig_policy_versions`, `aig_policy_rules` | ZTNA PDP **design** (`ZtnaPolicyEngine.ts:7-15`), not its rows | ZTNA rules model network access; reusing its tables would mix domains (ADR-002) |
| `aig_detectors` | New (no detector exists — "Not found in repository") | — |
| `aig_events` | live-monitoring job/idempotency/DLQ **mechanics**, not its payload storage | `monitoring_signals.payload` violates minimisation (G-13) |
| `aig_enforcement_results` | `ZtnaEnforcementService` state machine (`:8-15`) | Same truthful-enforcement semantics, different result vocabulary |
| `aig_exceptions` | Existing exception/waiver register concept (`src/components/policies/PolicyWaiverRegisterHub.tsx` UI) | Machine-enforceable exception needs policy linkage the UI register lacks |
| `aig_reveal_requests` | New | No reveal workflow exists ("Not found in repository") |
| `aig_integrations` | `IZtnaProviderAdapter.ts:34-78` surface + live-monitoring `IntegrationBinding` | Avoids a third adapter framework (G-17) |
| `aig_integration_keys` | ZTNA `credentialVaultKey` reference concept | Adds per-integration scope and rotation (G-08) |
| `aig_coverage` | `aig_events` / `aig_enforcement_results` aggregates | Metrics computed from stored records (Standing Rule 8) |
| `aig_control_mappings` | `src/data/iso42001MasterData.ts` codes; SoA concept | Reference by `controlCode` only (G-05) |
| `aig_feature_flags` | `ZtnaFeatureFlagService` pattern | Separate key space per module (O-5) |

---

## 5. Migration plan for D1 — **written, not applied**

Target file when approved: `server/db/migrations/013_ai_guardian_foundation.sql` (**not created in this gate**; no file was added under `server/db/migrations/`).

### 5.1 Forward

Order matters because of tenant-safe composite foreign keys.

```sql
-- 013_ai_guardian_foundation.sql  (FORWARD) — AI Guardian foundation
-- Prereq: 007 already defines get_current_tenant_id_text() (007:34-38). Reused, not redefined.
BEGIN;

-- 1. Registry
CREATE TABLE aig_ai_applications ( ... );                      -- §3.1
-- 2. Policies (header, then versions, then rules; header FKs current_version_id afterwards)
CREATE TABLE aig_policies ( ... );                              -- §3.2 (current_version_id nullable, FK added in step 3)
CREATE TABLE aig_policy_versions ( ... );                       -- §3.3
ALTER TABLE aig_policies
  ADD CONSTRAINT aig_policies_current_version_fk
  FOREIGN KEY (tenant_id, current_version_id) REFERENCES aig_policy_versions (tenant_id, id);
CREATE TABLE aig_policy_rules ( ... );                          -- §3.4
-- 3. Detectors
CREATE TABLE aig_detectors ( ... );                             -- §3.5
-- 4. Integrations and keys (keys first so integrations can reference the active key)
CREATE TABLE aig_integration_keys ( ... );                      -- §3.11
CREATE TABLE aig_integrations ( ... );                          -- §3.10
ALTER TABLE aig_integrations
  ADD CONSTRAINT aig_integrations_credential_fk
  FOREIGN KEY (tenant_id, credential_key_id) REFERENCES aig_integration_keys (tenant_id, id);
ALTER TABLE aig_integration_keys
  ADD CONSTRAINT aig_integration_keys_integration_fk
  FOREIGN KEY (tenant_id, integration_id) REFERENCES aig_integrations (tenant_id, id) ON DELETE CASCADE;
-- (the two references are mutually dependent; both FKs are added after both tables exist)
-- 5. Events and results
CREATE TABLE aig_events ( ... );                                -- §3.6
CREATE TABLE aig_enforcement_results ( ... );                   -- §3.7
-- 6. Case records
CREATE TABLE aig_exceptions ( ... );                            -- §3.8
CREATE TABLE aig_reveal_requests ( ... );                       -- §3.9
-- 7. Coverage and traceability
CREATE TABLE aig_coverage ( ... );                              -- §3.12
CREATE TABLE aig_control_mappings ( ... );                      -- §3.13
-- 8. Enablement
CREATE TABLE aig_feature_flags ( ... );                         -- §3.14

-- 9. RLS for every aig_ table (same loop shape as 007:305-333; FORCE, no platform-admin bypass)
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'aig_ai_applications','aig_policies','aig_policy_versions','aig_policy_rules','aig_detectors',
    'aig_events','aig_enforcement_results','aig_exceptions','aig_reveal_requests',
    'aig_integrations','aig_integration_keys','aig_coverage','aig_control_mappings','aig_feature_flags'
  ]
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR SELECT USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());', t || '_sel', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR INSERT WITH CHECK (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());', t || '_ins', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR UPDATE USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text()) WITH CHECK (tenant_id = get_current_tenant_id_text());', t || '_upd', t);
    EXECUTE format('CREATE POLICY %I ON %I FOR DELETE USING (get_current_tenant_id_text() IS NOT NULL AND tenant_id = get_current_tenant_id_text());', t || '_del', t);
  END LOOP;
END $$;

-- 10. Immutability triggers (policy versions, event integrity columns)
CREATE OR REPLACE FUNCTION aig_reject_published_version_change() RETURNS TRIGGER AS $$
BEGIN
  IF OLD.state = 'PUBLISHED' AND NEW.state = 'PUBLISHED'
     AND (NEW.rules_digest <> OLD.rules_digest OR NEW.published_at <> OLD.published_at) THEN
    RAISE EXCEPTION 'aig_policy_versions rows are immutable once PUBLISHED';
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER aig_policy_versions_immutable
  BEFORE UPDATE ON aig_policy_versions
  FOR EACH ROW EXECUTE FUNCTION aig_reject_published_version_change();

CREATE OR REPLACE FUNCTION aig_protect_event_integrity() RETURNS TRIGGER AS $$
BEGIN
  IF NEW.tenant_id <> OLD.tenant_id
     OR NEW.content_sha256 <> OLD.content_sha256
     OR NEW.labels::text <> OLD.labels::text
     OR NEW.match_count <> OLD.match_count
     OR NEW.occurred_at <> OLD.occurred_at THEN
    RAISE EXCEPTION 'aig_events integrity columns are immutable';
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;
CREATE TRIGGER aig_events_integrity
  BEFORE UPDATE ON aig_events
  FOR EACH ROW EXECUTE FUNCTION aig_protect_event_integrity();

COMMIT;
```

Rollback of the schema is safe because nothing existing is altered:

```sql
-- 013_ai_guardian_foundation.sql  (ROLLBACK)
BEGIN;
DROP TRIGGER IF EXISTS aig_events_integrity ON aig_events;
DROP TRIGGER IF EXISTS aig_policy_versions_immutable ON aig_policy_versions;
DROP FUNCTION IF EXISTS aig_protect_event_integrity();
DROP FUNCTION IF EXISTS aig_reject_published_version_change();
DROP TABLE IF EXISTS aig_control_mappings, aig_coverage, aig_reveal_requests, aig_exceptions,
  aig_enforcement_results, aig_events, aig_integrations, aig_integration_keys,
  aig_detectors, aig_policy_rules, aig_policy_versions, aig_policies,
  aig_ai_applications, aig_feature_flags;
COMMIT;
-- get_current_tenant_id_text() is NOT dropped: it predates this migration (007) and is shared.
```

### 5.2 Safety properties of the plan

| Property | How |
|---|---|
| Additive only | No `ALTER` on any pre-existing table. No column, index or policy of another module is touched. |
| Reversible | Rollback drops only objects created by 013. The shared session helper is untouched. |
| Fails closed | If `app.current_tenant_id` is unset, policies match nothing (`get_current_tenant_id_text() IS NOT NULL`). |
| Verifiable before use | A PostgreSQL integration test must run: two sessions, two tenants, read/write/update/delete cross-tenant attempts, each expected to affect 0 rows or raise. Until that passes, `aig_` features stay behind default-OFF flags. |
| SQLite test mode | Tables mirrored by the repository factory with the same columns; the repository guard substitutes for RLS. A test asserts every `aig_` repository method rejects a missing tenant (`ISO-13`). |

### 5.3 Not applied

At the end of this gate no migration file exists, no DDL was executed, and the database is unchanged. Verified with `git status --porcelain` (§7 of the Gate report).

---

## 6. Column retention summary (quick reference)

| Table | Class | Deleted / anonymised at |
|---|---|---|
| `aig_ai_applications` | RC3_CONFIG_7Y | anonymise `created_by`/`updated_by` at 7 y |
| `aig_policies` | RC3 | anonymise actor emails at 7 y |
| `aig_policy_versions` | RC3 | immutable; anonymise actor emails at 7 y |
| `aig_policy_rules` | RC3 | with parent version |
| `aig_detectors` | RC3 | never holds terms or values |
| `aig_events` | RC1_EVENT_90D | hard delete at `retention_until` unless `legal_hold` |
| `aig_enforcement_results` | RC1_EVENT_90D | cascade with the event |
| `aig_exceptions` | RC2_CASE_365D | 365 d after `closed_at` |
| `aig_reveal_requests` | RC2_CASE_365D | 365 d after `closed_at`; digest only, never the value |
| `aig_integrations` | RC4_INTEGRATION | keys destroyed 90 d after `disabled_at`; row retained |
| `aig_integration_keys` | RC4_INTEGRATION | wrapped key destroyed 90 d after retirement |
| `aig_coverage` | RC3_CONFIG_7Y | snapshots retained for trend and evidence |
| `aig_control_mappings` | RC3_CONFIG_7Y | retained as traceability evidence |
| `aig_feature_flags` | RC4_INTEGRATION | current state only |

## 7. Accepted design risks

| Risk | Why accepted | Mitigation |
|---|---|---|
| Two FK directions between `aig_integrations` and `aig_integration_keys` | Needed so an integration points at its active key while keys cascade from their integration | Both constraints added after both tables exist; delete restricted to the CASCADE direction only |
| `JSONB` columns (`conditions`, `capability manifest`, `labels`) | Closed shapes are cheaper to evolve than many narrow tables, and none may hold content | Validate in the service layer; no content keys permitted; review at Gate 3e |
| `aig_coverage` can be recomputed from events | Duplication of derived numbers | Justified by Standing Rule 8 (auditable, reproducible snapshot with a query digest); never seeded |
| Tenant ids are strings, not UUIDs | Inherited product reality | Uses `get_current_tenant_id_text()` (`007:34-38`), not the UUID variant in `002:15-17` |
