# SKANDA ADAPTIVE TENANT ONBOARDING — Authorization Matrix (ONB-3)
# Decision Tracking, Approval Categorization, Migration Impact & Production Activation Gates

| Metadata Field | Value |
|---|---|
| **Program** | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| **Phase** | `[ONB-3]` Guided Onboarding Experience and Wizard Core |
| **Document ID** | `SKD-ONB-AUTH-MATRIX-001` |
| **Governing Directive** | `docs/skanda-onboarding/ONB_3_PHASE_DIRECTIVE.md` (Section 2.2) |
| **Author** | Principal Enterprise SaaS Architect, Senior GRC Governance Lead |
| **Status** | **AUTHORITATIVE AUTHORIZATION MATRIX & DECISION AUDIT** |
| **Invocation Approvals Status** | **ZERO FORMAL APPROVALS RECORDED** (All items in Invocation block are blank `[ ]`) |
| **Operating Rule** | All decisions remain **Provisional, awaiting approval**; work proceeds on Section 3 Safe Defaults. |

---

## 1. Executive Invocation Block Verbatim Record

The Invocation block received in Directive `ONB-3-EXEC-001` contains the following verbatim entries:

```markdown
Branch for ONB-3 work: [name]
Commit authorization: [none, working tree only | BRANCH-ONLY commits on the branch above]
Decision approvals supplied by me (each: APPROVE | MODIFY with text | DEFER; blank stays Provisional):
  Scope reconciliation items 1 to 10 in Section 3: [ ]
  DEC-02 practice summary and no maturity score (or an approved scoring methodology, with text): [ ]
  DEC-06 single-person approval label: [ ]
  DEC-09 three state machines: [ ]
  DEC-10 provisioning idempotency key source and whether to wire the saga: [ ]
  DEC-13 retention for onboarding data and stakeholder details: [ ]
  DEC-14 rollout flag, default off: [ ]
  Others (list): [ ]
Onboarding session expiry policy (inactivity period, or none): [text]
Test and browser tooling available (end-to-end, accessibility, layout): [list | none]
Migration application authorization: [none | migration identifiers, database path, backup evidence, window]
Copy owner and reviewers named: [optional]
Session notes from me (recorded verbatim with source; identity not verifiable): [optional]
```

### Invariants Derived from Invocation Block:
1. **Commit Authorization:** Working tree only. No staging or Git commits authorized.
2. **Decision Approvals:** All blank `[ ]`. Zero approvals granted. All 18 decisions remain strictly `Provisional, awaiting approval`.
3. **Migration Authorization:** None. Migration 017 remains isolated under `docs/skanda-onboarding/proposed-migrations/`. Zero DDL may be executed against `data/skanda.sqlite`.
4. **Safe Defaults Governed:** Section 3 safe defaults govern all ONB-3 design and implementation.

---

## 2. Comprehensive 18-Decision Authorization Matrix

The table below classifies all 18 decisions documented in `DECISIONS.md` across their ONB-3 relevance, actual status, human approval requirement, migration dependency, and production activation blocking status:

| Decision # | Title & Topic | ONB-3 Relevance | Actual Status & Approval Source | Explicit Human Approval Needed? | Implementable Without Migration? | Blocks Production Activation? | Safe Default Adopted in ONB-3 |
|---|---|:---:|:---:|:---:|:---:|:---:|---|
| **DEC-01** | Ownership Boundary with UCME-1E, AGX-5 & Navigator | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Cross-program charter sign-off) | **YES** (Code contracts & ports) | **YES** | Single-owner architecture: ONB owns tenant/profile/provisioning; UCME-1E owns question bank; Navigator owns UX modes. |
| **DEC-02** | Self-Reported Maturity Computation & Scoring Policy | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Scoring methodology sign-off) | **YES** (Dynamic response aggregation) | **NO** | Zero numeric or level score computed; practice summary displays answer distributions only; scoring-rule interface built disabled. |
| **DEC-03** | Rule Authorship & Legal Review Policy | **INDIRECT** (ONB-5A) | `Provisional, awaiting approval` (Invocation blank) | **YES** (Four-Eyes GRC & Legal review) | **YES** | **YES** | Interim schema-validated question pack; discovery rule engine deferred to ONB-5A. |
| **DEC-04** | Document Intake Infrastructure & Quarantine | **INDIRECT** (ONB-3B) | `Provisional, awaiting approval` (Invocation blank) | **YES** (Infrastructure & security review) | **YES** (Schema proposed) | **YES** | Zero document uploads in ONB-3; binary intake pipeline strictly isolated under ONB-3B. |
| **DEC-05** | AI Use on Profile Text while SI-D01 Pending | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (SI-D01 executive approval) | **YES** | **NO** | Mode P active: zero AI provider imports, zero prompt generation, zero recommendation engines in ONB-3. |
| **DEC-06** | Single-Administrator Approval Policy | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Governance & audit sign-off) | **YES** (Stored in snapshot) | **YES** | Permitted for initial onboarding with mandatory basis label `"single-person approval, no independent review"`; downstream SoD preserved. |
| **DEC-07** | Team Invitations & Delivery Channel | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Approval gate for real email) | **YES** | **YES** | Planned assignments recorded as intent; in-app manual delivery tokens only; zero real emails sent. |
| **DEC-08** | Industry Taxonomy & Jurisdictional Lists | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **NO** (Standard ISO/UN codes) | **YES** | **NO** | Standard 8-sector taxonomy, ISO 3166-1 alpha-2 country codes, governed config, "Other" free-text escape hatch. |
| **DEC-09** | Three-State Machine Model & Restart Authority | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Architecture sign-off) | **YES** | **YES** | Pure state machines in code (`OnboardingStateMachine`, `ProvisioningStateMachine`); restart requires explicit `authorizedRestart: true`. |
| **DEC-010** | Provisioning Integration & Idempotency Key | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Executive sign-off to wire live saga) | **YES** | **YES** | ProvisioningSaga left unwired from live backend systems; `/provision` returns safe unavailable; launch step shows `BLOCKED_BY_DEPENDENCY`. |
| **DEC-011** | Module Activation & Feature Discovery | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Product & billing sign-off) | **YES** | **YES** | Read-only entitlement display from `EntitlementPort`; zero module activation outside customer subscription tier. |
| **DEC-012** | Consultant-Led Scope & AGX-C Membership Path | **INDIRECT** (ONB-7) | `BLOCKED_BY_DEPENDENCY` | **YES** (Multi-tenant architecture) | **NO** (Requires schema changes) | **YES** | Guided path is the only path delivered in ONB-3; consultant mode deferred to ONB-7. |
| **DEC-013** | Data Retention & Privacy Lawful Basis | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (DPO / Privacy counsel sign-off) | **YES** | **YES** | Contractual necessity basis; data minimisation on stakeholder PII; zero destructive purge jobs; sensitive answers excluded from logs. |
| **DEC-014** | Rollout Flag, In-Flight Sessions & Backfill | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Release management sign-off) | **YES** | **YES** | Server-side feature flag `skanda_onboarding_v2` defaults to `false`; unmigrated DB falls back to legacy; never committed enabled. |
| **DEC-015** | Supported Locales & Dual-Language Tiering | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **NO** (Standard i18n framework) | **YES** | **NO** | All strings externalised for BCP 47 locales; base English fallback; unreviewed terms show standard professional term in production. |
| **DEC-016** | Test Tooling & CI Automation | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **NO** (Standard repository toolchain) | **YES** | **NO** | Node 22, tsx, vitest, tsc; zero network egress; test-harness guard strictly protects authoritative database. |
| **DEC-017** | Estimation & Claims Review Wording | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Legal / GRC claims review) | **YES** | **YES** | Dynamic estimate based on question count with explicit "estimate" label; zero compliance/readiness marketing claims. |
| **DEC-018** | Inherited Provisional Decisions from AGX/LIRA | **DIRECT** | `Provisional, awaiting approval` (Invocation blank) | **YES** (Executive governance sign-off) | **YES** | **YES** | Adhere strictly to AGX-1 copy rules, AGX-4 key derivation, and LIRA DPDP verification boundary without deviation. |

---

## 3. Scope Reconciliation & Safe Defaults (Directive Section 3)

The 10 scope reconciliation items from Directive Section 3 are formally mapped to operational safe defaults:

1. **Questionnaire Stages:** Built on `QuestionDefinitionProvider` port using an interim, schema-validated, versioned content pack (`PackQuestionProvider`), labelled "Provisional, pending content review". Decoupled from legacy `QuestionnaireEngine`.
2. **Maturity Scoring (DEC-02):** Qualitative practice summary delivered per area (answer counts: yes, partially, no, not sure, not applicable). Scoring-rule interface built disabled. Result explicitly labelled "self-reported, indicative".
3. **Recommendations:** "Not Sure – Help Me Decide" recorded as `UNKNOWN`. Governed neutral explanatory copy shown. Setup checklist on launch screen consists of deterministic operational items, never fabricated compliance recommendations.
4. **Available Modules:** Read-only list queried from `EntitlementPort`. Zero activation outside subscription.
5. **Professional Mode & Advanced Configuration:** Guided path is the only path delivered in ONB-3. Personas C and D receive Guided path with pointers to professional modules. Advanced config marked `BLOCKED_BY_DEPENDENCY` on ONB-6.
6. **Contact Info & Locations:** Organization contact info and business locations are minimised (locations belong to ONB-6). Administrator identity derived from authentication.
7. **Duplicated Facts:** International operation derived from countries of operation; organization size band derived from employee count. Captured once, shown for confirmation.
8. **Duplicate Detection:** Scope is strictly within the tenant submission. Cross-tenant duplicate check strictly prohibited to prevent existence side-channels.
9. **Visual Assets:** Original lightweight inline vector graphics with accessible alternative text. Zero third-party or branded assets.
10. **Status Vocabulary:** Standard evidence levels (`IMPLEMENTED`, `TESTED`, `VERIFIED`, `BLOCKED`, `AWAITING APPROVAL`) mapped to five status labels.

---

## 4. Phase Exit & Blocking Gate Analysis

* **Ready for ONB-3 Engineering:** All 18 decisions have well-defined safe defaults that allow 100% reversible, non-destructive, isolated engineering to proceed in the working tree.
* **Production Blockers Identified:** DEC-01, DEC-06, DEC-07, DEC-09, DEC-10, DEC-11, DEC-13, DEC-14, DEC-17, DEC-18 require explicit human review and sign-off before production activation.

---

## 5. ONB-4 Phase Authorization Record & Decisions Audit (2026-11-19T12:50:00Z)

* **Phase:** `[ONB-4]` Enterprise Dynamic Questionnaire & Organizational Assessment Engine
* **Directive ID:** `ONB-4-EXEC-001`
* **Commit Authorization:** Working tree only. Zero git commits or pushes authorized or executed.
* **Upstream Dependency Record:** "ONB-3 acceptance unconfirmed" recorded per §0.2.5.

### 5.1 ONB-4 Decision Audit & Invariants

| Decision / Invariant | Status | Safe Default Enforced in ONB-4 | Verification & Evidence |
|---|:---:|---|---|
| **DEC-01 (Architecture Boundary)** | `PROVISIONAL_APPLIED` | Dynamic questionnaire engine built as isolated subsystem in `server/services/onboarding/questionnaire/`. | All 19 test suites run without coupling to legacy database tables. |
| **DEC-02 (Maturity Scoring Gate)** | `PROVISIONAL_APPLIED` | Customer-facing maturity scoring held behind server-side gate (`isMaturityScoringEnabled` default `false`). 5 concepts decoupled. | `ScoringEngine` tested in `scoring-engine.test.ts`. Hardcoded `controlEffectiveness: 'NOT_ASSESSED'`. |
| **DEC-03 (Packs Review Status)** | `PROVISIONAL_APPLIED` | 13 industry packs and 6 framework packs authored with explicit review status **`UNREVIEWED`**. | Verified across all packs in `packs-integrity.test.ts`. |
| **DEC-10 (Authoritative DB Integrity)**| `PROVISIONAL_APPLIED` | Zero writes or migrations executed on `data/skanda.sqlite`. Proposed migration 018 isolated in `proposed-migrations/`. | Bit-for-bit SHA-256 match `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`. |
| **DEC-14 (Activation Lock Guard)** | `PROVISIONAL_APPLIED` | Router mounted behind `OnboardingFeatureFlag` and `SchemaPresenceGuard` returning uniform 404 when disabled. | IDOR and feature flag leak-proofing verified in security tests. |
| **DEC-19 (Versioning & SoD)** | `PROVISIONAL_APPLIED` | Segregation of duties enforced on publication (`author !== publisher`). Published packs enforce immutability write refusal. | Verified in `questionnaire-versioning.test.ts` and `questionnaire-state-machines.test.ts`. |
| **DEC-20 (Kleene 3VL Logic)** | `PROVISIONAL_APPLIED` | Kleene 3-valued logic (`TRUE`, `FALSE`, `UNKNOWN`). Inactive branch answers retained for restoration. | 11/11 tests pass in `condition-evaluator-3vl.test.ts`. |

* **Gate 4 Boundary Status:** All ONB-4 engineering complete. Stopped cleanly at Gate 4 boundary awaiting human approval before proceeding to Phase ONB-5A.

