# SKANDA GUIDED GRC EXPERIENCE (AGX) — Master Execution Plan

| Field | Value |
|---|---|
| Document ID | `AGX-EXEC-PLAN-001` |
| Governing Directive | `AGX-MASTER-EXEC-001` (Section 1.7) |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Last Updated | 2026-11-19T06:30:00Z |
| Status | Authoritative 12-Field Multi-Phase Execution Plan |

---

## 1. Executive Summary & Operating Framework

This document defines the comprehensive execution specifications for Phases **AGX-1 through AGX-11** and **AGX-C** under `AGX-MASTER-EXEC-001`. Each phase is defined by twelve rigorous architectural fields ensuring deterministic, audit-grade delivery with zero regressions and absolute protection of authoritative database state.

---

## 2. Phase-by-Phase Execution Specifications (12 Fields per Phase)

---

### Phase AGX-1: Terminology, Claims and Copy Governance

1. **Scope:** Dual-terminology layer (Professional vs Beginner), user terminology preference defaulting from Navigator mode, repository claims audit, report-only CI claims scanner, and copy remediation across 18 source files.
2. **Objectives:** Make Skanda completely understandable to non-technical founders without diluting normative standards definitions or introducing unsubstantiated marketing claims.
3. **Dependencies:** AGX-0 Baseline Reconciliation. Content governance review preferred.
4. **Deliverables:**
   - Governed content pack `src/data/terminology/seedVocabulary.json` with 10 seed pairs marked `PENDING_REVIEW`.
   - Content provider service `src/services/terminology/TerminologyService.ts`.
   - Dual-terminology UI components (`<DualTermBadge />`, `<DualTermInline />`).
   - Automated claims scanner `scripts/scanProductClaims.cjs` in report-only mode with labelled test corpus.
   - Branch-only copy refactoring addressing 62 non-compliant occurrences across 18 files.
   - Comprehensive test suite `tests/agx/terminology.test.ts` and `tests/ci/claims-scanner.test.ts`.
5. **Files Affected:**
   - `src/data/terminology/seedVocabulary.json` (New)
   - `src/services/terminology/TerminologyService.ts` (New)
   - `src/components/common/DualTermBadge.tsx` (New)
   - `src/components/common/DualTermInline.tsx` (New)
   - `scripts/scanProductClaims.cjs` (New)
   - `tests/agx/terminology.test.ts` (New)
   - `tests/ci/claims-scanner.test.ts` (New)
   - 18 source files listed in `CLAIMS_POLICY.md` inventory.
6. **Security Requirements:**
   - Zero privilege escalation via terminology toggle.
   - Normative text protection: framework catalogue text is never altered or replaced by beginner phrasing.
   - Claims scanner enforces static analysis with anchored regex to prevent ReDoS.
7. **Database Impact:** None. Uses version-controlled JSON content pack; proposed `agx_terminology_entries` table remains gated at design level.
8. **API Impact:** None. Client-side terminology provider with local preference cache.
9. **Acceptance Criteria:**
   - 10 seed term pairs load with status `PENDING_REVIEW`.
   - Unreviewed pairs display normative professional term in production.
   - Scanner executes in report-only mode with exit code 0; `--enforce` flag verified in test suite.
   - 62 non-compliant claims remediated to supported factual language.
   - Search indexes both professional and beginner terms.
10. **Automated Tests:**
    - `tests/agx/terminology.test.ts` (Vocabulary integrity, normative protection invariant, search indexing, preference resolution).
    - `tests/ci/claims-scanner.test.ts` (True positive/negative corpus accuracy, negation handling, report-only exit 0).
11. **Exit Conditions:** All tests pass exit 0; TypeScript diagnostics delta non-increasing; database hash unchanged; phase report and state files updated.
12. **Rollback Strategy:** Revert copy commits on branch; restore previous wording; disable terminology provider feature flag.

---

### Phase AGX-2: AI Gateway Governance and Direct Route Migration

1. **Scope:** Inventory direct provider SDK imports (`@google/genai`), coordinate fail-closed containment with LIRA-1B-1, write characterization tests, migrate `server/policyGenerationRoutes.ts` onto shared AI Gateway (`server/services/ai/gateway/`), enforce Gateway Mode P mock transport.
2. **Objectives:** Eliminate all unmetered, unisolated direct AI SDK calls across backend routes, routing all AI through the audited, rate-limited gateway.
3. **Dependencies:** Gateway foundation (`SI-3A/3B`), coordination with LIRA-1B-1 containment.
4. **Deliverables:**
   - Characterization test suite for legacy policy generation routes.
   - Gateway-backed policy generation route handler using `AiGateway.complete()`.
   - Mode P unavailable state handling with synthetic previews and explicit customer notice.
   - Import ratchet test asserting zero `@google/genai` imports outside authorized adapter.
5. **Files Affected:**
   - `server/policyGenerationRoutes.ts`
   - `server/services/ai/gateway/` (integration points)
   - `tests/ai/policy-generation-characterization.test.ts` (New)
   - `tests/ai/gateway-import-ratchet.test.ts` (New)
6. **Security Requirements:**
   - Tenant isolation enforced on all gateway calls via verified JWT context.
   - Zero prompt or response content retained in raw text; metadata only.
   - Client bundle protection: provider API keys never exposed to frontend.
   - Fail-closed Mode P: zero external network calls.
7. **Database Impact:** Reuses existing gateway metering tables. Zero migrations to authoritative database.
8. **API Impact:** `/api/policies/generate-ai-draft` schema preserved identically; response headers include Gateway Mode P status.
9. **Acceptance Criteria:**
   - Direct `@google/genai` imports removed from `policyGenerationRoutes.ts`.
   - Mode P returns synthetic preview with offline notice.
   - Network guard proves zero outbound socket connections during test runs.
10. **Automated Tests:**
    - Characterization parity tests (legacy vs gateway-backed).
    - Mode P offline behavior test with network assertion.
    - Import ratchet test.
11. **Exit Conditions:** Ratchet test green; parity tests pass exit 0; database hash unchanged; phase report recorded.
12. **Rollback Strategy:** Re-enable legacy route flag; revert gateway route changes.

---

### Phase AGX-3: AI Context, Approved Guidance and Secure Retrieval

1. **Scope:** Deterministic context assembly service, approved guidance retrieval, typed response validation, prompt injection defenses, Mode P unavailable state for Skanda Copilot.
2. **Objectives:** Ensure Skanda Copilot operates safely with verified permission-aware context and zero prompt leakage or hallucinated compliance facts.
3. **Dependencies:** AGX-2 passed, approved guidance content, Navigator NAV-4 & NAV-6 ownership.
4. **Deliverables:**
   - Context Assembly Service (`server/services/ai/context/ContextAssemblyService.ts`).
   - Approved Guidance Lexical Retriever (`server/services/ai/retrieval/GuidanceRetriever.ts`).
   - Typed Response Validator (`server/services/ai/validators/TypedResponseValidator.ts`).
   - Copilot Mode P integration hook.
5. **Files Affected:**
   - `server/services/ai/context/ContextAssemblyService.ts` (New)
   - `server/services/ai/retrieval/GuidanceRetriever.ts` (New)
   - `server/services/ai/validators/TypedResponseValidator.ts` (New)
   - `tests/ai/context-assembly.test.ts` (New)
   - `tests/ai/retrieval-security.test.ts` (New)
6. **Security Requirements:**
   - Cross-tenant retrieval strictly prevented (tenant context derived from session).
   - Permission filtering executed on candidate sources before prompt assembly.
   - Uploaded customer data treated as untrusted data, never instructions.
   - AI strictly prohibited from approving policies, accepting risks, or certifying controls.
7. **Database Impact:** None. Queries existing `nav_guidance_definitions` and `cm_frameworks`.
8. **API Impact:** Internal gateway context pipeline interfaces.
9. **Acceptance Criteria:**
   - Context manifest records source IDs without raw prompt text.
   - Typed responses enforce one of 4 valid segments; invalid segments rejected.
   - Citations strictly restricted to retrieved approved guidance IDs.
10. **Automated Tests:**
    - Cross-tenant retrieval isolation test.
    - Prompt injection adversarial synthetic document test.
    - Typed response schema validation test.
11. **Exit Conditions:** Security suites pass exit 0; zero external network calls in Mode P; database hash unchanged.
12. **Rollback Strategy:** Disable Copilot context hooks; fallback to static Skanda Guide tooltips.

---

### Phase AGX-4: Policy Acknowledgement Security Architecture

1. **Scope:** Characterize current HMAC signing, eliminate hardcoded secret fallback `'skanda-enterprise-ack-hmac-master-key-2026'`, implement HKDF-SHA-256 per-tenant key derivation, canonical serialization, key versioning, and document SCIM 2.0 / Entra ID identity requirements.
2. **Objectives:** Provide cryptographically sound, tenant-isolated digital signatures for policy acknowledgements while keeping employee campaigns paused awaiting directory integration.
3. **Dependencies:** Master secret from environment (`SKANDA_POLICY_ACK_HMAC_SECRET`), secrets provider.
4. **Deliverables:**
   - Refactored `PolicyAcknowledgementSecurityService.ts` with HKDF key derivation.
   - Canonical serialization utility with length-prefixed parameters.
   - Key versioning and rotation handler.
   - SCIM 2.0 / Entra ID identity architecture requirements specification.
   - Comprehensive cryptographic verification test suite.
5. **Files Affected:**
   - `server/services/PolicyAcknowledgementSecurityService.ts`
   - `server/lib/crypto/CanonicalSerializer.ts` (New)
   - `tests/security/policy-acknowledgement-crypto.test.ts` (New)
   - `docs/skanda-intelligent-experience/IDENTITY_DIRECTORY_INTEGRATION_SPEC.md` (New)
6. **Security Requirements:**
   - Hardcoded secret fallback completely eliminated from source code.
   - Fail-closed architecture: missing or weak secret halts signing with audited error.
   - Per-tenant key separation: Tenant A key cannot verify Tenant B signatures.
   - Constant-time comparison (`crypto.timingSafeEqual`) on all verification checks.
   - Secret material and signatures never printed to logs.
7. **Database Impact:** None on authoritative database. Proposed migration rehearsed on disposable copy.
8. **API Impact:** Acknowledgement endpoints enforce strict key validation and return HTTP 503 if unconfigured.
9. **Acceptance Criteria:**
   - `git grep` verifies zero occurrences of the hardcoded secret literal in repository.
   - Cross-tenant signature forgery test fails 100% of attempts.
   - Tamper detection verifies signature fails if any byte of payload is altered.
10. **Automated Tests:**
    - Red-then-green tests for missing secret, tenant key isolation, purpose separation, canonicalization edge cases, and constant-time comparison.
11. **Exit Conditions:** Cryptographic suite passes exit 0; fallback removed; database hash unchanged.
12. **Rollback Strategy:** Revert service refactoring; enforce feature-flag deactivation of acknowledgement endpoints.

---

### Phase AGX-5: Guided Customer Onboarding (UCME-1E & NAV-1/2 Integration)

1. **Scope:** Ingest self-reported facts from UCME-1E question bank, render business-language questions, store "Not sure" as `UNKNOWN`, display declared certifications as self-reported without granting compliance credits.
2. **Objectives:** Validate end-to-end founder onboarding journey with zero AI interpretation of free-text.
3. **Dependencies:** Delivered under UCME-1E and Navigator NAV-1/NAV-2 gates.
4. **Deliverables:** AGX verification harness, synthetic onboarding test fixtures, journey evaluation report.
5. **Files Affected:** `tests/agx/journeys/journey-a-onboarding.test.ts`.
6. **Security Requirements:** Strict tenant boundary on profile saves; self-reported context stored with explicit provenance.
7. **Database Impact:** Reads `cm_organization_profiles` and `cm_questions`. Zero AGX schema changes.
8. **API Impact:** None. Reuses UCME-1E endpoints.
9. **Acceptance Criteria:** Unverified onboarding answers never mark controls as `IMPLEMENTED`.
10. **Automated Tests:** Journey A synthetic test suite.
11. **Exit Conditions:** Journey passes; status recorded as `Implemented and verified` upon upstream delivery.
12. **Rollback Strategy:** Non-applicable (verification harness).

---

### Phase AGX-6: Intelligent Implementation Roadmap (UCME-1E & NAV-3 Integration)

1. **Scope:** Verify ISO/IEC 27001:2022 implementation roadmap DAG, preserve completed tasks across regenerations, ensure multi-framework crosswalks maintain standard-specific traceability.
2. **Objectives:** Eliminate artificial hardcoded 9-phase roadmaps and ensure roadmap completion is never equated with certification.
3. **Dependencies:** Delivered under UCME-1E and NAV-3 gates.
4. **Deliverables:** Roadmap verification harness, task preservation tests.
5. **Files Affected:** `tests/agx/journeys/journey-c-roadmap.test.ts`.
6. **Security Requirements:** Zero automated certification declarations.
7. **Database Impact:** Reads `cm_roadmaps` and `cm_roadmap_tasks`. Zero AGX schema changes.
8. **API Impact:** None.
9. **Acceptance Criteria:** Regenerating roadmap preserves completed task history without orphaned records.
10. **Automated Tests:** Task preservation and multi-framework mapping synthetic tests.
11. **Exit Conditions:** Verified against UCME-1E engine.
12. **Rollback Strategy:** Non-applicable.

---

### Phase AGX-7: Guidance and Guided Task Workspaces (NAV-3 & NAV-4 Integration)

1. **Scope:** Mount policy generator inside Navigator guided task workspace, connect Skanda Guide contextual tooltips, attach Copilot assistance hooks.
2. **Objectives:** Deliver a seamless task workspace allowing users to start, draft, save, resume, and submit policies without context loss.
3. **Dependencies:** NAV-3, NAV-4, AGX-3.
4. **Deliverables:** Task workspace integration adapter, resume-state verification suite.
5. **Files Affected:** `src/components/workspace/GuidedPolicyTaskAdapter.tsx`.
6. **Security Requirements:** SoD enforcement maintained in workspace actions.
7. **Database Impact:** None.
8. **API Impact:** Mounts existing `/api/policies` and `/api/agx/documents` endpoints.
9. **Acceptance Criteria:** Task state saved and resumed seamlessly across sessions.
10. **Automated Tests:** Workspace state hydration and action dispatch tests.
11. **Exit Conditions:** Workspace integration verified green.
12. **Rollback Strategy:** Unmount task adapter from Navigator workspace.

---

### Phase AGX-8: Next Best Action Recommendation Engine (NAV-5 Integration)

1. **Scope:** Reconcile priority ranking rules (overdue corrective actions > blocking dependencies > missing evidence), integrate "Accept" action lifecycle, ensure dismissed gaps remain visible in parent modules.
2. **Objectives:** Present an objective, prioritized queue of next compliance actions without synthetic scores.
3. **Dependencies:** NAV-5 engine and platform telemetry events.
4. **Deliverables:** NBA rule configuration mapping, action lifecycle handler.
5. **Files Affected:** `src/services/nba/AgxNbaRuleAdapter.ts`.
6. **Security Requirements:** NBA never recommends actions for modules to which the user lacks permissions.
7. **Database Impact:** Reads `nav_recommendations`.
8. **API Impact:** Reuses NAV-5 recommendation API.
9. **Acceptance Criteria:** Recommendations reflect verified database gaps; zero hardcoded/synthetic actions.
10. **Automated Tests:** Priority sorting and RBAC filtering tests.
11. **Exit Conditions:** Recommendation sorting verified against test fixtures.
12. **Rollback Strategy:** Revert rule adapter.

---

### Phase AGX-9: Governed & AI-Assisted Document Generation

1. **Scope:** Pure deterministic generator engine `generateDraft()`, gap placeholder formatting `[TO BE CONFIRMED]`, template governance lifecycle (Clause 5.2, A.8.2, A.5.24 launch templates), SoD approval workflow, AI enrichment via Gateway Mode P.
2. **Objectives:** Automate the drafting of auditable, standards-aligned policies with zero hallucinations and strict human approval.
3. **Dependencies:** AGX-2 passed, PolicyGovernanceEngine, template decisions approved.
4. **Deliverables:**
   - Deterministic generator engine `src/services/docgen/DeterministicDocumentGenerator.ts`.
   - Governed templates pack `src/data/templates/governedLaunchTemplates.json`.
   - SoD approval bridge linking drafts to canonical `policies` table.
   - Comprehensive generator test suite.
5. **Files Affected:**
   - `src/services/docgen/DeterministicDocumentGenerator.ts` (New)
   - `src/data/templates/governedLaunchTemplates.json` (New)
   - `tests/agx/document-generator.test.ts` (New)
6. **Security Requirements:**
   - Pure function determinism: identical inputs yield identical SHA-256 output.
   - SoD assertion: policy author cannot approve their own policy draft.
   - Missing data rendered explicitly as gaps, never fabricated.
7. **Database Impact:** Inserts into canonical `policies` table. Net-new tables rehearsed on disposable copy.
8. **API Impact:** Exposes `/api/agx/documents/generate-draft`.
9. **Acceptance Criteria:**
   - 100 identical generator runs yield identical cryptographic hashes.
   - Self-approval attempts return HTTP 403 / SoD violation.
10. **Automated Tests:**
    - Determinism invariance test.
    - Gap placeholder assertion test.
    - SoD rejection integration test.
11. **Exit Conditions:** All generator and governance tests pass exit 0; database hash unchanged.
12. **Rollback Strategy:** Revert generator service; existing policies in database remain untouched.

---

### Phase AGX-10: Unified Experience and Objective Dashboard (NAV-3 & Metrics Integration)

1. **Scope:** Render unified customer dashboard with separate objective progress metrics (task completion, evidence coverage, control implementation), display audit readiness as "Not Assessed", enforce real zeros for new tenants.
2. **Objectives:** Provide transparent executive reporting with zero synthetic maturity scores or misleading compliance percentages.
3. **Dependencies:** NAV-3, Metric Definition Register, AGX-5 to AGX-8.
4. **Deliverables:** Dashboard metric calculator adapter, zero-state test fixtures.
5. **Files Affected:** `src/components/dashboard/ObjectiveMetricCalculator.ts`.
6. **Security Requirements:** Metric aggregation queries strictly scoped to authenticated tenant.
7. **Database Impact:** None. Aggregates existing platform tables.
8. **API Impact:** Reuses metric register endpoints.
9. **Acceptance Criteria:**
   - Zero composite readiness scores displayed.
   - New tenant displays real 0% / 0 counts across all metrics.
10. **Automated Tests:** Metric calculation accuracy and zero-state tests.
11. **Exit Conditions:** Dashboard verified against Metric Definition Register.
12. **Rollback Strategy:** Revert metric calculator adapter.

---

### Phase AGX-11: Enterprise Security, Regression & Production Readiness Assessment

1. **Scope:** Execute 7 customer journeys (A through G) with synthetic data, execute 5 negative security journeys (cross-tenant leakage, SoD bypass, demo pollution, claim injection, AI bypass), run full regression and accessibility audits (WCAG 2.2 AA).
2. **Objectives:** Formally validate end-to-end platform integrity, security boundaries, and user safety prior to executive production authorization.
3. **Dependencies:** All preceding phases (AGX-1 through AGX-10) closed.
4. **Deliverables:** End-to-end journey test suite, accessibility audit report, production readiness evaluation pack.
5. **Files Affected:** `tests/agx/journeys/full-acceptance-suite.test.ts`.
6. **Security Requirements:** All OWASP Top 10, API Security Top 10, and ASVS controls verified.
7. **Database Impact:** None on authoritative database.
8. **API Impact:** Full regression test across all platform APIs.
9. **Acceptance Criteria:** All journeys pass exit 0; zero regressions; zero accessibility blockers.
10. **Automated Tests:** Full automated acceptance suite.
11. **Exit Conditions:** Final Phase Report delivered; executive authorization requested; execution stopped.
12. **Rollback Strategy:** Non-applicable (readiness assessment).

---

### Phase AGX-C: Tenant Membership and Consultant Authorization Model (Design-Only)

1. **Scope:** Design-only work item for Decision `AGX-D04`. Covers many-to-many user-to-tenant membership, per-tenant RBAC, server-derived active tenant context, time-bound client grants, consultant audit logging, and migration path from 1:1 model.
2. **Objectives:** Resolve the architectural blocker preventing external consultant multi-tenant switching (NAV-C) without compromising tenant isolation.
3. **Dependencies:** None (Design and threat modeling documentation only).
4. **Deliverables:**
   - Architectural design document `docs/skanda-intelligent-experience/CONSULTANT_MEMBERSHIP_ARCHITECTURE.md`.
   - STRIDE threat model covering cross-tenant delegation.
   - Migration proposal for `user_tenant_memberships` table.
5. **Files Affected:** `docs/skanda-intelligent-experience/CONSULTANT_MEMBERSHIP_ARCHITECTURE.md` (New).
6. **Security Requirements:**
   - Strict server-side tenant resolution (client tenant ID parameter rejected).
   - Scoped, revocable client grants issued exclusively by client administrator.
   - Audit trail capturing both acting user ID and target tenant ID.
7. **Database Impact:** Proposed DDL documented only; zero migrations applied.
8. **API Impact:** Proposed API contracts documented only.
9. **Acceptance Criteria:** Design passes peer security review and threat model.
10. **Automated Tests:** None (design phase).
11. **Exit Conditions:** Architecture document authored and signed off.
12. **Rollback Strategy:** Non-applicable.
