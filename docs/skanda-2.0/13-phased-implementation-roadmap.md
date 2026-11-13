# 13 — Phased Implementation Roadmap (Phases 1.5 – 12)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Effort unit | Engineer-weeks (EW). **All figures are estimates** for a team of ~4 full-stack engineers + 1 QA + design/GRC SME part-time, ±40 %. |
| Key change vs brief | A **Phase 1.5 Platform Foundation** is inserted before Phase 2 because Critical findings F-01–F-05 and the four-store data model block every later phase. |

## 1. Dependency view

```mermaid
flowchart LR
  P15["1.5 Platform foundation<br/>(security + system of record)"] --> P2["2 Journeys, UX & design system"]
  P15 --> P9["9 RBAC + ABAC"]
  P2 --> P3["3 Onboarding & modes"]
  P3 --> P4["4 Discovery engine"]
  P4 --> P5["5 Frameworks, mapping, roadmap"]
  P5 --> P6["6 Guided workspace"]
  P6 --> P7["7 Navigation & dashboards"]
  P9 --> P6
  P6 --> P8["8 Copilot"]
  P9 --> P8
  P7 --> P10["10 Continuous compliance"]
  P8 --> P11["11 Security validation"]
  P10 --> P11 --> P12["12 E2E & release"]
```

## 2. Phase plan

| Phase | Scope | Depends on | Estimate | Key risks |
|---|---|---|---|---|
| **1.5 Platform foundation** | Fix F-01–F-07, F-11, F-12, F-16; tenant-context-only repositories (AsyncLocalStorage); route registry with declared permissions; enable gate by default; server MFA (TOTP) + remove client auth simulation from prod builds; migration runner (MIG-000); users/roles/departments (MIG-002); two-tenant isolation test harness; shared API client with bearer injection; fix 152 TS errors; CI pipeline | Phase 1 approval | 10–14 EW | Breaking demo flows that rely on sandbox personas; hidden coupling to global blob |
| **2 Journeys & design system** | Finalise docs 05–08 with users; tokens, component library, accessibility baseline; URL route registry skeleton | 1.5 | 4–6 EW | Scope creep into visual redesign |
| **3 Onboarding & modes** | Registration API, welcome, mode selection (`experience_mode`), team/department setup | 2 | 3–4 EW | Email deliverability; mode semantics |
| **4 Discovery engine** | Persist discovery (MIG-003); "I'm not sure" flows; recommendation drafting & approval | 3 | 4–5 EW | Recommendation quality |
| **5 Frameworks, mapping, roadmap** | Reference catalogue tables (MIG-004/005); applicability confirmation; mapping provenance/review; activity-DAG roadmap generator extending `ImplementationOrchestrationService` (MIG-006); override logging | 4 | 7–9 EW | Mapping accuracy (expert review capacity); content licensing |
| **6 Guided workspace** | 8-step activity workspace; unified risks/controls/evidence (MIG-007/008); real malware scanning; approvals queue | 5, 9 | 8–10 EW | Legacy data import correctness |
| **7 Navigation & dashboards** | Ten-destination shell; 375 legacy keys redirected; Home with computed metrics; remove hard-coded scores | 6 | 4–5 EW | Regression in rarely used modules |
| **8 Copilot** | AI gateway, context assembler, tenant-partitioned retrieval, guardrails, `ai_interactions`, single Copilot panel, evaluation suite | 6, 9 | 6–8 EW | Provider terms; retrieval leakage; evaluation effort |
| **9 RBAC + ABAC** | Unified roles; department ABAC in repositories + RLS (MIG-011); auditor engagements; deny-by-default | 1.5 | 4–6 EW | Permission regressions |
| **10 Continuous compliance** | Schedulers (expiry, reviews, reassessment), drift → findings, escalations, certification records, surveillance plans | 7 | 5–7 EW | Connector credential management |
| **11 Security validation** | Threat-model re-run, SAST/DAST, dependency audit, secrets manager, CSP, rate limiting, Stripe signature + entitlement enforcement, external pen-test | 8, 10 | 4–6 EW (+ external test) | Findings requiring rework |
| **12 E2E & release** | Scenario A–F automation, performance, DR restore test, documentation, release readiness | 11 | 4–5 EW | Environment parity |

**Indicative total: 63–85 EW** (≈ 16–21 calendar weeks with the assumed team, given parallelism of 1.5/9 and 8/10). Estimate excludes content authoring for additional frameworks (SOC 2, PCI DSS, NIST CSF, HIPAA, GDPR, ISO 22301 depth), which is a separate content workstream.

## 3. Phase 1.5 work packages

| WP | Content | Exit criterion |
|---|---|---|
| 1.5-A | CI pipeline (`tsc`, all 14 suites incl. governance-foundation, lint, secret scan) | Green pipeline on main |
| 1.5-B | Route registry with `permission`/`public` declaration; gate on by default; remove header tenant fallbacks | Registry test: 0 undeclared routes |
| 1.5-C | Request-scoped tenant context; fix F-03, F-05, F-11, workflow store, appetite key, AI cache key | Two-tenant suite green |
| 1.5-D | Persistence blob: auth + tenant scope immediately; plan retirement (doc 09 §5) | Blob unreachable cross-tenant |
| 1.5-E | Webhook & Stripe signature verification | Unsigned requests rejected |
| 1.5-F | Server MFA; production build excludes sandbox personas/MFA simulation | Security tests |
| 1.5-G | Secrets fail-closed in production; remove literal fallbacks; relabel misleading "immutable/encrypted" claims | Secret scan clean |
| 1.5-H | Shared frontend API client with bearer/refresh | Zero raw `fetch` to `/api` outside client (lint rule) |

## 4. Programme risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Live AI Studio deployment exposed in dev mode | Unknown **[A]** | Critical | Confirm deployment config immediately (doc 00 Q2) |
| Data loss when retiring browser/blob persistence | Medium | High | Import-with-attestation, backups, read-only retention of originals |
| Uncommitted ZTNA work conflicts with Phase 1.5 | Medium | Medium | Commit/branch current working tree before 1.5 starts |
| Expert review bottleneck for mappings/content | High | Medium | Dedicated lead-implementer reviewer; "requires expert review" state |
| Scope expansion (MAS, BrandGuard, ZTNA) dilutes core | Medium | Medium | Keep as add-ons; freeze new modules during 1.5–7 |
