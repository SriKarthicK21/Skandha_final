# SKANDA ADAPTIVE TENANT ONBOARDING — Decision Tracking Register

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-DECISIONS-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 12) |
| Author | Principal Enterprise SaaS Architect, Chief Product Officer |
| Status | All 18 Decisions Documented with Recommended Provisional Defaults |

---

## 1. Decision Status Overview

| Decision # | Subject | Provisional Default / Recommendation | Status | Review Gate |
|---|---|---|---|---|
| **DEC-01** | Ownership Boundary with UCME-1E, AGX-5 & Navigator | Unified execution stream: ONB owns tenant/profile/provisioning; UCME-1E owns compliance question bank; Navigator owns UX modes | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-02** | Self-Reported Maturity Computation | **Do not compute synthetic score**; display qualitative practice indicators only | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-03** | Rule Authorship & Legal Review Policy | Expert-authored rules with Four-Eyes GRC review; licence class `PARAPHRASE_ONLY` / `IDENTIFIERS_ONLY` | PROVISIONAL_APPLIED | ONB-5A Gate |
| **DEC-04** | Document Intake Infrastructure & Quarantine | Tesseract OCR + ClamAV + S3/Blob quarantine volume; separately gated in ONB-3B | PROVISIONAL_APPLIED | ONB-3B Gate |
| **DEC-05** | AI Use on Profile Text while SI-D01 Pending | **Mode P active**: Explicit unavailable state in UI; rule-based fallback; zero prompt ingestion of document text | PROVISIONAL_APPLIED | ONB-5B Gate |
| **DEC-06** | Single-Administrator Approval Policy | Permitted for initial tenant onboarding; labelled `"single-person approval, no independent review"`; never relaxes downstream SoD | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-07** | Team Invitations & Delivery Channel | Mock/in-app token generation in dev; real email requires explicit approval gate; cryptographically signed 72h tokens | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-08** | Industry Taxonomy & Jurisdictional Lists | Adopt standard 8-sector taxonomy; ISO 3166-1 alpha-2 country codes; EU/APAC/NA regional clusters | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-09** | Three-State Machine Model & Restart Authority | Decouple `OnboardingSession`, `ProvisioningJob`, `TenantLifecycle`; restart requires Administrator confirmation | PROVISIONAL_APPLIED | ONB-2 Gate |
| **DEC-10** | Provisioning Integration & Idempotency Key | UUIDv4 client header `Idempotency-Key`; transactional UnitOfWork; billing entitlement validation prior to provisioning | PROVISIONAL_APPLIED | ONB-2 Gate |
| **DEC-11** | Module Activation & Feature Discovery | Server-side entitlement check; unactivated entitled modules placed in "More modules"; non-entitled show upgrade prompt | PROVISIONAL_APPLIED | ONB-8 Gate |
| **DEC-12** | Consultant-Led Scope & AGX-C Membership Path | Formally marked `BLOCKED_BY_DEPENDENCY` awaiting multi-tenant membership architecture; zero cross-tenant spoofing | PROVISIONAL_APPLIED | ONB-7 Gate |
| **DEC-13** | Data Retention & Privacy Lawful Basis | Contractual necessity (GDPR Art. 6(1)(b)); 30-day draft TTL; immediate purge upon tenant deletion; no telemetry content | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-14** | Rollout Flag, In-Flight Sessions & Backfill | Feature flag `skanda_onboarding_v2`; in-flight v1 sessions complete under legacy wizard; backfill gated separately | PROVISIONAL_APPLIED | ONB-2 Gate |
| **DEC-15** | Supported Locales & Dual-Language Tiering | Tier 1: English (`en-US`, `en-GB`, `en-IN`, `en-SG`); fallback to base English with dual-term badge for untranslated strings | PROVISIONAL_APPLIED | ONB-3 Gate |
| **DEC-16** | Test Tooling & CI Automation | Vitest + Playwright (synthetic only); Axe-core for accessibility; zero external network dependencies | PROVISIONAL_APPLIED | ONB-10 Gate |
| **DEC-17** | Estimation & Claims Review Wording | Copy owned by GRC Lead & Legal; claims scanner active; prohibited phrases ("never fail an audit", "guaranteed compliance") | PROVISIONAL_APPLIED | ONB-1 Gate |
| **DEC-18** | Inherited Provisional Decisions from AGX/LIRA | Honour AGX-1 copy rules, AGX-4 key derivation, and LIRA DPDP verification boundary without deviation | PROVISIONAL_APPLIED | ONB-1 Gate |

---

## 2. Detailed Decision Records

Each decision is tracked with its context, options considered, selected provisional default, operational implications, and formal sign-off boundary. Complete options and trade-off analysis are detailed in `docs/skanda-onboarding/DECISION_REQUEST_PACK.md`.

---

## 3. ONB-2 Reversible Work Safe Defaults Status (2026-11-19T09:20:00Z)

In accordance with `ONB_2_PHASE_DIRECTIVE.md` Section 1.3 and Section 2, all 18 decisions remain **`Provisional, awaiting approval`** (zero formal approvals supplied in the invocation block). Reversible implementation in ONB-2 proceeded strictly under Section 2 safe defaults:
* **DEC-01 (Ownership):** Single-owner model implemented. ONB-2 built only `onb_sessions`, `onb_org_profiles`, `onb_profile_versions`, `onb_responses`, `onb_provisioning_jobs`, and `tenant_module_activations`. UCME-1E question bank and audit ledger consumed through ports.
* **DEC-02 (Maturity):** Zero synthetic numeric or level scores computed or stored. Responses store self-reported answers with `is_unknown` and `is_not_applicable` support.
* **DEC-05 (Mode P):** Zero AI behavior built in ONB-2.
* **DEC-06 (Single-person approval):** Approval record carries basis label `"single-person approval, no independent review"`. Segregation of duties elsewhere unaffected.
* **DEC-08 (Taxonomy):** Country stored as ISO 3166-1 alpha-2 code (`country_code`), industries stored as standardized codes.
* **DEC-09 (State machines):** Three pure transition functions implemented (`OnboardingStateMachine`, `ProvisioningStateMachine`, external read-only `TenantLifecycle`).
* **DEC-10 (Provisioning key):** Supported caller-supplied `idempotencyKey` and natural domain key `onb-prov-{tenantId}-{frameworkCode}-{sessionId}`.
* **DEC-13 (Retention):** Retention modelled via metadata fields and schema constraints; zero automated purge jobs active.
* **DEC-14 (Rollout):** Server-side feature flag `skanda_onboarding_v2` defaults to `false`. Legacy flow untouched.
* **DEC-16 (Tools):** Zero new dependencies added. Reused Node 22, TypeScript 5.8, better-sqlite3, and TSX.

---

## 4. ONB-3 Reversible Work Safe Defaults Status (2026-11-19T10:30:00Z)

In accordance with `ONB_3_PHASE_DIRECTIVE.md` Section 3, all 18 decisions remain **`Provisional, awaiting approval`** (zero formal approvals supplied in the invocation block). Reversible implementation of the guided wizard experience in ONB-3 proceeded strictly under Section 3 safe defaults:

* **DEC-01 (Ownership Boundary):** The port-adapter pattern is strictly adhered to. Dynamic questionnaires are served through the `PackQuestionProvider` adapter implementing the `QuestionDefinitionProvider` port interface, decoupling questionnaire UI from UCME-1E backend evolution.
* **DEC-02 (Zero Fabricated Scoring):** Zero synthetic numeric scores, zero maturity levels, and zero readiness percentages are calculated or displayed. The `PracticeSummaryEngine` aggregates answers into qualitative breakdowns (`yes`, `partially`, `no`, `notSure`, `notApplicable`). Gaps are counted solely as `partially` or `no`. `NOT_SURE` and `NOT_APPLICABLE` are tracked separately and excluded from gaps. `scoringDisabled: true` is server-enforced on the DTO.
* **DEC-03 (Interim Question Pack):** Authored 10 core + 3 conditional business activity questions and 8 security practice questions. Questions are non-proprietary, educational, and focused on discovering customer context without infringing proprietary audit frameworks.
* **DEC-05 (AI / Mode P Default):** Zero AI calls, zero LLM prompts, and zero generative API endpoints were created or invoked. `AssessmentInputSnapshot` was constructed as an immutable, structured JSON schema contract ready for downstream offline evaluation in ONB-5A/5B.
* **DEC-06 (Single-Administrator Approval):** Stage 7 records the confirmed profile version into `onb_profile_versions` with the explicit legal basis: `"single-person approval, no independent review"`.
* **DEC-08 (Taxonomy & Normalization):** Country codes are validated against ISO 3166-1 alpha-2. Industry choices follow the 8 governed standard sectors. International operations and size bands are deterministically derived from declared facts.
* **DEC-10 (Provisioning Dependency Boundary):** Provisioning remains unwired from live tenant environments per Section 8.3 and DEC-10. Calling `/api/v2/onboarding/session/:id/provision` returns HTTP 503 `PROVISIONING_BLOCKED_BY_DEPENDENCY`, keeping launch honest and non-disruptive.
* **DEC-11 (Entitlements Enforcement):** Objective frameworks (ISO 27001, SOC 2, GDPR, DPDP, HIPAA) check customer plan entitlements via `EntitlementPort`. Unentitled frameworks display an upgrade banner with clear disclaimers, never misrepresenting customer access.
* **DEC-14 (Activation Lock / Rollout):** The server-side feature flag `skanda_onboarding_v2` defaults to `false`. When off, `/api/v2/onboarding` endpoints return uniform HTTP 404, remaining completely invisible to end users.
* **DEC-15 (Locales & Copy):** Internationalization keys are integrated across all 8 stage views, falling back cleanly to base English.
* **DEC-16 (Testing & Zero External Network):** Tested with 103 synthetic tests running locally on native Node 22 test runner without any external network calls.
* **DEC-17 (Truthful Claims & Disclaimers):** Wizard displays realistic completion time estimates (3–8 minutes based on answers) with an explicit estimation disclaimer, and Stage 5 features an unambiguous notice that the self-assessment is not an audit and does not prove compliance.

---

## 5. ONB-4 Reversible Work Safe Defaults & Governance Decisions Status (2026-11-19T12:50:00Z)

In accordance with `ONB_4_PHASE_DIRECTIVE.md` Section 3, all decisions remain **`Provisional, awaiting approval`** (zero formal approvals supplied in the invocation block). Reversible implementation of the dynamic questionnaire engine in ONB-4 proceeded strictly under safe defaults:

* **DEC-01 (Ownership Boundary & Modular Architecture):** Dynamic questionnaire engine implemented as an isolated, modular subsystem (`server/services/onboarding/questionnaire/`) decoupled from legacy databases and consumed through explicit contracts.
* **DEC-02 (Server-Side Gate for Maturity Scoring):** Strict server-side gate implemented in `ScoringEngine`. Customer-facing maturity scoring is gated behind `isMaturityScoringEnabled` (defaulting strictly to `false`). When gated, `status` returns `'AWAITING_APPROVAL'` and `averagePracticeLevel` is `undefined`. Rigorous 5-concept separation is maintained: Completeness (fixed-point bps), Practice Maturity (L1-L5), Control Effectiveness (`NOT_ASSESSED`), Compliance Status (`NOT_ASSESSED`), and Risk Indicators (deterministic rules).
* **DEC-03 (Question Packs Review Status):** Authored 13 industry packs and 6 framework packs covering ISO 27001:2022, ISO 27701:2019, ISO 42001:2023, SOC 2, GDPR, and DPDP Act 2023. All 19 packs carry an unambiguous review status tag of **`UNREVIEWED`** to guarantee zero misrepresentation of accredited certification or legal adequacy.
* **DEC-05 (Zero Live AI / Deterministic Fallback):** Zero live AI calls, zero external model invocations, and zero non-deterministic prompts created. All question branching, adaptive selection, and risk evaluations run via deterministic rules and Kleene 3-valued logic.
* **DEC-08 (Taxonomy & Jurisdictional Scoping):** Expanded industry coverage to 13 distinct sectors; supports multi-jurisdiction operations (EU, India, US) with country-conditioned compliance questions.
* **DEC-10 (Provisioning & Authoritative Database Protection):** Authoritative database `data/skanda.sqlite` (5,566,464 bytes, SHA-256 `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`) was kept strictly untouched. Proposed migration 018 was rehearsed across its full 6-step lifecycle on disposable SQLite databases and preserved in `proposed-migrations/` isolated from runner discovery.
* **DEC-14 (Activation Lock & Schema Guard):** Questionnaire admin and assessment endpoints mounted behind `OnboardingFeatureFlag` and `SchemaPresenceGuard`. When disabled or tables absent, endpoints return uniform HTTP 404 with zero schema or route leakage.
* **DEC-19 (Questionnaire Versioning & SoD Invariant — Provisional):** Pack version publishing enforces Segregation of Duties (`author !== publisher`). Published packs enforce immutability write refusal (`ImmutabilityWriteRefusalError`).
* **DEC-20 (Kleene 3-Valued Logic & Branch Retention — Provisional):** Implemented Kleene 3VL truth tables (`TRUE`, `FALSE`, `UNKNOWN`). Inactive branch answers are retained with `status: 'INACTIVE'` for seamless restoration if parent conditions are re-enabled.



