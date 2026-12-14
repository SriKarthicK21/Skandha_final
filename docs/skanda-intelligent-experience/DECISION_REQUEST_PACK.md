# SKANDA GUIDED GRC EXPERIENCE (AGX) — Formal Decision Request Pack

| Field | Value |
|---|---|
| Document ID | `AGX-0-DRP-001` |
| Title | Phase AGX-0 Formal Decision Request Pack (Decisions 1 to 18) |
| Program | SKANDA Guided GRC Experience (AGX) |
| Phase | `[AGX-0]` (Reconciliation and Discovery Gate) |
| Date | 2026-11-19 |
| Status | Submitted for Executive Authorization |
| Operating Invariant | Routine work proceeds under provisional defaults; no decision is marked Approved without explicit authorization |

---

## 1. Executive Summary

This Decision Request Pack compiles the eighteen architectural, terminological, governance, and operational decisions required to authorize Phase AGX-1 (Terminology & Claims Governance) and Phase AGX-2 (Guided Document Generation Foundation). In accordance with Section 0 of the Charter, each decision is formulated with explicit options, trade-offs, safe provisional defaults, and AI recommendations.

---

## 2. Decision Requests (Decisions 1 to 18)

### Decision 1: Capability Ownership Map & Single-Owner Invariant
* **Question:** How should capability boundaries and entity lifecycles be partitioned across UCME-1E, Navigator, and AGX?
* **Options:**
  - *Option A (Recommended):* Strictly adopt the Section 2 Capability Ownership Matrix. UCME-1E owns discovery, question bank, and roadmap DAGs; Navigator owns product tours, guidance definitions, next best action, and presentation; AGX owns dual terminology, claims governance, governed document generation, and cross-programme journey acceptance. Zero parallel entities or duplicate engines.
  - *Option B:* Allow AGX to maintain independent roadmap and guidance stores for smaller non-technical tenants.
* **Implications:** Option A enforces Clean Architecture and prevents divergent compliance state machines. Option B introduces technical debt and synchronization overhead.
* **Provisional Safe Default:** **Option A**.

### Decision 2: Product & Assistant Naming Consolidation
* **Question:** What authoritative naming convention should govern the contextual guidance layer and conversational AI assistant?
* **Options:**
  - *Option A (Recommended):* Consolidate into a two-tier brand hierarchy: **"Skanda Guide"** for passive, governed, contextual guidance tooltips and walkthrough tours; **"Skanda Copilot"** for the interactive conversational AI assistant routed through the shared gateway. Deprecate "Skanda AI", "Ask Skanda", and "AI GRC Consultant".
  - *Option B:* Maintain distinct named assistants for each module (e.g. "Policy Assistant", "Risk Advisor", "Onboarding Bot").
* **Implications:** Option A creates a cohesive user experience, reduces cognitive load for non-technical users, and prevents architectural assistant sprawl. Option B fragments conversation history.
* **Provisional Safe Default:** **Option A**.

### Decision 3: Claims Policy Ownership & Copy Review Workflow
* **Question:** How should the platform enforce claims governance and eliminate unsubstantiated compliance promises?
* **Options:**
  - *Option A (Recommended):* Adopt the formal Claims Policy (`AGX-0-CLM-001`). Deploy an automated regex/AST claims scanner in the CI/CD pipeline to block forbidden claims (e.g. "100% Compliant", "Audit-Ready", "Guaranteed Certification"). Require mandatory dual sign-off from the CISO and Lead Legal Counsel before any new customer-facing copy or marketing text can be published.
  - *Option B:* Rely on informal developer review during pull requests without automated scanning.
* **Implications:** Option A guarantees regulatory truthfulness, protects auditor credibility, and eliminates legal misrepresentation liabilities. Option B permits claims drift (evidenced by 62 existing occurrences in legacy code).
* **Provisional Safe Default:** **Option A**.

### Decision 4: Consultant Experience Scope & Membership Prerequisite
* **Question:** How should the consultant experience (Navigator NAV-C) be scheduled given the current single-tenant user model?
* **Options:**
  - *Option A (Recommended):* Formally designate Navigator NAV-C as `BLOCKED_BY_DEPENDENCY` on platform multi-tenant membership architecture. Require a dedicated engineering stage to introduce `user_tenant_delegations` and cryptographic session switching before consultant features are enabled.
  - *Option B:* Implement an interim consultant mode allowing users to switch tenants via client-supplied request headers or query parameters.
* **Implications:** Option A maintains absolute cryptographic tenant isolation and prevents cross-tenant data leakage (`FIND-002`, `T-03`). Option B introduces critical P0 multi-tenancy vulnerabilities.
* **Provisional Safe Default:** **Option A**.

### Decision 5: Launch Document Templates & Copyright Licensing Classification
* **Question:** Which document templates should be delivered at launch, who authors them, and under what intellectual property licensing?
* **Options:**
  - *Option A (Recommended):* Launch with 3 foundational governed templates: (1) Information Security Policy (ISO 27001 Clause 5.2), (2) Access Control Policy (Annex A.8.2 / A.8.3), and (3) Incident Response Procedure (Annex A.5.24–A.5.28). Authored by Lead GRC Consultant; reviewed by Legal Counsel. Derived text classified strictly as `PARAPHRASE_ONLY` or `IDENTIFIERS_ONLY` to comply with copyright standards.
  - *Option B:* Generate an uncurated pack of 25 policy templates using an external LLM without legal review.
* **Implications:** Option A guarantees high legal quality, avoids copyright infringement, and ensures four-eyes review. Option B risks publishing legally defective templates.
* **Provisional Safe Default:** **Option A**.

### Decision 6: Deterministic Document Generation First with Mode P AI Gating
* **Question:** How should document generation operate while the AI Gateway remains in Mode P awaiting Decision SI-D01?
* **Options:**
  - *Option A (Recommended):* Build the core document generator in AGX-2 as a pure, deterministic, versioned function of (template version, customer answers). Layer AI-assisted drafting and text improvement in AGX-3 through the shared gateway, displaying explicit "AI drafting unavailable in Mode P" states until SI-D01 is approved.
  - *Option B:* Delay document generation entirely until SI-D01 is approved and live Gemini models are enabled.
* **Implications:** Option A unblocks customer document generation immediately; 100% of policy drafts can be created without external AI dependencies. Option B leaves customers without document generation capabilities.
* **Provisional Safe Default:** **Option A**.

### Decision 7: Employee Acknowledgement Scope & Directory Prerequisite
* **Question:** What prerequisites must be satisfied before enabling policy acknowledgement campaigns (AGX-4)?
* **Options:**
  - *Option A (Recommended):* Mark Phase AGX-4 as `BLOCKED_BY_DEPENDENCY` until an enterprise identity directory sync (SCIM 2.0 / Entra ID / Google Workspace) is deployed, a documented lawful privacy basis under GDPR/DPDP is approved, and notification delivery infrastructure is verified. Prohibit mock employee records.
  - *Option B:* Allow administrators to upload ad-hoc CSV files of employee emails without directory integration.
* **Implications:** Option A ensures data integrity, compliance with privacy legislation, and authentic audit non-repudiation. Option B risks storing unvetted personal data and generating invalid audit trails.
* **Provisional Safe Default:** **Option A**.

### Decision 8: "Explore Skanda" Demo Workspace Isolation Policy
* **Question:** How should the guided demo experience for prospective customers be partitioned from production data?
* **Options:**
  - *Option A (Recommended):* Provision a dedicated synthetic tenant (`tenant-demo`) containing exclusively labeled synthetic fixtures (e.g. "Acme Demo Corp"). Render a persistent, prominent warning banner ("DEMO ENVIRONMENT – SYNTHETIC DATA"). Enforce database and query-level isolation ensuring zero demo events pollute production compliance metrics. Automatically purge after 14 days.
  - *Option B:* Seed demo policies and tasks directly into new customer production tenants.
* **Implications:** Option A eliminates the risk of compliance data pollution and ensures audit reports reflect genuine customer ground truth. Option B violates Truth Model invariants.
* **Provisional Safe Default:** **Option A**.

### Decision 9: Treatment of Imported Compliance Programmes
* **Question:** How should control statuses and policies imported from external spreadsheets or existing GRC tools be classified?
* **Options:**
  - *Option A (Recommended):* Ingest all imported records under the status `IMPORTED_UNVERIFIED` or `SELF_REPORTED`. Prohibit displaying imported items as `IMPLEMENTED` or `VERIFIED` until authenticated audit evidence is uploaded, mapped, and human-approved.
  - *Option B:* Allow users to import spreadsheets and immediately mark controls as 100% implemented.
* **Implications:** Option A maintains evidentiary truthfulness and prevents false executive assurance. Option B creates audit failure risks during external third-party certification.
* **Provisional Safe Default:** **Option A**.

### Decision 10: Launch Frameworks Scope & Legal Certification Wording
* **Question:** Which frameworks should be offered at launch, and what legal terminology must govern each type?
* **Options:**
  - *Option A (Recommended):* Restrict launch to validated framework content: ISO/IEC 27001:2022 & ISO/IEC 42001:2023 (Class: "Management System Certification"); SOC 2 Type II (Class: "Attestation Report"); India DPDP Act 2023 (Class: "Statutory Regulation" — maintained under LIRA verification envelope as `UNVERIFIED`). Prohibit the word "certification" for SOC 2 and regulations.
  - *Option B:* Offer all 12 frameworks mentioned in marketing materials, treating all as certifiable standards.
* **Implications:** Option A reflects rigorous legal reality and aligns with AICPA and statutory rules. Option B misrepresents regulatory frameworks and damages brand trust.
* **Provisional Safe Default:** **Option A**.

### Decision 11: Locale Registry, Support Levels & Translation Governance
* **Question:** Which regional locales should be supported at launch, and how should translation completeness be governed?
* **Options:**
  - *Option A (Recommended):* Standardize on the 17 BCP 47 locales configured in `src/i18n/config.ts`. Designate a locale as "Officially Supported" only when verified translation completeness exceeds 85% of core namespaces. Default platform locale and fallback is `en-IN`. Machine translations require qualified human review before publication.
  - *Option B:* Allow dynamic runtime translation via Google Translate API for any user locale without human review.
* **Implications:** Option A guarantees grammatical, cultural, and legal accuracy in GRC terminology. Option B introduces inaccurate translations of statutory and contractual terms.
* **Provisional Safe Default:** **Option A**.

### Decision 12: Handling Free-Text Onboarding Answers During Gateway Mode P
* **Question:** How should natural-language onboarding answers be handled while the AI Gateway is restricted to Mode P?
* **Options:**
  - *Option A (Recommended):* Store free-text answers verbatim in `cm_organization_profiles` as self-reported customer statements. Do not perform automated regex or heuristic field derivation. Present structured field options for user confirmation. Enable AI-assisted extraction only after Decision SI-D01 is approved.
  - *Option B:* Run heuristic regex extraction over free text and silently auto-populate compliance profile fields.
* **Implications:** Option A preserves user intent accurately without introducing corrupted organizational profile data. Option B results in high error rates and brittle profiling.
* **Provisional Safe Default:** **Option A**.

### Decision 13: Readiness Assessment Methodology Standard
* **Question:** How should the platform answer the customer question "How prepared are we?" without creating false assurance?
* **Options:**
  - *Option A (Recommended):* Prohibit any composite percentage score labelled "Readiness" or "Compliance". Present five objective, individually explained indicators with explicit denominators (Scope Defined, Requirements Mapped, Policies Drafted, Evidence Attached, Controls Tested). Display overall audit readiness as "Not Assessed" until an external auditor assessment is performed.
  - *Option B:* Compute a single readiness percentage (e.g. "78% Audit-Ready") by averaging checklist checkboxes.
* **Implications:** Option A adheres to professional GRC standards and prevents dangerous complacency. Option B creates false executive confidence and auditor friction.
* **Provisional Safe Default:** **Option A**.

### Decision 14: Dual-Terminology Seed Set & User Preference Mechanics
* **Question:** How should the 10 dual-terminology pairs be governed, and how should user preferences be persisted?
* **Options:**
  - *Option A (Recommended):* Implement a governed data model (`TerminologyEntry`) for the 10 seed pairs (e.g. "Statement of Applicability" $\leftrightarrow$ "List of Included Rules", "Nonconformity" $\leftrightarrow$ "Requirement Gap"). Default presentation preference from Navigator Experience Mode (Guided = Beginner-first, Professional = Professional-first); allow independent user override. Both terms remain accessible; search indexes both. Framework requirement text is never modified.
  - *Option B:* Replace standard GRC terms globally across all screens with simplified beginner terms.
* **Implications:** Option A educates beginners while maintaining professional depth and audit rigor. Option B alienates professional auditors and confuses framework cross-walks.
* **Provisional Safe Default:** **Option A**.

### Decision 15: Phased Rollout Sequencing & Server Entitlements
* **Question:** What rollout strategy should govern the release of the Guided GRC Experience?
* **Options:**
  - *Option A (Recommended):* Implement a 3-stage rollout: (1) Stage Alpha (Internal Skanda dogfooding tenant), (2) Stage Beta (Designated pilot cohorts under explicit beta agreements), (3) Stage GA (General Availability). Entitlements and feature flags (`agx.guided_experience`, `agx.doc_generation`) enforced strictly on the server.
  - *Option B:* Enable guided experience globally for all existing enterprise tenants immediately upon merge.
* **Implications:** Option A allows controlled operational validation and gathering user feedback. Option B risks disrupting existing enterprise user workflows.
* **Provisional Safe Default:** **Option A**.

### Decision 16: Database Migration Sequencing Across Unapplied Chain
* **Question:** How should database schema changes for AGX (Migration 020) be managed given that Migrations 002 through 016 remain unapplied to `data/skanda.sqlite`?
* **Options:**
  - *Option A (Recommended):* Author Migration 020 as an additive, reversible DDL script. Test and rehearse migration applications and rollbacks on isolated SQLite copies and disposable PostgreSQL test databases. Do not apply Migration 020 to the authoritative database `data/skanda.sqlite` during AGX-0.
  - *Option B:* Force-apply all unapplied migrations (002 through 016 and 020) directly to `data/skanda.sqlite`.
* **Implications:** Option A strictly satisfies Section 4.2 database protection rules. Option B risks database corruption and un-reversible data modifications.
* **Provisional Safe Default:** **Option A**.

### Decision 17: Test Tooling & Zero-New-Infrastructure Invariant
* **Question:** What test execution harness should be used for cross-programme journey acceptance and accessibility in AGX-5?
* **Options:**
  - *Option A (Recommended):* Reuse existing test infrastructure: Node 22 test runner, `tsx`, Vitest, and axe-core accessibility utilities already in the repository. Conduct manual heuristic evaluations for UX workflows. Zero new unapproved dependencies.
  - *Option B:* Install multiple heavy external E2E testing frameworks and cloud browser testing subscriptions.
* **Implications:** Option A avoids introducing dependency vulnerabilities and ensures lightweight CI execution. Option B violates Section 4.7 approval gates.
* **Provisional Safe Default:** **Option A**.

### Decision 18: Inherited Upstream Decisions Dependency Register
* **Question:** How should AGX handle dependencies on open provisional decisions from upstream programmes?
* **Options:**
  - *Option A (Recommended):* Maintain formal cross-programme dependencies on Decision SI-D01 (AI Gateway live provider calls), Decisions NAV-D01..D16 (Navigator architecture), and UCME-1D/1E decisions. If any upstream decision is modified or rejected, AGX fails safe to its documented fallback default.
  - *Option B:* Assume all upstream provisional decisions will be approved without changes.
* **Implications:** Option A ensures resilient architecture and prevents downstream rework if upstream decisions diverge. Option B creates brittle dependencies.
* **Provisional Safe Default:** **Option A**.

---

## 3. Summary of Recommendations & Next Steps

All eighteen decisions carry approved provisional safe defaults enabling Phase AGX-0 completion. Upon executive review, formal authorization of this Decision Request Pack will unlock Phase AGX-1 (Terminology & Claims Governance) and Phase AGX-2 (Guided Document Generation Foundation).
