# 06 — Professional GRC Journey (Mode B)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Reference customers | Scenario C (enterprise with CISO & GRC department), Scenario E (ISO/IEC 27001 + 27701 + 42001 simultaneously), Scenario F (multi-department) |
| Principle | Same engine as Mode A; guidance collapsed by default; direct module access, bulk operations and configuration exposed. |

## 1. Journey

```mermaid
flowchart LR
  A["Register / SSO"] --> B["Choose Mode B<br/>(or import existing programme)"]
  B --> C["Import: users (SCIM), departments,<br/>assets, risks, controls, policies, evidence index"]
  C --> D["Select frameworks<br/>(multi-select by objective)"]
  D --> E["Unified control mapping review<br/>(overlaps, conflicts, expert flags)"]
  E --> F["Configure methodology<br/>(risk scales, appetite, approval chains)"]
  F --> G["Generate roadmap per framework<br/>+ consolidated programme view"]
  G --> H["Operate: risks, controls, SoA per framework,<br/>evidence once → many requirements"]
  H --> I["Audit cycle: internal audits, CAPA,<br/>management review"]
  I --> J["Executive & board reporting"]
  J --> K["Optional: switch to Mode C on certification"]
```

## 2. Step specification

| # | Step | What differs from Mode A | Existing capability | Gap / change |
|---|---|---|---|---|
| 1 | Sign-in | SSO and SCIM expected | SCIM routes (`scimRoutes.ts`), federation service (simulated) | Real OIDC/SAML (doc 12) |
| 2 | Mode selection | Recommender suggests B when "GRC team = yes" | — | New |
| 3 | Import existing programme | CSV/XLSX import with preview & confirm; mapping wizard; nothing becomes "approved" on import without attestation | `onboardingRoutes` `/import/preview`, `/import/confirm` | Extend to risks, controls, policies; record provenance `source=import` |
| 4 | Multi-framework selection | Select several; see shared vs unique requirements count | Catalogue (M06), crosswalk (M12) | Applicability review per framework |
| 5 | Unified control mapping | One tenant control satisfies N requirements; mapping strength (equivalent / partial / related) with source; expert-review flag on uncertain mappings | `frameworkMappingData.ts`, `MultiFrameworkHarmonizer.tsx`, cross-framework tests (13/13) | Persist mappings as data with version and provenance; require reviewer approval of tenant-specific mappings |
| 6 | Methodology configuration | Risk scales, criteria, appetite **per tenant**; approval chains | `ConfigurableRiskMatrix`, appetite engine | Fix `'GLOBAL'` appetite key (F-11); persist methodology versions |
| 7 | Roadmap | Per-framework roadmaps merged into a programme with shared activities de-duplicated; sequencing override allowed with reason (audit-logged) | Journey stage gating | Activity DAG + override log |
| 8 | Operate | Direct module access, bulk assign, saved views, filters, CSV export | Workspaces | Server-side pagination/filtering; permission-aware bulk actions |
| 9 | SoA per framework | ISO/IEC 27001 SoA, ISO/IEC 27701 SoA (controller/processor), ISO/IEC 42001 SoA, each baseline-frozen | `SoAGovernanceEngine`, `iso27701_soa`, `iso42001_soa` | Common SoA model keyed by framework |
| 10 | Evidence reuse | Upload once, link to many requirements; reviewer approves per requirement context | Evidence fabric services | Unified evidence + `evidence_links` (doc 09) |
| 11 | Audit cycle | Programme across frameworks; integrated audit option; ISO 19011 sampling | Audit workspace, sampling calculator | Server persistence |
| 12 | Reporting | Board/CISO packs generated from live data | Exporters | Remove hard-coded scores (F-08) |

## 3. Multi-framework management (Scenario E)

| Concern | Design |
|---|---|
| Scope | Each framework has its own scope statement; ISO/IEC 27701 extends the ISO/IEC 27001 ISMS (PIMS); ISO/IEC 42001 has its own AIMS scope (AI systems inventory). |
| Shared management-system clauses | Clauses 4–10 activities (context, leadership, planning, support, operation, evaluation, improvement) are generated once and tagged to all three frameworks when content is shared; framework-specific deltas generate separate activities. |
| Controls | Annex A sets remain distinct catalogues; the tenant control library links to many. Mapping assertions marked **"requires expert review"** until approved by a qualified reviewer. |
| Risk | One risk register; AI-specific risk and impact assessment (ISO/IEC 42001 6.1.2–6.1.4) uses the AI-SIA capability already in `iso42001Routes.ts`; privacy risks tagged for PIMS. |
| Progress | Reported per framework; no blended "overall %" across frameworks unless the formula is shown (doc 14 §5). |
| Edition control | Framework content is versioned (e.g. ISO/IEC 27701:2019 vs 2025) — edition is a tenant choice, migration is an explicit project. |

## 4. Multi-department operation (Scenario F)

| Concern | Design |
|---|---|
| Ownership | Every activity, risk, control implementation and evidence request carries `department_id` and owner. |
| Access | Department Heads see only their departments (ABAC enforced in repository queries and RLS — doc 12). |
| Escalation | Overdue items escalate Dept Head → GRC Manager → CISO per configurable SLA. |
| Reporting | Department league table based on approved activities, not uploads. |

## 5. Expert credibility requirements

1. Every computed number has a "How is this calculated?" link (formula + included records).
2. Clause/control references displayed with edition.
3. Methodology and mapping changes are versioned and audit-logged.
4. Experts can export raw data (CSV/XLSX) for independent analysis.
