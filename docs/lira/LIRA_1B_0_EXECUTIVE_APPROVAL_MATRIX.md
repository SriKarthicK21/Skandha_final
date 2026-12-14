# SKANDA LIRA: EXECUTIVE DECISION APPROVAL MATRIX
## Work Package WP-02 Deliverable — Stage LIRA-1B-0

**Document Reference:** `SKD-LIRA-1B-0-DEC-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC ARCHITECTURE & GOVERNANCE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1B-0]` (Executive Authorization and Execution Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Enterprise Architect, Chief Information Security Architect, Legal Technology Architect  
**Status:** **ASSESSMENT COMPLETE — ALL DECISIONS UNDER REVIEW**  
**Canonical Machine Register:** `docs/lira/registers/LIRA_1B_0_EXECUTIVE_APPROVAL_MATRIX.csv`  

---

### 1. Executive Summary & Approval Policy

This document presents the complete architectural, legal, security, and operational decision matrix for SKANDA LIRA. In strict compliance with Section 5.1 of the LIRA-1B-0 Execution Directive:

> **Formal Approval Evidence Rule:** A decision is **APPROVED** only with explicit, verifiable evidence: a formal written record signed and dated by the named approval authority, an external executive governance record, or an explicit approval statement provided in the session Invocation block.  
> **Zero Inferred Approvals:** Approval is **never** inferred from provisional defaults, AI recommendations, completion reports, git commits, or silence.  
> **Current Status:** In the absence of an explicit approval directive in the current session invocation, **ALL FIFTEEN DECISIONS (LIRA-D01 through LIRA-D15) REMAIN IN THE `UNDER_REVIEW` STATUS**.

---

### 2. Authorization Sequencing Tiers

To allow unblocked, risk-governed progress without premature architectural commitments, the 15 decisions are partitioned into three execution tiers:

```
+-----------------------------------------------------------------------------------+
| TIER 1: CRITICAL FOR LIRA-1B EXECUTION (Immediate Authorization Priority)         |
| Focus: Governance primitives, functional RBAC, jurisdiction DAG, source trust     |
| Decisions: LIRA-D02, LIRA-D05, LIRA-D06, LIRA-D08, LIRA-D11                       |
+-----------------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------------+
| TIER 2: PREREQUISITES FOR LIRA-1C & LIRA-1D (Pre-Document & Matter Foundation)    |
| Focus: Privilege isolation, two-axis DLP, retention & legal hold, languages       |
| Decisions: LIRA-D01, LIRA-D03, LIRA-D04, LIRA-D09, LIRA-D10, LIRA-D14             |
+-----------------------------------------------------------------------------------+
                                       |
                                       v
+-----------------------------------------------------------------------------------+
| TIER 3: ADVANCED CAPABILITIES (Catalog, Copilot Migration, Extended Storage)      |
| Focus: Global obligation splitting, AI Copilot gateway migration, refusal wording |
| Decisions: LIRA-D07, LIRA-D12, LIRA-D13, LIRA-D15                                 |
+-----------------------------------------------------------------------------------+
```

---

### 3. Detailed Decision Profiles (LIRA-D01 through LIRA-D15)

#### LIRA-D01: Global Legal Catalogue Ownership & Branding
- **Description:** Determines the legal liability posture and attribution branding for global legal reference frameworks curated by Skanda.
- **Proposed Option:** **Option C — Administrative Draft / Labelled Unreviewed**. Platform catalogues are curated administratively without formal legal certification. All global entries carry prominent banner: *"NOT LEGALLY REVIEWED — ADMINISTRATIVE DRAFT"*.
- **Business Justification:** Eliminates corporate liability for unauthorized practice of law while providing structured taxonomies.
- **Security Impact:** Low; prevents unauthorized claims of legal authority.
- **Legal & Compliance Impact:** Critical liability defense; enforces disclaimers under regulatory advisory regimes.
- **Architectural Impact:** Requires mandatory `legalReviewStatus` field on all catalog models.
- **Operational Impact:** Customers see visible disclaimer badges on all global frameworks until tenant legal counsel attests them.
- **Alternative Options:** Option A (Retain external law firm as legal guarantor — \$250k+ annual retainer); Option B (Platform legal team attestation — requires licensed in-house counsel per jurisdiction).
- **Recommended Option (AI Recommendation):** **Option C**.
- **Approval Authority:** Chief Legal Officer / Executive Sponsor (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Signed executive charter or board resolution on legal product liability.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1C (Document Catalog publication) / WP-09.
- **Safe Provisional Default:** Option C.
- **Consequence of Deferral:** Global catalog items remain locked in draft mode; cannot be marked as verified legal references.

---

#### LIRA-D02: Legal Roles and Qualification Verification Model
- **Description:** Establishes the role-based access control (RBAC) model and qualification gating for legal interpretations and approvals.
- **Proposed Option:** **Option A — 5 Functional Roles with Verified Qualifications**. Introduces `LEGAL_COUNSEL`, `COMPLIANCE_OFFICER`, `PRIVACY_OFFICER`, `INFOSEC_OWNER`, and `AUTHORIZED_MANAGEMENT_APPROVER`. Only users with active bar/qualification records can approve legal interpretations.
- **Business Justification:** Ensures only qualified personnel create legally binding compliance determinations.
- **Security Impact:** Enforces principle of least privilege and strict Segregation of Duties (SoD).
- **Legal & Compliance Impact:** Satisfies ISO 27001 A.5.3 (Segregation of duties) and SOC 2 CC6.3.
- **Architectural Impact:** Requires `lira_user_qualifications` table and integration with `RequestContext.actor`.
- **Operational Impact:** Tenant administrators must assign specific qualifications to users before granting legal sign-off rights.
- **Alternative Options:** Option B (Simple permission flag `can_approve_legal` on standard users); Option C (External SSO claim mapping only without local qualification records).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Chief Information Security Officer & Head of Legal (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Approved RBAC policy document and qualification verification procedure.
- **Dependencies:** PG-2 (Trusted Actor Identity).
- **Blocks:** Sub-Stage LIRA-1B (Core schema & RBAC migrations) / WP-02.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Legal approvals cannot be attributed to qualified personnel; LIRA-1B RBAC schema cannot be migrated.

---

#### LIRA-D03: Privilege Model and Break-Glass Architecture
- **Description:** Defines access controls and existence concealment for legally privileged matters and work product.
- **Proposed Option:** **Option A — Zero Break-Glass with Strict Metadata-Only Storage**. Zero content access for platform super-administrators and tenant admins. Privileged document binary storage is completely blocked until PG-4 (KMS) clears; LIRA stores metadata and external pointer only.
- **Business Justification:** Absolute protection of attorney-client privilege against subpoena or insider breach.
- **Security Impact:** Mitigates risk of platform-level insider data leakage and compromised credential abuse.
- **Legal & Compliance Impact:** Prevents accidental waiver of attorney-client privilege under common law and civil law doctrines.
- **Architectural Impact:** Requires separate `lira_matter_acl` table; queries exclude privileged rows at SQL level for non-members.
- **Operational Impact:** Super-admins cannot inspect privileged matter content, even for support diagnostics.
- **Alternative Options:** Option B (Encrypted storage with dual-custody break-glass approval); Option C (Standard RBAC with audit logging).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** General Counsel & Data Protection Officer (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Formal Legal Privilege & Information Barrier Policy approval.
- **Dependencies:** PG-4 (Managed Encryption Keys).
- **Blocks:** Sub-Stage LIRA-1D (Matter management) / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Privileged matters cannot be created in the system.

---

#### LIRA-D04: Matter Classification Mapping (Two-Axis Model)
- **Description:** Maps legal matter confidentiality and privilege into data loss prevention (DLP) security tiers.
- **Proposed Option:** **Option A — Two-Axis Matrix (`Confidentiality` vs `Privilege`)**. Axis 1: `PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`. Axis 2: `NON_PRIVILEGED`, `ATTORNEY_CLIENT_PRIVILEGED`, `WORK_PRODUCT`, `REGULATORY_INVESTIGATION`. All privileged records automatically map to `RESTRICTED` security handling.
- **Business Justification:** Harmonizes legal concepts with enterprise DLP and data classification standards.
- **Security Impact:** Restricts privileged data from being processed by external pipelines or unverified background workers.
- **Legal & Compliance Impact:** Direct alignment with NIST 800-53 SC-16 and ISO 27001 A.8.11.
- **Architectural Impact:** Normalizes classification columns across all LIRA document and matter tables.
- **Operational Impact:** Users must explicitly designate privilege and confidentiality upon matter creation.
- **Alternative Options:** Option B (Single classification dropdown combining terms); Option C (Ad-hoc matter tagging).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** General Counsel & CISO (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Information Security Data Classification Standard endorsement.
- **Dependencies:** LIRA-D03.
- **Blocks:** Sub-Stage LIRA-1D / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Matters cannot be classified; default fallback treats all unclassified matters as `RESTRICTED`.

---

#### LIRA-D05: Jurisdiction Scope & Hierarchy DAG
- **Description:** Defines the initial jurisdiction hierarchy and legal inheritance model.
- **Proposed Option:** **Option A — ISO 3166-1/2 DAG with Initial 10 Countries & EU**. Directed Acyclic Graph (DAG) representing Supranational (EU, UN), Federal/National (SG, IN, US, GB, DE, etc.), and Sub-national/State levels.
- **Business Justification:** Enables multi-jurisdictional compliance aggregation without duplicating requirements.
- **Security Impact:** None.
- **Legal & Compliance Impact:** Accurate representation of statutory preemption (e.g., federal law superseding state law).
- **Architectural Impact:** Migration creates `lira_jurisdictions` with self-referencing closure table for hierarchical inheritance queries.
- **Operational Impact:** Enables tenants to filter obligations by operating countries and regulatory boundaries.
- **Alternative Options:** Option B (Flat list of countries without state/supranational hierarchy); Option C (Dynamic string tags).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Chief Compliance Officer (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Product Architecture Committee approval of initial jurisdiction scope.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1B (Jurisdiction registry migration) / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Multi-jurisdiction inheritance cannot be computed; jurisdictions must be queried as flat entities.

---

#### LIRA-D06: Source Trust Taxonomy
- **Description:** Defines classification levels for regulatory legal sources to prevent poisoning by unverified commentary.
- **Proposed Option:** **Option A — 5-Tier Strict Taxonomy (Never URL-Inferred)**. Tier 1: `OFFICIAL_GAZETTE_OR_STATUTE`; Tier 2: `REGULATORY_AGENCY_DIRECT`; Tier 3: `COURT_OR_JUDICIAL_RECORD`; Tier 4: `INDUSTRY_STANDARD_BODY`; Tier 5: `LEGAL_SCHOLARSHIP_OR_ANALYSIS`. Source tier is immutable upon registration and never inferred from domain names.
- **Business Justification:** Guarantees regulatory assurance is grounded exclusively in verified legal instruments.
- **Security Impact:** Prevents injection of fake or malicious regulatory requirements via unvetted blog posts or scraper sources.
- **Legal & Compliance Impact:** Essential for defensible compliance audits before statutory regulators.
- **Architectural Impact:** Requires `lira_legal_sources` table with mandatory `trust_tier` enum.
- **Operational Impact:** Secondary analysis or news articles cannot be registered as Tier 1 or Tier 2 authoritative sources.
- **Alternative Options:** Option B (3-Tier model: Official, Commercial, Other); Option C (Automated domain reputation scoring).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Principal Legal Architect (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Formal Source Governance Standard approval.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1B (Source registry schema) / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Legal sources cannot be registered or imported into the database.

---

#### LIRA-D07: Obligation Scope Split (Global vs Tenant)
- **Description:** Architectural division between global regulatory mandates and tenant-specific applicability determinations.
- **Proposed Option:** **Option A — Global Statutory Requirement vs Tenant Applicability Evaluation**. Global obligations represent objective statutory text (e.g. DPDP Section 4). Tenant records represent whether and why the requirement applies to the specific enterprise, governed by Four-Eyes review.
- **Business Justification:** Eliminates requirement duplication across tenants while allowing complete tenant autonomy over legal determinations.
- **Security Impact:** Enforces cross-tenant isolation; tenants never see another tenant's applicability evaluations or rationales.
- **Legal & Compliance Impact:** Conforms to enterprise GRC segregation standards.
- **Architectural Impact:** Decouples `lira_obligations` (global, read-only to tenants) from `lira_tenant_applicability` (tenant-scoped, RLS protected).
- **Operational Impact:** Global legal changes automatically trigger tenant impact evaluation workflows without touching tenant data.
- **Alternative Options:** Option B (Full copy of obligations per tenant — high data bloat, impossible global synchronization); Option C (Unified table with nullable tenant ID).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Principal GRC Product Architect (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Data Architecture Design sign-off.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1F (Obligation catalog) / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Global obligation catalog cannot be partitioned from tenant customization.

---

#### LIRA-D08: Default Approval Policies (Four-Eyes with Author Exclusion)
- **Description:** Governs the approval workflow rules for legal interpretations, control mappings, and applicability determinations.
- **Proposed Option:** **Option A — Strict Four-Eyes with Author Exclusion & Qualification Gating**. An individual who drafts or modifies a legal interpretation cannot approve it. Approver must hold the requisite legal qualification.
- **Business Justification:** Essential defense against fraud, bias, or single-point failure in compliance assertions.
- **Security Impact:** Enforces tamper-evident separation of duties; logged to immutable hash-chained audit ledger.
- **Legal & Compliance Impact:** Direct compliance with SOX 404, ISO 27001 A.5.3, and MAS TRM guidelines.
- **Architectural Impact:** Implements `ApprovalPolicyService` and enforces check at the API controller boundary.
- **Operational Impact:** Solo operators or single-user tenants must establish a qualified second reviewer or accept non-governed draft status.
- **Alternative Options:** Option B (Single approver with audit trail); Option C (Configurable per tenant without mandatory author exclusion).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Head of Internal Audit & Compliance (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Internal Audit Policy sign-off.
- **Dependencies:** PG-2 (Trusted Actor Identity).
- **Blocks:** Sub-Stage LIRA-1B (Approval policy schema) / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Legal approvals cannot be finalized; all determinations remain in `DRAFT_PENDING_APPROVAL`.

---

#### LIRA-D09: Retention & Legal Hold Architecture
- **Description:** Policies and mechanisms governing document retention periods, destruction, and litigation holds.
- **Proposed Option:** **Option A — Configurable Schedule with Immutable Legal Hold Overrides**. Default retention period per document class. An active `LEGAL_HOLD` suspends all automated purging and manual deletion.
- **Business Justification:** Prevents spoliation of evidence in litigation or regulatory enforcement actions.
- **Security Impact:** Protects historical records from insider tampering or unauthorized erasure.
- **Legal & Compliance Impact:** Required for compliance with legal preservation orders, SEC Rule 17a-4, and GDPR Article 17 exemptions.
- **Architectural Impact:** Adds `is_legal_hold_active` and `hold_id` foreign keys; deletion queries check hold status before execution.
- **Operational Impact:** Administrators cannot delete documents subject to an active legal hold.
- **Alternative Options:** Option B (Hard deletes with warning dialog); Option C (Soft deletes only without automated retention purging).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** General Counsel & Records Manager (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Enterprise Records Retention & Preservation Policy approval.
- **Dependencies:** PG-5 (Tamper-Evident Audit).
- **Blocks:** Sub-Stage LIRA-1D / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Documents cannot be placed on formal legal hold; deletion workflows cannot be enabled.

---

#### LIRA-D10: Authoritative-Language Policy & Translation Disclaimers
- **Description:** Rules governing multi-language legal texts, official translations, and translation liability.
- **Proposed Option:** **Option A — Strict Language Tagging with Translation Watermarks**. The authoritative language version (as gazetted) is designated `IS_AUTHORITATIVE=true`. All translations carry mandatory watermark: *"UNOFFICIAL CONVENIENCE TRANSLATION — AUTHORITATIVE VERSION PREVAILS"*.
- **Business Justification:** Eliminates misinterpretation liabilities arising from machine translation or imperfect translation.
- **Security Impact:** None.
- **Legal & Compliance Impact:** Standard legal practice across international treaty and statutory interpretation.
- **Architectural Impact:** Schema stores `language_code` (BCP 47) and `is_authoritative` boolean on legal text versions.
- **Operational Impact:** Non-English statutes show both original authoritative text and convenience translation.
- **Alternative Options:** Option B (Treat all translations as equal); Option C (Only support English statutes).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Head of Legal Translations / Counsel (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Translation Policy Guidelines approval.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1C / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Multilingual statutes cannot be registered.

---

#### LIRA-D11: Real Legal Content Seeding Policy
- **Description:** Governs whether actual statutory texts and enterprise data may be ingested during development and staging.
- **Proposed Option:** **Option A — Zero Real Legal Content; Synthetic Data Protocol ("Synthland") Only**. Absolutely zero real enterprise legal matters, contracts, or unreviewed statutes are inserted into development or test stores. All testing utilizes verifiable synthetic datasets.
- **Business Justification:** Eliminates risk of confidential legal data exposure during development.
- **Security Impact:** Zero data exposure risk for sensitive corporate contracts or trade secrets.
- **Legal & Compliance Impact:** Strictly enforces GDPR / DPDP purpose limitation and test data minimization.
- **Architectural Impact:** Seed scripts generate synthetic jurisdictions, statutes, and mock matters.
- **Operational Impact:** Developers and automated CI pipelines operate entirely on synthetic fixtures.
- **Alternative Options:** Option B (Sanitized real contracts — high risk of incomplete anonymization); Option C (Live customer data in staging — unacceptable risk).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Chief Risk Officer & Executive Sponsor (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Test Data Privacy & Security Directive endorsement.
- **Dependencies:** PG-1 (Database Isolation).
- **Blocks:** Sub-Stage LIRA-1B (Seed migrations) / WP-05.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** No seed data can be migrated; database tables remain completely empty.

---

#### LIRA-D12: Copilot Containment & AI Gateway Migration
- **Description:** Strategy for resolving direct external AI calls and unvetted copilot responses in legacy code (`SEC-LIRA-01`, `SEC-LIRA-02`).
- **Proposed Option:** **Option A — Dual Action: Immediate Fail-Closed Containment + Formal AI Gateway Migration**. Class 1 containment: disable/reroute direct egress routes to `AIGateway.ts` (Mode P FakeProvider). Class 2 remediation: migrate copilot features to verified retrieval-augmented gateway when authorized.
- **Business Justification:** Immediately stops unmonitored egress of tenant context while preserving architectural roadmap for governed AI.
- **Security Impact:** Eliminates high-risk data leakage to public model APIs.
- **Legal & Compliance Impact:** Prevents confidential tenant data transmission to external vendors without explicit customer consent.
- **Architectural Impact:** Retires rogue routes; channels all AI requests through `AIGateway.ts`.
- **Operational Impact:** Copilot returns simulated/governed responses; live multi-turn chat to public Gemini disabled until Mode L is authorized.
- **Alternative Options:** Option B (Leave routes active with UI warning banner — unacceptable egress risk); Option C (Permanently delete all copilot features).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Chief AI Architect & CISO (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** AI Security Architecture sign-off and Change Authorization.
- **Dependencies:** SI-D01 (Enterprise AI Gateway Foundation).
- **Blocks:** Sub-Stage LIRA-1I (Legal AI) / WP-03, WP-04.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Direct egress routes remain a critical vulnerability requiring external network-level blocking.

---

#### LIRA-D13: Legal Refusal Sentence & Counsel Advisory Disclaimer
- **Description:** Exact canonical wording for AI copilot refusals and product-wide legal disclaimers.
- **Proposed Option:** **Option A — Exact Literal Refusal Sentence & Multi-line Counsel Advisory**. Refusal sentence: *"Skanda cannot provide legal determinations or legal advice; this query requires independent review by qualified legal counsel."* Disclaimer: Multi-line mandate defined in Section 1.
- **Business Justification:** Establishes ironclad statutory disclaimer defense against claims of unauthorized legal representation.
- **Security Impact:** None.
- **Legal & Compliance Impact:** Mandatory protection under regulatory compliance guidelines in all target jurisdictions.
- **Architectural Impact:** Hardcoded as immutable constant in `server/services/lira/LegalDisclaimerConstants.ts`.
- **Operational Impact:** Rendered across all LIRA UI footers, export headers, and AI response payloads.
- **Alternative Options:** Option B (Generic terms of service link); Option C (Short one-sentence footer).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** General Counsel (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Formal General Counsel legal review and wording approval.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1I / WP-04.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** AI copilot cannot return responses without approved legal disclaimer text.

---

#### LIRA-D14: Notification & Escalation Architecture
- **Description:** Delivery mechanism for regulatory change alerts, approval requests, and compliance deadlines.
- **Proposed Option:** **Option A — Reuse UCME `OutboxBrokerService` with Digest Bundling**. Decoupled transactional outbox pattern. Notifications stored as intents in database; dispatch broker handles delivery to email/webhook when configured.
- **Business Justification:** High reliability; prevents notification loss during downstream outage; prevents alert fatigue via digest aggregation.
- **Security Impact:** Ensures notification payloads contain minimal metadata without leaking privileged matter content.
- **Legal & Compliance Impact:** Provides verifiable audit trail of regulatory change notifications sent to compliance officers.
- **Architectural Impact:** Integrates with `OutboxBrokerService` created in UCME Phase 1.
- **Operational Impact:** Alerts are reliably queued and dispatched without blocking user transactions.
- **Alternative Options:** Option B (Synchronous direct email dispatch via SMTP — fails on network blip); Option C (In-app notification feed only).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Principal Enterprise Architect (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Technical Architecture Review Board approval.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1B / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** Notifications can only be recorded in the audit log; external dispatch disabled.

---

#### LIRA-D15: Obligation Storage Architecture (Schema Strategy)
- **Description:** Database table strategy for storing regulatory obligations.
- **Proposed Option:** **Option A — Extend `cm_requirements` via Dedicated LIRA Extension Tables**. Reuses existing `cm_requirements` for common fields (`id`, `code`, `title`, `description`, `kind = 'LEGAL_OBLIGATION'`) and joins with `lira_obligations` for legal-specific attributes (`jurisdiction_id`, `statutory_reference`, `commencement_id`).
- **Business Justification:** Full interoperability with UCME Unified Control Mapping Engine without duplicating data structures.
- **Security Impact:** Unified RLS policies and audit ledger coverage.
- **Legal & Compliance Impact:** Harmonizes legal requirements directly with technical and organizational controls.
- **Architectural Impact:** Avoids creating a parallel mapping or requirement store.
- **Operational Impact:** UCME and LIRA share single pane of glass for compliance requirements.
- **Alternative Options:** Option B (Completely separate `lira_obligations` table isolated from UCME); Option C (Add 20 nullable columns to `cm_requirements`).
- **Recommended Option (AI Recommendation):** **Option A**.
- **Approval Authority:** Database Architect & UCME Lead (`UNASSIGNED: owner to nominate`).
- **Approval Status:** `UNDER_REVIEW`.
- **Evidence Required:** Database Architecture Review sign-off.
- **Dependencies:** None.
- **Blocks:** Sub-Stage LIRA-1F / WP-09.
- **Safe Provisional Default:** Option A.
- **Consequence of Deferral:** LIRA obligation engine cannot be designed or migrated.

---

### 4. Decision-to-Work-Package & Stage Dependency Matrix

| Decision ID | Tier | Blocks Work Package | Blocks Sub-Stage | Dependency on Platform Gates |
| :---: | :---: | :--- | :---: | :---: |
| **LIRA-D01** | Tier 2 | WP-09 (Roadmap) | LIRA-1C | None |
| **LIRA-D02** | **Tier 1** | **WP-02, WP-08** | **LIRA-1B** | **PG-2** |
| **LIRA-D03** | Tier 2 | WP-09 (Roadmap) | LIRA-1D | **PG-4** |
| **LIRA-D04** | Tier 2 | WP-09 (Roadmap) | LIRA-1D | LIRA-D03 |
| **LIRA-D05** | **Tier 1** | **WP-09 (Roadmap)** | **LIRA-1B** | None |
| **LIRA-D06** | **Tier 1** | **WP-09 (Roadmap)** | **LIRA-1B** | None |
| **LIRA-D07** | Tier 3 | WP-09 (Roadmap) | LIRA-1F | None |
| **LIRA-D08** | **Tier 1** | **WP-09 (Roadmap)** | **LIRA-1B** | **PG-2** |
| **LIRA-D09** | Tier 2 | WP-09 (Roadmap) | LIRA-1D | **PG-5** |
| **LIRA-D10** | Tier 2 | WP-09 (Roadmap) | LIRA-1C | None |
| **LIRA-D11** | **Tier 1** | **WP-05, WP-08** | **LIRA-1B** | **PG-1** |
| **LIRA-D12** | Tier 3 | **WP-03, WP-04** | LIRA-1I | **SI-D01** |
| **LIRA-D13** | Tier 3 | **WP-04** | LIRA-1I | None |
| **LIRA-D14** | Tier 2 | WP-09 (Roadmap) | LIRA-1B | None |
| **LIRA-D15** | Tier 3 | WP-09 (Roadmap) | LIRA-1F | None |

---

### 5. Containment Work Dependency Analysis

It is critical to distinguish between **Class 1 Emergency Safety Actions** and **Class 2 Architectural Remediations**:

1. **Class 1 Containment (Independent of Decisions):**
   - Disabling or failing-closed rogue direct-AI routes (`server/geminiAiChatRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`) is a **pure security safety action**.
   - It requires **no architectural decision** because it simply stops unauthorized data egress and restores fail-closed safety.
   - It only requires **Change Authorization (`AUTH-02`)**.
2. **Class 2 Remediation (Dependent on Decisions):**
   - Re-routing legacy AI features to the enterprise `AIGateway.ts` and enabling live provider calls depends strictly on **LIRA-D12**, **LIRA-D13**, and **SI-D01**.
   - Replacing hardcoded copilot responses (`SEC-LIRA-02`) with verified retrieval depends on **LIRA-D12**.
   - Updating DPDP regulatory dates (`SEC-LIRA-03`) depends on **external legal counsel verification** of gazette notifications.
