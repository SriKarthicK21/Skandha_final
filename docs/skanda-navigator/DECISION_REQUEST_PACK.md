# SKANDA NAVIGATOR: DECISION REQUEST PACK
## Formal Architectural, Governance & Operational Decisions — Phase NAV-0

**Document Reference:** `SKD-NAV-0-DEC-001`  
**Classification:** RESTRICTED — EXECUTIVE DECISION RECORD  
**Program:** SKANDA Navigator — Phase NAV-0  
**Status:** **PROVISIONAL — AWAITING EXECUTIVE AUTHORIZATION**  
**Governing Directive:** SKANDA Navigator Directive (v2) §0, §4  

---

### 1. Decision Governance & Approval Rules

In strict compliance with Section 0 (Rule 4) and Section 4:
1. **Zero Autonomous Ratification:** No decision in this pack is ratified autonomously. All determinations remain **"Provisional, awaiting approval"** until explicitly authorized by the named Executive Sponsor.
2. **Safe Provisional Defaults (Option A):** Safe architectural defaults are assigned to every decision to unblock specifications without making irreversible code or schema commitments.
3. **Sixteen Mandated Decisions:** Addresses all sixteen items mandated by the directive, reconciling brief inconsistencies and establishing strict single-owner boundaries.

---

### 2. Detailed Decision Profiles (Decisions NAV-D01 through NAV-D16)

#### Decision NAV-D01: Navigator & UCME-1E Architectural Boundary
- **Question:** Should Navigator layer on UCME-1E roadmap and task services, or implement its own parallel roadmap and task tables?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Layer Navigator on UCME-1E**. Navigator consumes `cm_implementation_roadmaps` and `cm_implementation_tasks` directly. Navigator adds only presentation grouping and guidance references. Rejects proposed tables `navigator_roadmaps`, `navigator_roadmap_phases`, `navigator_roadmap_tasks`, and `navigator_task_progress`.
  - **Option B:** Standalone Roadmap Persistence (create parallel navigator tables).
- **Implications:**
  - *Business:* Eliminates user confusion; ensures a single source of compliance progress.
  - *Security:* Preserves UCME-1E's Four-Eyes task verification and tamper-evident audit trail.
  - *Technical Dependency:* Couples Navigator Phase NAV-3 to UCME-1E delivery.
  - *Cost Drivers:* Zero duplicate database storage or migration overhead.
- **Consequence of Deferral:** Safe default Option A applied. Phase NAV-3 remains blocked until UCME-1E is delivered.
- **Approval Owner:** Executive Sponsor / CTO
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D02: Guidance Content Authoring, Review & Copyright Policy
- **Question:** Who authors, reviews, and approves guidance and tour content, and what licensing policy governs statutory paraphrases?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Governed Human Authoring & Strict Paraphrase Only**. Content authored by certified GRC specialists, approved via Four-Eyes review (`approver !== author`), and version-pinned. Strictly enforces `IDENTIFIERS_ONLY` (clause codes and titles) and `PARAPHRASE_ONLY` (Skanda-authored summaries). AI generation is strictly barred.
  - **Option B:** Automated AI Generation of Guidance Text.
- **Implications:**
  - *Business:* High-trust, legally defensible guidance for external audits.
  - *Privacy/Security:* Zero risk of copyright infringement litigation from standards bodies (ISO, IEC).
  - *Operational:* Requires designated GRC content authors and reviewers.
  - *Cost Drivers:* Specialized human GRC editorial effort.
- **Consequence of Deferral:** Safe default Option A applied; synthetic test packs used in CI.
- **Approval Owner:** General Counsel / Chief Product Officer
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D03: Guidance & Tour Governance Lifecycle
- **Question:** Should Navigator adapt the UCME-1D-1 Clean Architecture governance lifecycle for global guidance and tour content?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Adapt UCME-1D-1 Governance Lifecycle**. Implement state machine (`DRAFT` $\to$ `IN_REVIEW` $\to$ `APPROVED` $\to$ `PUBLISHED` $\to$ `SUPERSEDED`), canonical JSON serialization, SHA-256 fingerprinting, and immutable version increments.
  - **Option B:** Direct CMS Table Editing (unversioned rows with direct admin updates).
- **Implications:**
  - *Business:* Provides an unshakeable audit trail demonstrating what guidance was displayed to users at any historical timestamp.
  - *Security:* Prevents unauthorized tampering or silent drift of regulatory instructions.
  - *Technical Dependency:* Reuses `canonicalHasher.ts` and `stateMachine.ts` patterns from UCME-1D-1.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Chief Architect / GRC Lead
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D04: Consultant Mode Scope & Multi-Tenant Model
- **Question:** Is Consultant Mode in scope now as a security capability, and how should it be handled given platform membership limitations?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Presentation Preference in NAV-1; Cross-Tenant Access Deferred to NAV-C**. In NAV-1, "Consultant Mode" ships strictly as a client-side presentation density preference with zero cross-tenant access. All cross-tenant delegation grants and multi-tenant portfolio features are segregated into Phase NAV-C and marked `BLOCKED_BY_DEPENDENCY` on platform multi-tenant membership.
  - **Option B:** Immediate Cross-Tenant Implementation using Client-Supplied Tenant Headers (REJECTED as severe security defect).
- **Implications:**
  - *Security:* Preserves Zero-Trust tenant isolation; prevents IDOR cross-tenant data leaks.
  - *Technical Dependency:* Unblocks NAV-1 through NAV-7 while waiting for platform multi-tenant architecture.
- **Consequence of Deferral:** Safe default Option A applied; NAV-C remains blocked.
- **Approval Owner:** CISO / Legal Counsel
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D05: AI Assistant Operation while SI-D01 is Pending
- **Question:** How should Navigator handle AI features while platform Decision SI-D01 remains pending?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Shared AI Gateway in Mode P with Explicit Unavailable State**. Route all AI calls exclusively through `AIGateway.ts`. Enforce Mode P (zero external network calls). Return an explicit, styled "AI guidance is currently unavailable" UI state. Prohibit presenting FakeProvider output as live advice.
  - **Option B:** Defer All AI Integration Components until SI-D01 is Ratified.
  - **Option C:** Direct Calls to Gemini API (REJECTED: violates `SEC-LIRA-01` containment).
- **Implications:**
  - *Security:* Guarantees zero tenant data egress to external LLM providers.
  - *Operational:* Scaffolds gateway contracts and RAG pipelines in NAV-6 without security compromise.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** AI Architect / CISO
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D06: Role Definitions & Segregation of Duties
- **Question:** Should Navigator introduce custom roles or map to existing `PolicyRegistry.ts` roles, and who holds dismissal authority?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **6 Standard Roles with PolicyRegistry Mapping**. Map to `TENANT_ADMIN`, `COMPLIANCE_LEAD`, `TASK_ASSIGNEE`, `INTERNAL_REVIEWER`, `AUDITOR_READ_ONLY`, and `PLATFORM_CONTENT_ADMIN`. Only `TENANT_ADMIN` and `COMPLIANCE_LEAD` may dismiss recommendations (requiring mandatory written justification).
  - **Option B:** Unrestricted Dismissal (any user can dismiss any recommendation).
- **Implications:**
  - *Security:* Enforces strict Segregation of Duties; prevents operational workers from hiding compliance gaps.
  - *Audit:* Every dismissal is an audited governance decision.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** CISO / GRC Lead Consultant
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D07: Dashboard Metric Governance & Forbidden Claims
- **Question:** How should compliance and task progress metrics be calculated and displayed to users?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Four-Fact Rule with Absolute Prohibition on False Compliance Scores**. Strictly enforce the Metric Definition Register. Display operational tasks, evidence coverage, control implementation, and audit readiness ("Not Assessed") side by side. Bar composite scores (e.g. "84% Compliant").
  - **Option B:** Allow Single Composite "Compliance Score".
- **Implications:**
  - *Legal/Regulatory:* Eliminates fraudulent compliance liability during external certification audits.
  - *Product:* Aligns with Big-4 consulting integrity standards.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** GRC Lead Consultant / Executive Sponsor
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D08: Recommendation Rules, Priority Ordering & Lifecycle
- **Question:** What priority logic, deduplication keys, and lifecycle rules should govern Next Best Action?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Deterministic Risk-Based Server Evaluation**. Priority ranking: Critical Risks (95-100) $\to$ Statutory Gaps (85-94) $\to$ Overdue CAPAs (75-84) $\to$ Blocking Dependencies (65-74) $\to$ Expiring Evidence (50-64) $\to$ Recommended Reviews (30-49). Deduplicate on `(tenant_id, source_entity_type, source_entity_id)`. Dismissal mutates card state only; underlying gap remains open.
  - **Option B:** Client-Side In-Memory Scoring (REJECTED: consumes hardcoded mock data).
- **Implications:**
  - *Technical:* Replaces mock client engine with reliable server-side persistence in SQLite/Postgres.
  - *Operational:* Provides repeatable, transparent task recommendations.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Product Architect / Lead Backend Engineer
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D09: Tour Eligibility, Re-Trigger Policy & Analytics
- **Question:** How should tour eligibility, re-triggering upon version updates, and analytics retention be governed?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Server-Evaluated Eligibility with Major-Version Re-Trigger**. Eligibility evaluated server-side based on user role and tenant entitlements. Tours re-trigger automatically only on major version increments (`content_version` major bump). Analytics collect minimal, tenant-scoped aggregate counts with zero PII.
  - **Option B:** LocalStorage-Only Tracking with Client Overrides.
- **Implications:**
  - *Privacy:* GDPR Article 5(1)(c) data minimization.
  - *UX:* Prevents irritating repetitive popups across multiple devices.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Chief Product Officer / Data Protection Officer
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D10: Locale List, Support Levels & Translation Governance
- **Question:** Which locales are supported, what constitutes support, and how are guidance translations governed?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **17 BCP 47 Locales with Human GRC Review for Guidance**. Baseline reference: `en-US` (100% complete). Translations externalized to `navigator.json`. Translations of statutory guidance require review by qualified GRC linguists. Unreviewed machine translation is barred.
  - **Option B:** Unvetted Automated Machine Translation for All Screens.
- **Implications:**
  - *Business:* Eliminates statutory translation errors in multi-jurisdictional compliance operations.
  - *Technical:* Reuses existing platform i18next registry.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Internationalization Lead / General Counsel
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D11: Event Contract Consumption & Dead-Letter Ownership
- **Question:** How should Navigator consume domain events from core modules, and who owns dead-letter queues?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Transactional Outbox Broker Consumption with Idempotency**. Consume events (`policy_approved`, `risk_updated`, `evidence_verified`) via `OutboxBrokerService`. Key idempotency on `(tenant_id, event_id)`. Re-verify tenant context against database before processing. Dead-letter queue owned by Platform Backend Operations.
  - **Option B:** Direct Synchronous Database Triggers.
- **Implications:**
  - *Reliability:* Decouples core GRC mutations from Navigator recommendation updates.
  - *Security:* Prevents forged tenant events from poisoning recommendation state.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Principal Backend Engineer / Infrastructure Lead
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D12: Feature Flag Hierarchy & Rollout Policy
- **Question:** What feature flag hierarchy and kill-switch architecture should govern Navigator?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Hierarchical Server-Enforced Feature Flags**. Master kill-switch `navigator.enabled` (defaults to OFF). Child flags: `navigator.guided_mode`, `navigator.product_tours`, `navigator.contextual_guidance`, `navigator.next_best_action`, `navigator.ai_assistant`. Child flags are inert when master is OFF. Rollback switches flags off with zero data loss.
  - **Option B:** Client-Side Feature Toggles.
- **Implications:**
  - *Operational:* Instant kill-switch capability in case of incident or performance degradation.
  - *Security:* Prevents client-side manipulation of unreleased capabilities.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** CTO / VP Engineering
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D13: Activity Data Retention & Analytics Lawful Basis
- **Question:** What is the retention schedule for activity resume pointers, and what is the lawful basis for analytics?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **GDPR Art 6(1)(f) Legitimate Interest & 90-Day Resume Retention**. Lawful basis: legitimate interest in facilitating enterprise compliance workflow continuity. Activity resume records purged after 90 days of inactivity. Aggregated tour metrics retained for 365 days.
  - **Option B:** Indefinite Retention without Data Classification.
- **Implications:**
  - *Privacy:* Full compliance with GDPR/DPDP storage limitation and purpose limitation principles.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Data Protection Officer (DPO) / Legal Counsel
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D14: Migration Sequencing across the Unapplied Chain
- **Question:** How should Migration 019 be sequenced given that Migrations 013-018 remain unapplied to `data/skanda.sqlite`?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Isolated Rehearsals on Copies; Zero Authoritative DB Writes**. Migration 019 authored as additive DDL. Rehearsed on fresh scratch databases replaying Migrations 001 through 018. `data/skanda.sqlite` remains 100% frozen until formal multi-migration executive cutover.
  - **Option B:** Direct Application of Migrations 013-019 to `data/skanda.sqlite` (REJECTED: violates Section 2.2).
- **Implications:**
  - *Database Integrity:* Guarantees zero downtime and zero schema corruption on the authoritative database.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Senior Database Architect / CTO
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D15: Test Tooling & Dependency Authorizations
- **Question:** Should new testing frameworks (Playwright, Cypress, axe-core) be installed, or should existing tooling be used?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Utilize Existing `tsx`, `vitest`, and `@testing-library`**. Defer installing Playwright, Cypress, or axe-core. Emulate accessibility assertions via `@testing-library/dom` ARIA queries and custom layout bounding-box checkers. Propose external tooling as an explicit executive authorization gate.
  - **Option B:** Immediately Install Playwright and axe-core (REJECTED: violates Section 2.6 approval gate).
- **Implications:**
  - *Technical:* Zero dependency churn or package-lock pollution.
  - *Cost Drivers:* Zero additional CI compute or headless browser installation overhead.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** QA Automation Lead / Chief Architect
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

#### Decision NAV-D16: Alignment with Inherited Platform & LIRA Decisions
- **Question:** How should Navigator align with inherited provisional decisions (UCME-D01..D10, LIRA-D01..D14, SI-D01)?
- **Options:**
  - **Option A (Safe Default & AI Recommendation):** **Harmonized Zero-Trust & Mode P Posture**. Formally inherit UCME's dual-stack tenancy, Four-Eyes segregation, and copyright paraphrase policy. Strictly conform to SI-3B's Mode P simulation until SI-D01 is approved. Acknowledge LIRA's `SEC-LIRA-01` finding by strictly avoiding legacy direct AI routes.
  - **Option B:** Independent Divergent Implementations.
- **Implications:**
  - *Architecture:* Unifies platform governance across all modules into one cohesive enterprise framework.
- **Consequence of Deferral:** Safe default Option A applied.
- **Approval Owner:** Principal Enterprise Architect
- **Approval State:** `PROVISIONAL` (Provisional Default: Option A)

---

### 3. Decision Tiers & Implementation Sequencing

| Tier | Description | Included Decisions | Unblocks Work Package |
| :---: | :--- | :--- | :--- |
| **Tier 1 (Immediate)** | Required to authorize and start Phase NAV-1 | **NAV-D01, NAV-D04, NAV-D06, NAV-D12, NAV-D14** | Phase NAV-1: Foundation & Preferences |
| **Tier 2 (Pre-NAV-2/4)**| Required before authoring tours & guidance | **NAV-D02, NAV-D03, NAV-D09, NAV-D10** | Phase NAV-2 (Tours) & NAV-4 (Guidance) |
| **Tier 3 (Pre-NAV-5/6)**| Required for recommendations & AI assistant | **NAV-D05, NAV-D07, NAV-D08, NAV-D11** | Phase NAV-5 (NBA) & NAV-6 (AI Gateway) |
| **Tier 4 (Hardening)**  | Required for production audit & consultant access | **NAV-D13, NAV-D15, NAV-D16** | Phase NAV-7 (Hardening) & NAV-C (Consultant) |
