# SKANDA GUIDED GRC EXPERIENCE (AGX) — Decisions Register & Decision Request Pack

| Field | Value |
|---|---|
| Program | SKANDA Guided GRC Experience, Terminology & Claims Governance (AGX) |
| Active Phase | `[AGX-0]` (Reconciliation and Discovery Gate) |
| Version | 2.0.0 |
| Date | 2026-11-19 |
| Status | Provisional Defaults Applied — Awaiting Executive Authorization |
| Operating Principle | Routine, reversible work proceeds under safe provisional defaults; consequential changes await executive sign-off |

---

## 1. Decision Index & Status Register (Decisions 1 to 18)

| Decision ID | Decision Title | Provisional Safe Default | Status | Impacted Phase |
|---|---|---|:---:|:---:|
| **AGX-D01** | Programme Ownership Map & Single Owner Invariant | Section 2 Ownership Map strictly governing; zero duplication of UCME-1E/Navigator | Provisional Default Applied | AGX-0..5 |
| **AGX-D02** | Product & Assistant Naming Consolidation | Guidance layer: "Skanda Guide"; Single Assistant: "Skanda Copilot" | Provisional Default Applied | AGX-1, AGX-3 |
| **AGX-D03** | Claims Policy Ownership & Review Gate | Automated claims scan in CI; CISO & Legal counsel human sign-off on copy | Provisional Default Applied | AGX-1 |
| **AGX-D04** | Consultant Experience Scope & Membership Prerequisite | NAV-C marked BLOCKED_BY_DEPENDENCY until multi-tenant membership model deployed | Provisional Default Applied | AGX-5 |
| **AGX-D05** | Launch Document Templates & Licensing Classification | 3 Core Templates (ISMS Policy, Access Control, Incident Response); PARAPHRASE_ONLY | Provisional Default Applied | AGX-2 |
| **AGX-D06** | Deterministic Generation First with Mode P AI Gating | Pure deterministic template generation in AGX-2; AI assistance blocked on SI-D01 | Provisional Default Applied | AGX-2, AGX-3 |
| **AGX-D07** | Employee Acknowledgement Scope & Directory Prerequisite | AGX-4 marked BLOCKED_BY_DEPENDENCY until external directory sync deployed | Provisional Default Applied | AGX-4 |
| **AGX-D08** | "Explore Skanda" Demo Workspace Isolation Policy | Dedicated `tenant-demo`, synthetic labels, zero data leakage into production metrics | Provisional Default Applied | AGX-1, AGX-5 |
| **AGX-D09** | Import Policy for Existing Compliance Programmes | Stored as `SELF_REPORTED` / `IMPORTED_UNVERIFIED`; never shown as implemented | Provisional Default Applied | AGX-0, AGX-5 |
| **AGX-D10** | Launch Frameworks Scope & Certification Wording | ISO 27001 & ISO 42001 (Certification); SOC 2 (Attestation); DPDP (UNVERIFIED) | Provisional Default Applied | AGX-1, AGX-2 |
| **AGX-D11** | Locale Registry, Completeness Thresholds & Fallback | 17 Configured Locales; 85% completeness threshold for "Supported"; Fallback `en-IN` | Provisional Default Applied | AGX-1 |
| **AGX-D12** | Handling Free-Text Onboarding Answers in Mode P | Stored verbatim as self-reported text; zero auto-extraction until gateway active | Provisional Default Applied | AGX-1, AGX-3 |
| **AGX-D13** | Readiness Assessment Methodology Standard | No composite readiness percentage; marked "Not Assessed" until methodology approved | Provisional Default Applied | AGX-0, AGX-5 |
| **AGX-D14** | Dual Terminology Seed Set & User Preference Default | 10 Governed Pairs; defaults from Experience Mode; user can override | Provisional Default Applied | AGX-1 |
| **AGX-D15** | Pilot Cohort, Rollout Sequencing & Entitlements | 3-Stage Rollout (Internal Alpha -> Controlled Beta -> GA); server-enforced flags | Provisional Default Applied | AGX-1, AGX-5 |
| **AGX-D16** | Database Migration Sequencing Across Unapplied Chain | Additive DDL rehearsed on copies; zero migrations to `data/skanda.sqlite` | Provisional Default Applied | AGX-2, AGX-4 |
| **AGX-D17** | Test Tooling & Zero-New-Infrastructure Invariant | Reuse existing Node/Vitest/Playwright harnesses; zero new unapproved dependencies | Provisional Default Applied | AGX-0..5 |
| **AGX-D18** | Inherited Provisional Decisions Dependency Register | Maintain dependencies on SI-D01, NAV-D01..D16, UCME decisions; fail safe | Provisional Default Applied | AGX-0..5 |

---

## 2. Detailed Decision Analysis & Compliance Justifications

### AGX-D01: Programme Ownership Map & Single Owner Invariant
* **Context:** Overlapping briefs risk duplicating roadmap generators, tour tracking, and task workspaces across UCME-1E, Navigator, and AGX.
* **Options Considered:**
  * *Option A (Single Ownership per Capability):* Enforce Section 2 mapping: UCME-1E owns discovery and roadmap generation; Navigator owns tours, guidance, next best action, and presentation; AGX owns dual terminology, claims policy, guided document generation, and journey acceptance.
  * *Option B (Shared Component Ownership):* Permit AGX to fork and maintain separate roadmap and tour components.
* **Provisional Safe Default:** **Option A (Single Ownership per Capability).**
* **Justification:** Eliminates code duplication, prevents divergent compliance states, and maintains Clean Architecture boundaries.

### AGX-D02: Product & Assistant Naming Consolidation
* **Context:** The brief mentions multiple assistant and guidance names: Skanda Guide, Skanda AI, Ask Skanda, AI GRC Consultant, and Navigator.
* **Options Considered:**
  * *Option A (Unified Dual-Brand Hierarchy):* Contextual guidance layer named **"Skanda Guide"**; interactive conversational assistant named **"Skanda Copilot"** (routed through shared AI Gateway).
  * *Option B (Multiple Competing Assistants):* Allow separate assistants for policies, onboarding, and general queries.
* **Provisional Safe Default:** **Option A (Unified Dual-Brand Hierarchy: Skanda Guide + Skanda Copilot).**
* **Justification:** Clarifies mental models for non-technical users and complies with Non-Negotiable #1 forbidding competing assistants.

### AGX-D03: Claims Policy Ownership & Review Gate
* **Context:** 62 occurrences of uncalibrated claims ("100% Compliant", "Audit-Ready") exist in the codebase.
* **Options Considered:**
  * *Option A (Automated Scan + Dual-Custody Review):* Automated regex/AST scanner in CI blocks forbidden claims in PRs; CISO and Lead Legal Counsel must sign off on any customer-facing copy.
  * *Option B (Unrestricted Marketing Copy):* Allow subjective claims in onboarding and dashboard copy.
* **Provisional Safe Default:** **Option A (Automated Scan + Dual-Custody Review).**
* **Justification:** Essential for truth in advertising, ISO 27001 auditor credibility, and preventing regulatory deception liabilities.

### AGX-D04: Consultant Experience Scope & Membership Prerequisite
* **Context:** Navigator NAV-C specifies a consultant mode, but the current platform has a 1:1 user-to-tenant model without cross-tenant delegation.
* **Options Considered:**
  * *Option A (Gate on Multi-Tenant Membership Architecture):* Mark NAV-C as `BLOCKED_BY_DEPENDENCY` until platform deploys a formal consultant delegation data model.
  * *Option B (Simulate Multi-Tenancy via Query Params):* Allow consultants to pass client tenant IDs in headers/queries.
* **Provisional Safe Default:** **Option A (Gate on Multi-Tenant Membership Architecture).**
* **Justification:** Option B creates severe cross-tenant data leakage vulnerabilities (`FIND-002`, `T-03`). Security must fail closed.

### AGX-D05: Launch Document Templates & Licensing Classification
* **Context:** Governed document generation requires authoritative templates that do not violate copyright standards.
* **Options Considered:**
  * *Option A (Core 3 Governed Templates with PARAPHRASE_ONLY):* Launch with 3 essential foundational policies: Information Security Policy, Access Control Policy, and Incident Response Procedure. Text derived from standards is classified as `PARAPHRASE_ONLY` or `IDENTIFIERS_ONLY`.
  * *Option B (Broad 25-Policy Pack):* Release unreviewed templates for all ISO 27001 controls.
* **Provisional Safe Default:** **Option A (Core 3 Governed Templates with PARAPHRASE_ONLY).**
* **Justification:** Ensures four-eyes legal and GRC review can be completed before launch; prevents copyright infringement of ISO/IEC text.

### AGX-D06: Deterministic Generation First with Mode P AI Gating
* **Context:** AI generation must not block basic customer document generation while SI-D01 is pending in Mode P.
* **Options Considered:**
  * *Option A (Deterministic Pure Functions First):* Build the generator in AGX-2 as a pure function of (template version, customer answers). Layer AI assistance in AGX-3 only after SI-D01 approval.
  * *Option B (AI-Only Document Generator):* Require Gemini API for all document drafting.
* **Provisional Safe Default:** **Option A (Deterministic Pure Functions First).**
* **Justification:** Ensures 100% availability for customers even when AI providers are offline or unconfigured; complies with Non-Negotiable #4.

### AGX-D07: Employee Acknowledgement Scope & Directory Prerequisite
* **Context:** Policy acknowledgement requires employee recipient rosters, which are personal data and require external directory sync.
* **Options Considered:**
  * *Option A (Gated Dependency on Directory Sync):* Mark AGX-4 as `BLOCKED_BY_DEPENDENCY` until SCIM/Entra ID integration and lawful privacy basis are established.
  * *Option B (Hardcoded Mock Recipient Rosters):* Simulate employee acknowledgements with synthetic names.
* **Provisional Safe Default:** **Option A (Gated Dependency on Directory Sync).**
* **Justification:** Option B breaches Truth Model non-negotiables by showing fake compliance acknowledgements to auditors.

### AGX-D08: "Explore Skanda" Demo Workspace Isolation Policy
* **Context:** Prospective customers need to explore the platform without polluting production compliance figures.
* **Options Considered:**
  * *Option A (Ephemeral Synthetic Tenant):* Demo workspace provisions a dedicated `tenant-demo` containing explicitly labeled synthetic data, expiring after 14 days, completely segregated from production reporting.
  * *Option B (Shared Demo Workspace):* Place sample data directly inside real customer tenants.
* **Provisional Safe Default:** **Option A (Ephemeral Synthetic Tenant with Explicit Labels).**
* **Justification:** Prevents accidental commingling of demo fixtures with genuine audit evidence.

### AGX-D09: Import Policy for Existing Compliance Programmes
* **Context:** Customers onboarding with existing compliance programs expect to import existing policy and control statuses.
* **Options Considered:**
  * *Option A (Self-Reported / Unverified Import State):* Imported data is flagged `IMPORTED_UNVERIFIED` and requires supporting evidence upload before contributing to verified implementation figures.
  * *Option B (Auto-Mark Imported Controls as Implemented):* Automatically accept imported spreadsheets as verified passes.
* **Provisional Safe Default:** **Option A (Self-Reported / Unverified Import State).**
* **Justification:** Preserves audit truthfulness; prevents false assurance.

### AGX-D10: Launch Frameworks Scope & Certification Wording
* **Context:** Frameworks have fundamentally different legal and audit structures.
* **Options Considered:**
  * *Option A (Categorized Framework Types):* Restrict launch to validated frameworks: ISO/IEC 27001:2022 & ISO/IEC 42001:2023 (Management System Certification), SOC 2 Type II (Attestation Report), India DPDP Act 2023 (Statutory Law — UNVERIFIED pending legal review). Prohibit "certification" wording for SOC 2 or regulations.
  * *Option B (Generic Compliance Matrix):* Treat all regulations and standards as "certifications".
* **Provisional Safe Default:** **Option A (Categorized Framework Types with Precise Legal Wording).**
* **Justification:** Accurately reflects legal reality and prevents regulatory misrepresentation.

### AGX-D11: Locale Registry, Completeness Thresholds & Fallback
* **Context:** Skanda serves global and regional markets across 17 locales.
* **Options Considered:**
  * *Option A (Governed 17-Locale Registry with Completeness Gate):* Use the 17 locales configured in `src/i18n/config.ts`. Mark a locale "Supported" only if translation completeness exceeds 85%. Default and fallback to `en-IN`.
  * *Option B (Dynamic Auto-Translate for All Languages):* Run unreviewed machine translation on the fly for all languages.
* **Provisional Safe Default:** **Option A (Governed 17-Locale Registry with 85% Completeness Gate).**
* **Justification:** Prevents unvetted, misleading GRC translations in critical compliance workflows.

### AGX-D12: Handling Free-Text Onboarding Answers in Mode P
* **Context:** In onboarding, non-technical users answer discovery questions in free text.
* **Options Considered:**
  * *Option A (Verbatim Storage with Human Review):* Store free text verbatim as self-reported context. Do not attempt unapproved local LLM extraction. Show AI suggestions only when shared gateway is active.
  * *Option B (Heuristic Keyword Matching):* Parse free text with brittle regular expressions into rigid enum values.
* **Provisional Safe Default:** **Option A (Verbatim Storage with Human Review).**
* **Justification:** Avoids corrupting organizational profiling with false automated assumptions.

### AGX-D13: Readiness Assessment Methodology Standard
* **Context:** The brief asks "How prepared are we?" and suggests readiness percentages.
* **Options Considered:**
  * *Option A (Explicit Individual Metrics; Readiness Not Assessed):* Present 5 objective factual indicators (Scope Declared, Requirements Profiled, Policies Drafted, Evidence Collected, Controls Tested) with explicit denominators. Mark overall readiness as "Not Assessed" until an expert-approved methodology is ratified.
  * *Option B (Simulated Single Readiness Score):* Compute an arbitrary percentage score ($0-100\%$) from completed checklist items.
* **Provisional Safe Default:** **Option A (Explicit Individual Metrics; Readiness Not Assessed).**
* **Justification:** Prevents artificial inflation of compliance readiness without formal auditor assessment.

### AGX-D14: Dual Terminology Seed Set & User Preference Default
* **Context:** Non-technical beginners and experienced GRC managers need different vocabularies for the same underlying concepts.
* **Options Considered:**
  * *Option A (Governed Terminology Model with Mode-Default Preference):* Provide 10 governed terminology pairs (`TerminologyEntry`). Default preference derived from Experience Mode (Guided = Beginner-first, Professional = Professional-first); user can override. Both terms always accessible.
  * *Option B (Hardcoded UI Copy Switches):* Hardcode conditional ternary operators in React components.
* **Provisional Safe Default:** **Option A (Governed Terminology Model with Mode-Default Preference).**
* **Justification:** Enables centralized terminology governance, translation parity, and searchability across both terms.

### AGX-D15: Pilot Cohort, Rollout Sequencing & Entitlements
* **Context:** Rolling out guided experience features requires phased operational risk management.
* **Options Considered:**
  * *Option A (3-Stage Phased Rollout with Server Flags):* Phase 1: Internal Dogfooding (Alpha); Phase 2: Controlled Beta (Designated pilot tenants); Phase 3: General Availability (GA). Feature access enforced server-side.
  * *Option B (Big Bang Global Release):* Enable all guided experience features for all tenants simultaneously.
* **Provisional Safe Default:** **Option A (3-Stage Phased Rollout with Server Flags).**
* **Justification:** Mitigates operational blast radius and allows refinement of guidance content with real user feedback.

### AGX-D16: Database Migration Sequencing Across Unapplied Chain
* **Context:** Migrations 002 through 016 remain unapplied to `data/skanda.sqlite`.
* **Options Considered:**
  * *Option A (Rehearsed Migration Pipeline on Copies):* Author AGX migrations (e.g. 020) with DDL and rollback scripts. Test on disposable SQLite copies and PostgreSQL test instances. Zero migrations applied to authoritative database without explicit user approval.
  * *Option B (Direct Migration Application):* Apply migration scripts directly to `data/skanda.sqlite`.
* **Provisional Safe Default:** **Option A (Rehearsed Migration Pipeline on Copies).**
* **Justification:** Strictly adheres to Section 4.2 database protection rules.

### AGX-D17: Test Tooling & Zero-New-Infrastructure Invariant
* **Context:** AGX-5 requires end-to-end journey verification and accessibility testing.
* **Options Considered:**
  * *Option A (Reuse Existing Tooling Baseline):* Reuse repository's installed `tsx`, Vitest, and Node 22 test runners. Accessibility validated using existing axe-core scripts or manual heuristic audits without adding unapproved dependencies.
  * *Option B (Install Multiple New E2E & Accessibility Frameworks):* Install unvetted testing libraries.
* **Provisional Safe Default:** **Option A (Reuse Existing Tooling Baseline).**
* **Justification:** Complies with Section 4.7 approval gate forbidding new infrastructure without approval.

### AGX-D18: Inherited Provisional Decisions Dependency Register
* **Context:** AGX interfaces with previous stages and inherits their provisional decisions.
* **Options Considered:**
  * *Option A (Formal Dependency Tracking):* Record explicit dependencies on SI-D01 (AI Gateway live provider calls), NAV-D01..D16 (Navigator architecture), and UCME decisions. Maintain fail-safe defaults if any upstream decision is rejected.
  * *Option B (Assume Upstream Approvals):* Proceed under the assumption that all provisional decisions are approved.
* **Provisional Safe Default:** **Option A (Formal Dependency Tracking).**
* **Justification:** Prevents architectural dead-ends if upstream executive authorizations diverge.
