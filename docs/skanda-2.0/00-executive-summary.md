# 00 — Executive Summary (SKANDA 2.0, Phase 1)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Baseline | `HEAD 8fdc701` + uncommitted working tree (35 modified files) |
| Prior documents | Earlier deliverables 01–24 moved to `docs/skanda-2.0/_superseded-gate1-2.1/` (not deleted); corrections in doc 01 §9 |

## 1. Overall findings

SKANDA has substantial, credible GRC domain logic — authentic ISO/IEC 27001:2022 (93 controls) and ISO/IEC 42001:2023 (38 controls) catalogues, a persisted SoA governance engine with dual-custody exclusions, CAPA and management-review engines, a hash-chained append-only audit ledger, and a well-tested ZTNA module. All 14 test suites pass (409 assertions).

It is not yet a multi-tenant SaaS. The records users work with live in browser state seeded with demo data and are mirrored to one JSON file shared by all tenants. Server persistence is split across SQLite, JSON files, ~107 in-memory stores and a PostgreSQL "repository" that delegates to JSON. MFA and SSO are simulated in the browser. Tenant identity is taken from client input on 15 routers, and authorisation exists on about 6 of 31. Dashboards show hard-coded 96.4 % readiness. Five Critical findings make the platform unsafe for external customers today.

The vision is achievable on this codebase, because most domain logic can be kept. It needs a **Phase 1.5 Platform Foundation** (estimated 10–14 engineer-weeks) before the guided-experience phases start.

## 2. Top 10 risks

| # | Risk | Severity | Evidence | Recommended action |
|---|---|---|---|---|
| 1 | Global cross-tenant persistence blob (read/overwrite all tenants) | Critical | `server.ts:659-729`; `GRCContext.tsx:1600-1661` | Auth + tenant scope now; retire via entity import (doc 09 §5) |
| 2 | Public webhook accepts unsigned events into any tenant and broadcasts them | Critical | `server.ts:129, 1520-1590` | Server-held per-connector secrets; reject unsigned |
| 3 | Evidence upload: body `tenantId` → cross-tenant write and path traversal | Critical | `canonicalGrcRoutes.ts:177`; `SecureEvidenceService.ts:199` | Tenant from token; server-generated keys |
| 4 | MFA/SSO simulated client-side; sandbox personas accept any password | Critical | `identityGatewayService.ts:183-194, 379, 394, 494, 677-684` | Server MFA/OIDC/SAML; exclude simulation from prod |
| 5 | Absent tenant header → shared default tenant buckets in production | Critical | `implementationRoutes.ts:13-15` + 14 routers | Context-only tenant, fail closed |
| 6 | Auth gate off outside `NODE_ENV=production`; authZ on ~6/31 routers; actor from headers | High | `server.ts:147-165`; `implementationRoutes.ts:17-19` | Deny-by-default route registry |
| 7 | Hard-coded compliance scores presented as tenant posture | High | `ComplianceHealthService.ts:52-242`; `server.ts:4621` | Computed metrics with formulas |
| 8 | Four sources of truth; key engines lose state on restart; PostgreSQL facade, RLS never active | High | doc 09 §1 | Single system of record + migration runner |
| 9 | Fallback literal secrets; simulated KMS; EICAR-only malware scan; unsigned Stripe webhook | High | doc 01 F-12–F-14 | Secrets manager; real scanner; signature checks |
| 10 | AI without retrieval grounding, tenant-scoped caching, audit logging or review state | Medium–High | `server.ts:4614-4690` | AI gateway per doc 11 |

## 3. Key decisions needed from the product owner

| # | Decision | Options | Recommendation |
|---|---|---|---|
| D1 | System of record for SaaS | (a) PostgreSQL with RLS, SQLite for desktop · (b) SQLite only · (c) keep JSON + SQLite | **(a)** |
| D2 | Insert Phase 1.5 Platform Foundation before Phase 2? | Yes / proceed to UX first | **Yes**. Guided UX on the current data model would show demo data and cross-tenant state |
| D3 | Future of the Electron desktop edition | Keep as single-tenant edition · freeze · retire | **Keep, single-tenant, same codebase**; SaaS is the primary target |
| D4 | Demo/sandbox mode | Separate demo tenant on the server · keep client personas | **Server demo tenant**; remove client personas from production builds |
| D5 | AI provider terms | Enterprise endpoint with no-training/retention terms · current key | **Enterprise endpoint** before customer data reaches the model |
| D6 | Retrieval store | pgvector on PostgreSQL (RLS) · external vector DB | **pgvector** (one isolation model) |
| D7 | ISO/IEC 27701 edition | 2019 (current content) · 2025 · both | **Both, versioned**; 2019 retained for existing certificates (confirm market need) |
| D8 | Default mode for existing tenants | B · A | **B**, to preserve current behaviour |
| D9 | Regional/adjacent modules (MAS TRM, BrandGuard, ZTNA) | Core · add-ons | **Entitlement-gated add-ons**, frozen for new features during Phases 1.5–7 |
| D10 | Uncommitted ZTNA changes | Commit/branch before 1.5 | **Commit or branch first** |

## 4. Recommended phase sequence

1.5 Platform foundation → 2 Journeys & design system → 3 Onboarding & modes → 4 Discovery → 5 Frameworks/mapping/roadmap → 6 Guided workspace (with 9 RBAC/ABAC in parallel) → 7 Navigation & dashboards → 8 Copilot → 10 Continuous compliance → 11 Security validation → 12 Release. Indicative 63–85 engineer-weeks (estimate, doc 13).

## 5. Deliverables index

| # | File |
|---|---|
| 00 | `00-executive-summary.md` |
| 01 | `01-existing-architecture-assessment.md` |
| 02 | `02-module-feature-inventory.md` |
| 03 | `03-navigation-mapping.md` (includes the full register of 375 keys) |
| 04 | `04-customer-persona-analysis.md` |
| 05 | `05-first-time-customer-journey.md` |
| 06 | `06-professional-grc-journey.md` |
| 07 | `07-already-certified-journey.md` |
| 08 | `08-screen-ux-specification.md` |
| 09 | `09-database-impact-assessment.md` |
| 10 | `10-api-impact-assessment.md` |
| 11 | `11-ai-copilot-architecture.md` |
| 12 | `12-multi-tenant-security-impact-assessment.md` |
| 13 | `13-phased-implementation-roadmap.md` |
| 14 | `14-acceptance-criteria-testing-strategy.md` |
| 15 | `15-feature-experience-mapping.md` |

## 6. Assumptions and open questions

| # | Item | Type |
|---|---|---|
| Q1 | Is any internet-reachable deployment (e.g. the AI Studio app named in the README) running without `NODE_ENV=production`? If so, Findings 1–6 are exploitable now. | Open question, **urgent** |
| Q2 | Are there real customer records in any `data/grc_database.json` outside this workstation? | Open question |
| Q3 | Gemini model IDs in code (`gemini-3.8-flash`, `gemini-3.5-transcribe`, `gemini-3.1-pro-preview`) are available, and the data-handling terms are acceptable. | Assumption |
| Q4 | Licensing of ISO standard text: catalogues should hold identifiers plus SKANDA-authored guidance, not reproduced standard text. A licence review of `src/data/*` is needed. | Open question |
| Q5 | Mappings between ISO/IEC 27001, 27701, 42001 and other frameworks need expert review before they are shown as authoritative. | Assumption |
| Q6 | ISO/IEC 27701 Annex B entry `B.8.3.2` does not match the 2019 edition's structure. | Flag for expert review |
| Q7 | Clause references in doc 08 §3 follow ISO/IEC 27001:2022 numbering and need confirmation by the lead implementer. | Assumption |
| Q8 | Certification-cycle timings (doc 07) vary by certification body. | Assumption |
| Q9 | Persona goals and time-to-value targets are design hypotheses until customer research is done. | Assumption |
| Q10 | Effort estimates assume about 4 engineers + QA + SME, ±40 %. | Assumption |
| Q11 | Bundle size and production-build health were not measured in Phase 1. | Gap |
| Q12 | `TprmScheduledReminderService` loops per tenant, as prior docs state. Inferred, not re-verified. | Assumption |
| Q13 | `DisasterRecoveryService.ts` was not operationally tested. RPO/RTO targets are undefined. | Open question |

## 7. Status update (2026-11-13, later the same day)

Implemented and verified (see `docs/design/02-implementation-report.md`):

- New flow: landing → setup → Home + tour.
- Real URLs and one navigation config.
- Type scale with a 12 px minimum.
- First-load JS cut by 70 %.
- Shell accessibility fixes.
- Removal of several fabricated UI figures.
- Security fixes for **F-02, F-03, F-05 (implementation router), F-11 (workflow tasks)**.

Still open and waiting on decisions D1–D4: F-01, F-04, F-06, F-08 to F-10, F-12 to F-14.
