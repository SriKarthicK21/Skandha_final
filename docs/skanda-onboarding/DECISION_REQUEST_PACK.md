# SKANDA ADAPTIVE TENANT ONBOARDING — Formal Decision Request Pack

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-DECISION-PACK-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 12) |
| Target Reviewer | Executive Leadership / Program Authority / Chief Information Security Officer |
| Author | Principal Enterprise SaaS Architect, Chief Product Officer, Senior GRC Domain Architect |
| Date | 2026-11-19 |
| Status | **FORMAL EXECUTIVE DECISION PACK AWAITING RATIFICATION** |

---

## Executive Summary

This Decision Request Pack presents the 18 architectural, governance, and operational decisions governing the execution of the **SKANDA Adaptive Tenant Onboarding and Organisational Discovery Engine (v2)**. For each decision, options, trade-offs across six enterprise vectors (Business, Security, Privacy, Technical Dependencies, Operational Feasibility, Cost Drivers), alternatives, AI recommendations, and consequences of approval vs. rejection are rigorously documented.

---

### DEC-01: Ownership Boundary with UCME-1E, AGX-5, and Navigator

* **Question:** How shall the architectural and operational boundaries between Tenant Onboarding (this programme), UCME-1E, AGX-5, and Navigator be established?
* **Options Considered:**
  * *Option A (Fragmented):* Onboarding maintains an independent, parallel questionnaire engine, compliance database, and tour UI.
  * *Option B (Recommended):* Strict Single-Owner Principle. Onboarding (ONB) owns organization profile, session persistence, idempotent provisioning, server-side entitlement checks, and document intake. UCME-1E owns the governed question bank (`cm_question_bank`) and diagnostic gap engine. Navigator owns experience-mode preferences and tour guides. AGX-5 is consolidated into this execution stream.
  * *Option C (External Delegated):* Defer onboarding entirely until UCME-1E and Navigator reach GA.
* **Implications:**
  * *Business:* Rapid time-to-market; prevents confusing customer experiences caused by competing wizards.
  * *Security:* Centralized authorization and tenant boundary validation; zero orphaned micro-services.
  * *Privacy:* Clear data provenance; organization profile data isolated from diagnostic compliance answers.
  * *Technical Dependency:* Requires clean API/service interfaces to UCME-1E question bank and Navigator modes.
  * *Operational:* Eliminates duplicate engineering maintenance across teams.
  * *Cost Drivers:* Development efficiency saves significant cross-team rework; infrastructure reuse minimizes database overhead.
* **Alternatives:** Maintain temporary UI wrappers that call divergent backend services (rejected: high technical debt).
* **AI Recommendation:** **Option B (Strict Single-Owner Model with Unified AGX-5 Alignment).**
* **Consequences of Approval:** Clean architectural separation, zero duplicated tables, and unified customer journey.
* **Consequences of Rejection:** Continued code divergence, conflicting question schemas, and fractured audit trails.

---

### DEC-02: Self-Reported Maturity Computation & Display Rules

* **Question:** Should SKANDA compute and display a synthetic "Maturity Level (0–5)" based on self-reported onboarding answers?
* **Options Considered:**
  * *Option A:* Compute an internal algorithmic score (0–5) using weighted questionnaire responses.
  * *Option B (Recommended):* **Do not compute a numerical maturity score.** Display qualitative operational practice indicators only (e.g., "Documented Policies Established", "Automated Backups Operational"), labelled strictly as *Self-Reported Baseline*.
  * *Option C:* Display maturity scores with an asterisk disclaiming legal certification.
* **Implications:**
  * *Business:* Protects SKANDA from false claims liability. Underwriters and certification bodies reject unverified maturity claims.
  * *Security:* Prevents false sense of security among startup founders who might assume a "Level 4" rating means they are immune to breach.
  * *Privacy:* Minimal data profiling of organizational capability.
  * *Technical Dependency:* Removes complex, uncalibrated scoring logic from the onboarding path.
  * *Operational:* Simplifies customer support; eliminates disputes over arbitrary point deductions.
  * *Cost Drivers:* Zero ongoing spend for algorithmic tuning and validation.
* **Alternatives:** Standardize on CMMI or NIST CSF 2.0 tiers only after an independent third-party auditor ratifies the scoring methodology.
* **AI Recommendation:** **Option B (Qualitative Practice Indicators Only; Numerical Scoring Strictly Prohibited).**
* **Consequences of Approval:** 100% compliance with Claims Governance Policy and Truthfulness Non-Negotiables.
* **Consequences of Rejection:** Severe risk of claims violations, potential audit challenge, and legal liability.

---

### DEC-03: Authorship, Review Roles, and Legal Review of Suggestion Rules

* **Question:** What policy shall govern the authoring, validation, and licensing of suggestion rules and question content?
* **Options Considered:**
  * *Option A:* Developers author rules based on public online compliance summaries.
  * *Option B (Recommended):* Governed authoring workflow: Senior GRC Architect drafts rules; Legal / Regulatory Counsel conducts Four-Eyes review; content is versioned in Git with assigned licence classes (`PUBLIC_DOMAIN`, `PARAPHRASE_ONLY`, `IDENTIFIERS_ONLY`). In CI/CD, synthetic rule fixtures ("Synthland") are used.
  * *Option C:* Use generative AI to synthesize rules on the fly from raw regulatory text.
* **Implications:**
  * *Business:* Protects against copyright infringement claims from standards bodies (ISO, AICPA, PCI SSC).
  * *Security:* Prevents hallucinated or corrupted security requirements from reaching customers.
  * *Privacy:* Protects proprietary rule heuristics from leaking into public model training sets.
  * *Technical Dependency:* Requires rule catalog versioning in `cm_question_bank` and `onb_suggestion_rules`.
  * *Operational:* Clear review cadences for annual standard updates (e.g. ISO 27001:2022).
  * *Cost Drivers:* Legal/GRC review time; zero commercial licensing fees for public domain and paraphrased standards.
* **Alternatives:** Purchase commercial compliance content packs (costly, creates third-party vendor lock-in).
* **AI Recommendation:** **Option B (Governed Expert Authorship with Four-Eyes Review and Strict Licensing).**
* **Consequences of Approval:** Defensible, legally compliant knowledge base with unambiguous intellectual property rights.
* **Consequences of Rejection:** High exposure to copyright infringement and statutory misinformation.

---

### DEC-04: Document Intake Infrastructure & Quarantine Volume (ONB-3B)

* **Question:** What infrastructure shall be selected for document OCR, malware scanning, storage, and quarantine in sub-phase ONB-3B?
* **Options Considered:**
  * *Option A:* Store files directly in local application filesystem without scanning or quarantine.
  * *Option B (Recommended):* Multi-stage pipeline: (1) In-memory MIME and magic-number sniffing, (2) Streaming antivirus inspection via ClamAV daemon, (3) Isolated S3/Blob quarantine volume with AES-256-GCM encryption, (4) Local Tesseract OCR extraction with prompt-injection sanitization, (5) Final transfer to immutable evidence vault only upon verification.
  * *Option C:* Direct upload to public cloud SaaS OCR without local quarantine.
* **Implications:**
  * *Business:* Guarantees enterprise customer trust when uploading sensitive governance documents (SOC 2, ISO certs, DPAs).
  * *Security:* Completely isolates malicious payloads, archive bombs, and executable scripts from server infrastructure.
  * *Privacy:* Encrypted at rest; tenant-isolated keys derived via HKDF-SHA-256.
  * *Technical Dependency:* Requires containerized ClamAV daemon and Tesseract OCR engine.
  * *Operational:* Operations team manages scanner virus definition updates.
  * *Cost Drivers:* S3/Blob storage costs (negligible for text/PDF), compute for local OCR/AV containers.
* **Alternatives:** Commercial cloud vision APIs (AWS Textract, Google Cloud Document AI) — rejected pending SI-D01 approval.
* **AI Recommendation:** **Option B (Air-Gapped Local Pipeline with Dedicated Quarantine Volume in ONB-3B).**
* **Consequences of Approval:** Zero-trust upload pipeline meeting SOC 2 CC6.6 and ISO 27001 A.8.7 requirements.
* **Consequences of Rejection:** High vulnerability to malware injection, ransomware, and server compromise.

---

### DEC-05: AI Use on Profile Text and Documents While SI-D01 is Pending

* **Question:** How shall the system handle AI-assisted suggestions on customer profile text and uploaded documents prior to SI-D01 approval?
* **Options Considered:**
  * *Option A:* Connect to developer's personal Gemini/OpenAI API key to enable live features.
  * *Option B (Recommended):* **Strict Mode P Enforcement.** All AI-assisted suggestion cards display an explicit `Mode P (Offline / Deterministic Mode)` badge. Suggestion cards render deterministic rule-based outputs. Zero document text or profile text enters external prompts.
  * *Option C:* Hide all suggestion cards entirely until SI-D01 is approved.
* **Implications:**
  * *Business:* Customers experience smooth, predictable workflow without external API service outages or latency spikes.
  * *Security:* Total assurance against data leakage; zero outbound network calls in test and development.
  * *Privacy:* 100% compliant with GDPR Art. 28 and DPDP statutory restrictions.
  * *Technical Dependency:* Routes through `ProviderRouter` with `FakeProvider`.
  * *Operational:* Seamless cutover to live models once executive authorization is granted.
  * *Cost Drivers:* Zero external API consumption costs.
* **Alternatives:** Mock static JSON responses disguised as live AI (strictly forbidden by Master Principle 6).
* **AI Recommendation:** **Option B (Strict Mode P Enforcement with Transparent Badging and Rule Fallbacks).**
* **Consequences of Approval:** Clean security posture, zero credential leakage, and full readiness for live AI rollout.
* **Consequences of Rejection:** Security boundary breach or complete user workflow blockage.

---

### DEC-06: Single-Administrator Approval Policy for Early-Stage Organizations

* **Question:** How shall approval workflows be configured for early-stage organizations where a single administrator performs all GRC tasks?
* **Options Considered:**
  * *Option A:* Enforce strict Segregation of Duties (SoD) requiring two distinct human accounts for all actions, blocking small startups.
  * *Option B (Recommended):* Permit a single authorized administrator to confirm initial onboarding configurations, explicitly recorded in the audit trail as `"single-person approval, no independent review"`. Enforce strict SoD for all downstream production actions (policy approval, risk acceptance, auditor sign-off).
  * *Option C:* Allow the system to automatically generate a simulated second approver.
* **Implications:**
  * *Business:* Eliminates massive onboarding drop-off for pre-seed and seed-stage startups with 1–10 employees.
  * *Security:* Transparent audit logging; explicitly flags the absence of independent review for external auditors.
  * *Privacy:* Minimizes user accounts required for initial setup.
  * *Technical Dependency:* Requires audit ledger to tag approval mode in metadata.
  * *Operational:* Clear upgrade prompt to add team members as organization grows.
  * *Cost Drivers:* Reduces startup customer churn.
* **Alternatives:** Exempt startups from audit logging (rejected: destroys compliance validity).
* **AI Recommendation:** **Option B (Permit Single-Person Onboarding with Explicit Audit Labeling; Strict Downstream SoD).**
* **Consequences of Approval:** Startup-friendly onboarding with full audit defensibility.
* **Consequences of Rejection:** Startups are blocked from completing onboarding, forcing them to fabricate dummy employee accounts.

---

### DEC-07: Team Invitations, Delivery Channel, and Token Governance

* **Question:** How shall team member invitations be handled during onboarding without exposing email infrastructure or creating security risks?
* **Options Considered:**
  * *Option A:* Send immediate SMTP/SES emails to all invited addresses during wizard execution.
  * *Option B (Recommended):* Generate cryptographically signed, single-use, time-bound invitation tokens (72-hour TTL). In development/staging, tokens are returned in the API response and displayed in-app; real email transmission is gated behind an explicit administrative approval gate and verified email domain configuration.
  * *Option C:* Pre-create full user accounts with shared default passwords.
* **Implications:**
  * *Business:* Prevents unsolicited emails from being sent to enterprise executives before company setup is finalized.
  * *Security:* HMAC-SHA-256 signed tokens; brute-force resistant; no default credentials shipped.
  * *Privacy:* Target email addresses are not transmitted to third-party mail providers without consent.
  * *Technical Dependency:* Integrates with `server/userManagementRoutes.ts` and `AuthSessionService`.
  * *Operational:* Admins can copy invite links directly if email delivery is delayed.
  * *Cost Drivers:* Zero transactional email costs during test and development.
* **Alternatives:** SMS-based invites (rejected: high cost, SMS hijacking risk).
* **AI Recommendation:** **Option B (Cryptographic In-App Token Generation with Approved Delivery Gate).**
* **Consequences of Approval:** Secure, spam-free invitation flow fully compliant with Master Principle 4.7.
* **Consequences of Rejection:** Potential spam blacklisting or unauthenticated account creation.

---

### DEC-08: Industry Taxonomy and Jurisdictional Lists

* **Question:** What standard classification systems shall be used for industry sectors, countries, and regional jurisdictions?
* **Options Considered:**
  * *Option A:* Free-form text fields for industry and location.
  * *Option B (Recommended):* Standardized taxonomy: ISO 3166-1 alpha-2 for countries; 8 canonical industry sectors (`FINTECH_BANKING`, `HEALTHCARE_MEDTECH`, `SAAS_CLOUD_SOFTWARE`, `AI_ML_DATA_ANALYTICS`, `ECOMMERCE_RETAIL`, `TELECOM_INFRASTRUCTURE`, `GOVERNMENT_DEFENSE`, `OTHER_PROFESSIONAL`); 4 regional regulatory clusters (EU/EEA, APAC, North America, Global).
  * *Option C:* Proprietary 50-category industry list.
* **Implications:**
  * *Business:* Accurate mapping to regulatory regimes (GDPR, DPDP, HIPAA, MAS TRM, SEC).
  * *Security:* Input validation against strict allowlist; zero SQL or command injection vectors.
  * *Privacy:* Standardized jurisdictional data enables precise cross-border data transfer rules.
  * *Technical Dependency:* Seeded in database lookup tables; reusable across GRC modules.
  * *Operational:* Simple, rapid dropdown selection for users.
  * *Cost Drivers:* Zero licensing costs for ISO standard codes.
* **Alternatives:** NAICS / SIC codes (rejected: overly granular and US-centric for global SaaS).
* **AI Recommendation:** **Option B (ISO 3166-1 Alpha-2 + 8 Canonical Sectors + 4 Regional Clusters).**
* **Consequences of Approval:** Predictable, high-precision automated regulatory suggestion mapping.
* **Consequences of Rejection:** Free-form entry leads to dirty data and broken rule-matching engines.

---

### DEC-09: Three-State Machine Model, Transition Guards, and Restart Authorization

* **Question:** How shall state transitions and restart authority be governed across onboarding, provisioning, and tenant lifecycle?
* **Options Considered:**
  * *Option A:* Loose status flags updated directly by REST endpoints without transition validation.
  * *Option B (Recommended):* Three formalized, deterministic state machines with strict transition guards and audit logging:
    1. `OnboardingSession`: `DRAFT` $\rightarrow$ `IN_PROGRESS` $\rightarrow$ `PENDING_REVIEW` $\rightarrow$ `SUBMITTED` $\rightarrow$ `EXPIRED` / `ABANDONED`.
    2. `ProvisioningJob`: `QUEUED` $\rightarrow$ `PROCESSING` $\rightarrow$ `SUCCEEDED` / `FAILED` / `CANCELLED`.
    3. `TenantLifecycle`: `PROVISIONING` $\rightarrow$ `ACTIVE` $\rightarrow$ `SUSPENDED` $\rightarrow$ `ARCHIVED`.
    Restarting an onboarding session requires explicit Company Administrator confirmation and creates a new versioned session rather than overwriting historical audit records.
  * *Option C:* Single monolithic state enum with bidirectional transitions.
* **Implications:**
  * *Business:* Bulletproof auditability for enterprise compliance officers.
  * *Security:* Impossible to bypass review gates or force unauthorized tenant activation.
  * *Privacy:* Abandoned sessions automatically expire after 30 days and enter retention purge pipeline.
  * *Technical Dependency:* Enforced via domain service layer and database check constraints.
  * *Operational:* Clear error states and actionable recovery paths for customer success teams.
  * *Cost Drivers:* Drastically reduces engineering escalations caused by corrupted session states.
* **Alternatives:** Client-side state machine (rejected: trivial to tamper with via developer tools).
* **AI Recommendation:** **Option B (Three Decoupled State Machines with Transactional Guards and Versioned Restarts).**
* **Consequences of Approval:** Total state integrity, zero race conditions, and complete non-repudiation.
* **Consequences of Rejection:** High risk of orphaned records, corrupted tenant states, and audit failure.

---

### DEC-10: Provisioning Integration Points and Idempotency Key Source

* **Question:** How shall workspace provisioning integrate with billing/subscriptions, and what mechanism shall guarantee idempotency?
* **Options Considered:**
  * *Option A:* Provision workspace immediately upon frontend button click without idempotency checks.
  * *Option B (Recommended):* Two-phase provisioning pattern: (1) Server validates tenant subscription tier and active entitlement via `BillingEntitlementsService`, (2) Client sends mutation with header `Idempotency-Key: <UUIDv4>`, (3) Server records key in `onb_provisioning_jobs`. If a job with the same key exists, server returns cached status or in-progress state. All entity creation occurs inside a single transactional database UnitOfWork.
  * *Option C:* Retry failed provisioning requests with timestamp-based deduplication.
* **Implications:**
  * *Business:* Network retries or rapid double-clicks never create duplicate programs, risks, or billing charges.
  * *Security:* Prevents replay attacks and quota exhaustion.
  * *Privacy:* Zero sensitive customer profile data exposed in idempotency records.
  * *Technical Dependency:* Standard HTTP `Idempotency-Key` header (IETF draft compliant).
  * *Operational:* Idempotent retries allow automatic recovery from transient network glitches.
  * *Cost Drivers:* Eliminates manual database cleanup operations for operations staff.
* **Alternatives:** Enforce unique constraints on tenant name (rejected: prevents legitimate multi-workspace setups).
* **AI Recommendation:** **Option B (IETF Idempotency-Key with Transactional UnitOfWork and Billing Validation).**
* **Consequences of Approval:** Industrial-grade provisioning reliability under extreme failure conditions.
* **Consequences of Rejection:** High incidence of duplicate tenants, corrupted control mappings, and support tickets.

---

### DEC-11: Module Activation Map, Feature Discovery, and Upgrade Prompts

* **Question:** How shall module activation be decoupled from entitlement permissions, and how should unactivated or unentitled modules be presented?
* **Options Considered:**
  * *Option A:* Hide all modules that were not activated during onboarding, concealing subscription value.
  * *Option B (Recommended):* Strict two-tier model:
    1. *Entitled & Activated:* Visible in primary sidebar navigation.
    2. *Entitled & Not Activated:* Grouped under "More modules" / "Explore Capabilities" in navigation, with a one-click activation wizard.
    3. *Not Entitled in Current Tier:* Visible in directory with an "Upgrade to Unlock" badge that opens plan comparison; server rejects direct API access with HTTP 403 `TIER_ENTITLEMENT_REQUIRED`.
  * *Option C:* Automatically activate every module included in the subscription, overwhelming users.
* **Implications:**
  * *Business:* Maximizes upsell discovery without cluttering daily workflows; clear expansion path.
  * *Security:* Server-side middleware (`aiAccess.ts`, `BillingEntitlementsService`) strictly enforces access regardless of client UI state.
  * *Privacy:* Unactivated modules consume zero storage and process zero telemetry.
  * *Technical Dependency:* Relies on canonical module registry and tenant entitlement profile.
  * *Operational:* Smooth progressive disclosure prevents onboarding cognitive overload.
  * *Cost Drivers:* Drives SaaS Net Revenue Retention (NRR) through visible premium features.
* **Alternatives:** Hardcode module visibility in tenant database flags (inflexible).
* **AI Recommendation:** **Option B (Two-Tier Model: Primary Navigation, Progressive Exploration, and Server-Enforced Upgrade Gates).**
* **Consequences of Approval:** Elegant UX that reduces cognitive load while driving feature adoption and upsell.
* **Consequences of Rejection:** Either overwhelming UI clutter or hidden features that customers never adopt.

---

### DEC-12: Consultant-Led Onboarding Scope and AGX-C Membership Path

* **Question:** How should consultant-led multi-tenant onboarding be handled in light of the current 1:1 user-to-tenant platform architecture?
* **Options Considered:**
  * *Option A:* Implement mock multi-tenant switching in the frontend using client-side localStorage overrides.
  * *Option B (Recommended):* Formally classify Phase ONB-7 as **`BLOCKED_BY_DEPENDENCY`** pending delivery of the platform multi-tenant membership architecture (AGX-C / NAV-C). For single-tenant consultant sessions, enforce explicit, time-bound, scoped client authorization grants with dedicated audit logging.
  * *Option C:* Issue platform-wide administrator tokens to external consultants.
* **Implications:**
  * *Business:* Protects client confidentiality. Enterprise clients strictly forbid unauthorized third-party cross-tenant access.
  * *Security:* Prevents severe tenant-isolation breaches and Cross-Tenant Impersonation (IDOR).
  * *Privacy:* Fully complies with GDPR Art. 28 processor obligations.
  * *Technical Dependency:* Blocked on core platform membership schema (`tenant_memberships` table).
  * *Operational:* Honest status reporting; zero fake or simulated security boundaries.
  * *Cost Drivers:* Eliminates catastrophic security incident liability.
* **Alternatives:** Create separate user accounts for consultants on each client tenant (workable stopgap).
* **AI Recommendation:** **Option B (Formal BLOCKED_BY_DEPENDENCY Classification; Explicit Scoped Client Grants Only).**
* **Consequences of Approval:** Uncompromising security posture; zero cross-tenant leakage.
* **Consequences of Rejection:** High vulnerability to severe multi-tenant data breaches and regulatory fines.

---

### DEC-13: Data Retention and Lawful Basis for Onboarding Data

* **Question:** What data retention policies and GDPR/DPDP lawful bases shall apply to onboarding answers, drafts, documents, and analytics?
* **Options Considered:**
  * *Option A:* Retain all onboarding drafts indefinitely with no automated deletion.
  * *Option B (Recommended):*
    * *Lawful Basis:* Performance of a contract (GDPR Art. 6(1)(b) / DPDP statutory necessity) for organizational profile and setup; legitimate interest (Art. 6(1)(f)) for tenant-scoped aggregated analytics.
    * *Draft Retention:* Uncompleted draft sessions expire after 30 days of inactivity; automated cleanup purges expired drafts and unattached upload buffers.
    * *Active Tenant Data:* Retained for the life of the customer subscription; purged within 30 days of tenant termination.
    * *Analytics:* Funnel drop-off aggregates strictly anonymized; zero answer text or PII in telemetry.
  * *Option C:* Immediate deletion of all draft data upon browser session close.
* **Implications:**
  * *Business:* Compliant with enterprise procurement privacy questionnaires.
  * *Security:* Minimizes data footprint available to potential attackers.
  * *Privacy:* Full support for Data Subject Rights (Access, Rectification, Erasure).
  * *Technical Dependency:* Background purge job running against `onb_sessions` where `status = 'EXPIRED'`.
  * *Operational:* Self-service "Reset Onboarding" option for tenant administrators.
  * *Cost Drivers:* Reduces database storage growth over time.
* **Alternatives:** Keep raw logs forever (violates GDPR storage limitation principle).
* **AI Recommendation:** **Option B (Contractual Lawful Basis, 30-Day Draft Expiry, Automated Purge, Anonymized Telemetry).**
* **Consequences of Approval:** Full compliance with global privacy regulations and defensible data governance.
* **Consequences of Rejection:** GDPR Article 5(1)(e) storage limitation violations and bloated database size.

---

### DEC-14: Onboarding v2 Rollout, Feature Flags, and Legacy Data Backfill

* **Question:** How shall the new Onboarding v2 engine be rolled out, and how should in-flight v1 sessions be handled?
* **Options Considered:**
  * *Option A:* Immediate destructive cutover; drop legacy onboarding tables and abort all in-flight sessions.
  * *Option B (Recommended):* Dual-run strategy controlled by tenant feature flag `skanda_onboarding_v2`:
    1. *New Tenants:* Default to Onboarding v2 engine.
    2. *In-Flight v1 Sessions:* Continue and complete under legacy wizard; legacy endpoints maintained in read/write mode until completion.
    3. *Activated v1 Tenants:* Already provisioned; historical data preserved.
    4. *Data Backfill:* A separately gated, audited migration script backfills completed v1 records into `onb_sessions` with `status = 'ACTIVE'` and `version = 1`.
  * *Option C:* Force all in-flight users to restart their onboarding from Step 1.
* **Implications:**
  * *Business:* Zero customer frustration or lost work for prospects currently evaluating the product.
  * *Security:* Both v1 and v2 routes enforce strict tenant isolation and authentication.
  * *Privacy:* Preserves data continuity and audit trail integrity.
  * *Technical Dependency:* Coexistence of legacy `OnboardingService` and new relational `OnboardingEngine`.
  * *Operational:* Operations can toggle feature flag per tenant if issues arise.
  * *Cost Drivers:* Minimal; zero downtime deployment.
* **Alternatives:** Manual migration of in-flight sessions via SQL scripts (error-prone).
* **AI Recommendation:** **Option B (Feature-Flagged Phased Rollout with Zero In-Flight Disruption and Separately Gated Backfill).**
* **Consequences of Approval:** Seamless operational transition with zero customer disruption.
* **Consequences of Rejection:** High risk of breaking active onboarding pipelines and losing enterprise sales leads.

---

### DEC-15: Supported Locales, Translation Fallback, and Dual-Language Tiering

* **Question:** What locales shall be officially supported in Onboarding v2, and what fallback mechanism shall handle untranslated compliance terms?
* **Options Considered:**
  * *Option A:* Support English only; ignore other regions.
  * *Option B (Recommended):*
    * *Tier 1 Support:* English variants (`en-US`, `en-GB`, `en-IN`, `en-SG`) with 100% string completeness.
    * *Tier 2 Candidate Locales:* German (`de-DE`), Japanese (`ja-JP`), Hindi (`hi-IN`), Tamil (`ta-IN`) tracked with explicit denominator completeness ratios (e.g., `84/120 strings translated`).
    * *Fallback Rule:* Missing localized strings fallback to base English (`en-US`) and render a subtle dual-term badge indicating standard professional phrasing. No machine-hallucinated translations.
  * *Option C:* Use automated Google Translate API on the fly for all UI text.
* **Implications:**
  * *Business:* Professional global presentation; avoids confusing mistranslations of legal/statutory terms.
  * *Security:* Static JSON resource bundles; zero third-party translation injection vulnerabilities.
  * *Privacy:* Translation resolution occurs entirely on client/server locally.
  * *Technical Dependency:* Integrates with `src/i18n/config.ts` and `src/locales/`.
  * *Operational:* Localization team updates JSON files via standard PRs.
  * *Cost Drivers:* High ROI by targeting primary English-speaking enterprise markets first.
* **Alternatives:** Third-party localization cloud platforms (Lokalise, Crowdin) — deferred to platform ops.
* **AI Recommendation:** **Option B (Tier 1 English Complete, Explicit Translation Denominators, Governed Dual-Term Fallback).**
* **Consequences of Approval:** Honest, professional localization without broken layouts or misleading translations.
* **Consequences of Rejection:** High risk of gibberish statutory translations causing legal misunderstandings.

---

### DEC-16: Test Tooling, Automated CI Suites, and Synthetic Environments

* **Question:** What testing frameworks and test fixtures shall be mandated for Onboarding v2 verification?
* **Options Considered:**
  * *Option A:* Manual testing only; no automated CI gates.
  * *Option B (Recommended):*
    * *Unit & Integration:* Vitest and TSX running against file-backed SQLite and in-memory test databases.
    * *Accessibility:* Automated WCAG 2.2 AA testing via `axe-core`.
    * *Persona Walkthroughs:* Scripted, deterministic journey runners for all 5 enterprise personas.
    * *Synthetic Fixtures ("Synthland"):* Fictional standard `SYNTH-SEC-2026` and mock companies; zero production or customer data in test suites.
    * *Network Isolation:* Strict assertion of zero outbound network calls during Mode P execution.
  * *Option C:* Test against live cloud databases and staging third-party APIs.
* **Implications:**
  * *Business:* Rapid developer iteration; regressions caught before code reaches main branch.
  * *Security:* Zero exposure of production database or customer records in CI logs.
  * *Privacy:* Fully air-gapped test execution.
  * *Technical Dependency:* Standard npm packages (`vitest`, `@testing-library/react`, `axe-core`).
  * *Operational:* CI builds complete in under 3 minutes.
  * *Cost Drivers:* Zero cloud infrastructure test costs.
* **Alternatives:** Selenium / Cypress (heavier and slower than Vitest + Playwright).
* **AI Recommendation:** **Option B (Vitest + Axe-Core + Synthetic Fixtures + Strict Network Isolation).**
* **Consequences of Approval:** Fast, hermetic, automated verification with 100% reproducible baselines.
* **Consequences of Rejection:** Slow, flaky CI pipelines and risk of customer data leaks into test environments.

---

### DEC-17: Estimation, Copy Governance, and Claims Policy Compliance

* **Question:** How shall completion time estimates, security badges, and compliance marketing copy be governed in the onboarding UI?
* **Options Considered:**
  * *Option A:* Marketing team writes unrestricted promotional claims ("Get compliant in 5 minutes", "Never fail an audit").
  * *Option B (Recommended):* Strict compliance with AGX-1 Claims Policy:
    * *Prohibited Phrases:* "Guarantee compliance", "Never fail an audit", "100% automated certification", "Instant compliance".
    * *Permitted Governed Phrasing:* "Prepare for certification", "Streamlined evidence collection", "Estimated setup time: ~15 minutes based on standard profile completion".
    * *Automated Gate:* CI claims scanner (`scripts/scanProductClaims.cjs`) validates all UI copy; copy owned jointly by GRC Lead and Legal Counsel.
  * *Option C:* Remove all estimates and guidance copy from the onboarding UI.
* **Implications:**
  * *Business:* Protects company valuation and executive officers from false advertising scrutiny by regulatory authorities (FTC, ASA).
  * *Security:* Reinforces culture of absolute integrity and defensibility.
  * *Privacy:* No misleading claims regarding data handling or privacy guarantees.
  * *Technical Dependency:* Integrated into pre-commit and CI build gates.
  * *Operational:* Clear copywriting guidelines for product managers and UX designers.
  * *Cost Drivers:* Prevents costly regulatory fines and litigation.
* **Alternatives:** Legal review of every single commit manually (creates bottleneck).
* **AI Recommendation:** **Option B (Automated Claims Scanner Enforcement with Approved Copy Guidelines).**
* **Consequences of Approval:** Impeccable corporate reputation, audit defensibility, and zero deceptive claims.
* **Consequences of Rejection:** Severe brand damage, regulatory investigation, and loss of enterprise credibility.

---

### DEC-18: Inherited Decisions from AGX, LIRA, and AI Guardian

* **Question:** How shall Onboarding v2 incorporate and respect architectural decisions inherited from parent and sibling programs?
* **Options Considered:**
  * *Option A:* Re-evaluate and potentially override inherited platform decisions locally.
  * *Option B (Recommended):* Strictly honor all ratified decisions:
    1. *AGX-1:* Dual-terminology display architecture and claims governance scanner.
    2. *AGX-4:* RFC 5869 HKDF-SHA-256 per-tenant key derivation; zero hardcoded secret literals.
    3. *LIRA-1 / DPDP:* India Digital Personal Data Protection Act compliance suggestions must conform to LIRA statutory envelope.
    4. *AI Guardian:* Employee privacy charters and sensitive data boundaries respected in all workforce questions.
  * *Option C:* Fork inherited libraries into private onboarding copies.
* **Implications:**
  * *Business:* Cohesive, unified enterprise platform architecture.
  * *Security:* Consistent cryptographic standards and tenant isolation across all modules.
  * *Privacy:* Universal adherence to high-watermark data protection standards.
  * *Technical Dependency:* Direct reuse of platform core services without duplication.
  * *Operational:* Simplifies platform-wide maintenance and upgrades.
  * *Cost Drivers:* Drastically reduces platform technical debt and divergence.
* **Alternatives:** Maintain custom cryptographic and terminology routines for onboarding (rejected: dangerous and redundant).
* **AI Recommendation:** **Option B (Strict Adherence to Ratified Platform Decisions Across AGX, LIRA, and AI Guardian).**
* **Consequences of Approval:** Total architectural alignment across the SKANDA Enterprise GRC ecosystem.
* **Consequences of Rejection:** Architectural fragmentation, inconsistent security guarantees, and conflicting legal models.
