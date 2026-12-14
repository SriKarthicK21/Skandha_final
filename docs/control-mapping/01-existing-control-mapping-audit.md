# Control Mapping Engine — Iteration 1: Existing Control Mapping Audit

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Method | Source inspection + live authenticated probes against `tsx server.ts` on :3000 with a real `tenant_skanda` token |
| Not covered this iteration | UI click-through (no browser session in this iteration), PostgreSQL query plans (no reachable instance), accessibility scan |
| Status labels | Implemented and verified · Implemented, not fully verified · Partially implemented · Not implemented · Blocked by external dependency |

---

## 1. Verification matrix

| Screen / route | Endpoint | Entities | Works end to end? | Evidence | Status |
|---|---|---|---|---|---|
| Cross-framework workspace (`crosswalk` → `CrossFrameworkInheritedComplianceWorkspace.tsx`) | `GET /api/v1/cross-framework/dashboard` | in-memory `mappings`, `evidenceVault`, `qualifications` | Returns 200 with numbers, but the numbers come from a seed, not from the tenant | live body (§2 CM-P0-01) | **Partially implemented** |
| Mapping list | `GET /api/v1/cross-framework/mappings` | same | 200, `count: 15` of seeded rows for a tenant with no data | live body | **Partially implemented** |
| Create mapping | `POST /api/v1/cross-framework/mappings` | same | Accepts any body, including `verificationStatus: "VERIFIED"`; no second reviewer | `server/crossFrameworkComplianceRoutes.ts:56-72`; `CrossFrameworkComplianceEngine.ts:107-140` | **Partially implemented** (write path ungoverned) |
| Evidence registry | `GET/POST /api/v1/cross-framework/evidence` | `governed_evidence_vault` (declared) | In-memory only; no persistence, no file handling | `server/crossFrameworkComplianceRoutes.ts:75-102` | **Partially implemented** |
| 8-dimension qualification | `POST /api/v1/cross-framework/qualify` | `evidence_qualification_evaluations` (declared) | Deterministic scoring implemented in memory | `CrossFrameworkComplianceEngine.ts:200-330` | **Implemented, not fully verified** (no persistence) |
| Independent assessment | `GET /api/v1/cross-framework/assess/:frameworkCode` | `independent_framework_assessments` (declared) | Produces a percentage, but the denominator is the mapping set, not the framework | `CrossFrameworkComplianceEngine.ts:339-461` | **Partially implemented** (wrong denominator) |
| Reassessment | `POST /api/v1/cross-framework/reassess` | `change_impact_reassessment_events` (declared) | Implemented in memory | `CrossFrameworkComplianceEngine.ts:466-600` | **Implemented, not fully verified** |
| Canonical controls | `GET /api/v1/canonical/controls/implementations` | SQL `tenant_control_implementations` | Returns data from the JSON/SQLite store | live probe earlier (401 before auth fix, now token-scoped) | **Implemented, not fully verified** |
| Control lineage | `GET /api/v1/controls/:code/lineage` | `evidence_assertions`, `control_tests` | Implemented | `server/apiV1Routes.ts:1611` | **Implemented, not fully verified** |
| SoA governance | `POST /api/v1/governance-foundation/soa/publish`, `/soa/baselines`, `/soa/exclusions/*` | `soa_baseline_controls`, SoA baselines | Implemented with hashing | `server/governanceFoundationRoutes.ts:41-186` | **Implemented, not fully verified** |
| Framework crosswalk widget | none (static import) | `src/data/frameworkMappingData.ts` | Renders hand-typed "EXACT_EQUIVALENT" pairs client-side | `src/components/dashboard/FrameworkMappingWidget.tsx` | **Partially implemented** (static data) |
| Mapping explorer | none (client engine) | `MappingExplorerEngine` over static data | Client-side computation | `src/services/grc/MappingExplorerEngine.ts:1-1477` | **Partially implemented** |

---

## 2. Findings register

### CM-P0-01 — Fabricated crosswalk is served as live tenant data

| Field | Value |
|---|---|
| Module | Cross-framework engine (`src/services/compliance/CrossFrameworkComplianceEngine.ts`) |
| Description | Every tenant partition is seeded on first access with 15 mappings, 5 evidence artefacts, named humans who never reviewed anything, and a certification claim that has no supporting record. The dashboard labels this as the tenant's live persisted data. |
| Evidence | `CrossFrameworkComplianceEngine.ts:61-75` (`ensureTenantInitialized` → `seedTenantBaseline`); seeds at `:726-1035` (15 `MAP-*` records, 5 controls × 3 frameworks) and `:1042-1250` (5 `EVID-*` artefacts); seed fields include `reviewer: { name: 'Sarah Chen', role: 'Director IAM & Auditor Lead', reviewedAt: '2026-08-15' }`, `provenance: 'SKANDA Certified Mapping Registry v2.4'`, `verificationStatus: 'VERIFIED'`. Live `GET /api/v1/cross-framework/dashboard` returns `"dataSource":"Persisted Sovereign Data Store (SQLite / PostgreSQL)","isLiveTenantData":true`, `"estimatedAuditHoursSaved":160`, ISO readiness 80%, SOC 2 70% for a tenant holding no such records. |
| Root cause | A demo fixture was placed in the production read path and no contract distinguishes seeded from tenant data. |
| Impact | A customer is shown pre-validated equivalence mappings, a named reviewer, and a readiness percentage that no human produced. This is the exact failure mode the mandate forbids (fabricated mappings, unvalidated equivalence, false provenance). |
| Fix | Not yet changed. Requires the new engine + library to be wired, then removal/quarantine of the seed. Recorded as the first implementation item (cycle 1). |
| Status | **Open — P0** |

### CM-P0-02 — Framework readiness uses the mapping set as its denominator

| Field | Value |
|---|---|
| Description | `evaluateFrameworkIndependently` iterates `getMappingsByFramework()` — the mappings that exist — and computes `readiness = (supported + partial*0.5) / mappings.length`. Requirements with no mapping are invisible. Every requirement is also recorded as `applicability: 'APPLICABLE'` unconditionally, so the Statement of Applicability has no role in the calculation. |
| Evidence | `CrossFrameworkComplianceEngine.ts:339-461`; formula at `:444`; hardcoded applicability at `:421` (inside the result push) and in the no-evidence branch at `:386`. Live result: ISO 27001 "80%" from 4 supported of 5 mapped, while the framework has 93 Annex A controls. |
| Root cause | Readiness was designed over the demo crosswalk rather than over the framework's requirement universe. |
| Impact | Readiness is overstated by construction; a tenant that maps five controls perfectly is shown ~100% against 93-control frameworks. Auditors would reject this figure. |
| Status | **Open — P0** |

### CM-P0-03 — A mapping can be written as VERIFIED by any caller, with no second person

| Field | Value |
|---|---|
| Description | `POST /api/v1/cross-framework/mappings` passes the request body straight to `upsertMapping`, which stores `verificationStatus`, `reviewer` and `provenance` as supplied. No four-eyes check, no requirement-existence check, no schema validation, and `actor` defaults to the literal string `'Principal Compliance Architect'`. |
| Evidence | `server/crossFrameworkComplianceRoutes.ts:56-72`; `CrossFrameworkComplianceEngine.ts:107-140` (upsert accepts an actor string and appends history). |
| Impact | A client can insert an EQUIVALENT/VERIFIED mapping and immediately raise its own readiness. Mapping governance (Phase D) is absent. |
| Status | **Open — P0** |

### CM-P0-04 — RLS policies read a session variable the platform never sets

| Field | Value |
|---|---|
| Description | Migration 009 policies compare `tenant_id = current_setting('app.current_tenant', true)`. The platform's tenant guard sets `app.tenant_id` **and** `app.current_tenant_id`. Nothing sets `app.current_tenant`. |
| Evidence | `server/db/migrations/009_cross_framework_compliance_engine.sql:150-170`; `server/lib/tenantGuard.ts` `withTenantScope()` → `set_config('app.tenant_id', …), set_config('app.current_tenant_id', …)`; decision log D15. |
| Impact | On PostgreSQL with RLS enabled, these five tables return zero rows for every tenant (fail-closed but functionally broken); if an operator "fixes" it by disabling RLS, isolation is lost. Locally it is invisible because SQLite has no RLS. |
| Status | **Open — P0** (schema defect, not yet applied anywhere; no data to migrate) |

### CM-P1-01 — Four representations of the same domain

| Field | Value |
|---|---|
| Description | Canonical SQL (001), cross-framework SQL (009), an in-memory engine, and a static client dataset each define frameworks/mappings with different vocabularies and no shared identifiers. |
| Evidence | §2 of `00-iteration-0-baseline.md`; vocabularies: `FULL/PARTIAL/SUPPORTING/NO_MAPPING` (009:36), `EXACT_EQUIVALENT/SUPERSET/SUBSET/RELATED_OVERLAP` (`frameworkMappingData.ts:14-18`), `EQUIVALENT/PARTIAL_ALIGNMENT/RELATED/DEPENDENT` (mandate). |
| Impact | "Which mapping is authoritative?" has no answer; fixes applied to one path do not reach the others. |
| Status | **Open — P1** |

### CM-P1-02 — Framework list is a database CHECK constraint

| Field | Value |
|---|---|
| Description | `framework_code` is constrained to `('ISO_27001_2022','SOC_2_TYPE_2','MAS_TRM_2021')`; the engine's method signatures use the same union. |
| Evidence | `009_…sql:26-27`; `CrossFrameworkComplianceEngine.ts:80-90`. |
| Impact | Adding ISO 27701/42001, NIST CSF, CIS v8 or a regional law requires a migration and code change, contradicting "data import plus configuration". |
| Status | **Open — P1** |

### CM-P1-03 — Static "EXACT_EQUIVALENT" pairs presented without validation

| Field | Value |
|---|---|
| Description | 14 hand-typed pairs in `ISO27001_VS_SOC2_PAIR` etc. are labelled `EXACT_EQUIVALENT` with no rationale field, no reviewer, no version and no validation state, and are rendered by `FrameworkMappingWidget`. |
| Evidence | `src/data/frameworkMappingData.ts:294-1000` (pairs), `:14-18` (types); consumer `src/components/dashboard/FrameworkMappingWidget.tsx`. |
| Impact | Claims of exact equivalence between standards are made without human validation — the mandate's "never auto-mark equivalence" rule is broken by static data. |
| Status | **Open — P1** |

### CM-P1-04 — Fabricated framework "control counts"

| Field | Value |
|---|---|
| Description | The client dataset asserts counts that are wrong or category-confused: SOC 2 "64 controls" (SOC 2 is criteria + points of focus, not a control count), NIST CSF "106 controls" (106 **subcategories**), PCI DSS "78" (12 principal requirements), MAS TRM "94" (needs verification), and DPDP "42 controls" — DPDP is a statute with obligations, not controls. |
| Evidence | `src/data/frameworkMappingData.ts:99` (93), `:118` (64), `:137` (106), `:156` (94), `:175` (38), `:194` (78), `:213` (42). |
| Impact | Coverage and gap arithmetic displayed to customers rests on invented denominators. |
| Status | **Open — P1**, each count marked **Needs verification** against the official publication |

### CM-P1-05 — Assessment reporting period is hard-coded

`startDate: '2026-04-01'`, `endDate: '2026-10-18'` appear at `CrossFrameworkComplianceEngine.ts:453-454`, `:662-663`, `:1059` and are returned as the tenant's reporting period. **Open — P1.**

### CM-P1-06 — Every engine method defaults to the demo tenant

Signatures default to `tenantId: string = 'tenant-acme-corp'` (`CrossFrameworkComplianceEngine.ts:80-100`, and the constructor seeds that tenant at `:52`). A call that forgets the tenant reads another tenant's partition. **Open — P1** (the HTTP layer passes the token tenant, so no live leak was observed, but the default is a trap).

### CM-P1-07 — Mapping rows carry framework text inline, with no licence record

`cross_framework_mappings.requirement_title VARCHAR(256) NOT NULL` (`009_…sql:34`) stores the requirement title; the seeded rows store `requirementTitle: 'Access Control'` for A.5.15 (`:730`). No licence entry exists for ISO/IEC text. **Open — P1** (licensing exposure; see `03-content-provenance-register.md`).

### CM-P1-08 — No requirement foreign key; mappings cannot be integrity-checked

Migration 009 has no `requirements` table and no foreign key; `requirement_id` is a free string. Canonical 001 does have `requirements` (`001_canonical_schema.sql:146-164`) but the two are not connected. **Open — P1.**

### CM-P1-09 — Mapping history is an unsealed JSON array

`history JSONB DEFAULT '[]'` with append-only intent but no hash chain, no actor identity from the token, and no immutability guarantee. Canonical `audit_logs` exists but is not used by this path. **Open — P1.**

### CM-P2-01 — List endpoints are unbounded

`GET /mappings` and `GET /evidence` return all rows with no pagination, filtering or sorting (`crossFrameworkComplianceRoutes.ts:39-54`, `:75-84`). **Open — P2.**

### CM-P2-02 — Applicability has no decision record anywhere

There is no per-tenant, per-requirement applicability entity with justification, second approver and review date; the SoA workflow (`governanceFoundationRoutes.ts:141-186`) stores exclusions but does not feed the readiness calculation. **Open — P2.**

### CM-P3-01 — Duplicate crosswalk screens

`src/components/modules/CrossFrameworkCrosswalkModule.tsx` and `src/components/mas/CrossFrameworkCrosswalkModule.tsx` both exist. **Open — P3.**

---

## 3. What is genuinely good and must be preserved

| Capability | Why it matters | Evidence |
|---|---|---|
| 8-dimension evidence qualification (relevance, scope, period, freshness, completeness, provenance, authenticity, testing) with explicit weights | The right *shape* for evidence sufficiency; better than a boolean | `CrossFrameworkComplianceEngine.ts:236-330` |
| Change-impact reassessment that records before/after status and creates remediation tasks | Matches the mandate's asynchronous recalculation requirement | `:466-600` |
| Canonical evidence assertions with SHA-256 and requirement/framework codes | A real traceability backbone to build on | `001_canonical_schema.sql:275-301` |
| SoA baseline hashing + exclusion sign-off workflow | Governance precedent for four-eyes approvals | `server/services/SoAGovernanceEngine.ts`; `governanceFoundationRoutes.ts:41-186` |
| Server-side tenant from token on this router | Isolation correct after cycle 1 | `crossFrameworkComplianceRoutes.ts:24-32` |

None of these are overwritten by this work; the new engine is additive and the migration plan (design doc §7) retires the seed rather than the capability.

---

## 4. Summary

| Severity | Open | Fixed this iteration |
|---|---|---|
| P0 | 4 (CM-P0-01…04) | 0 |
| P1 | 9 | 0 |
| P2 | 2 | 0 |
| P3 | 1 | 0 |

The single most important statement: **the current cross-framework engine reports percentages that no human validated, over a denominator it chose itself, from data it invented.** It must not be shown to a customer until CM-P0-01 and CM-P0-02 are closed.
