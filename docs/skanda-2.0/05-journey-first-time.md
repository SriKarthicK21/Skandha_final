# SKANDA 2.0 – First-Time Customer Journey (Mode A: Guided Compliance)
**Document Reference:** `docs/skanda-2.0/05-journey-first-time.md`  
**Execution Gate:** Gate 2 – Deliverable 05  
**Timestamp:** 2026-11-13T10:22:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Architect the complete end-to-end customer journey for organizations implementing compliance for the first time (e.g. seed/series A startups, SMEs, businesses without dedicated security/compliance staff). Define the 18 sequential steps, UI screens, progressive disclosures, "I'm not sure" fallback paths, AI Copilot assistance, backend actions, database dependencies, and completion criteria.
- **Sources Inspected:**
  - `src/components/onboarding/EnterpriseOnboardingWizard.tsx:1-420`
  - `src/components/onboarding/Phase1Registration.tsx`, `Phase2ScopeSoA.tsx`, `Phase3DocGeneration.tsx`
  - `src/components/journey/ConsultantJourneyNavigator.tsx:1-310`
  - `server/onboardingRoutes.ts:1-180`
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
- **Key Findings:**
  1. Legacy onboarding presented a confusing mix of raw standard clauses (e.g., asking users to define their "Clause 4.3 ISMS boundaries" and "Annex A.5.1 information security policy attributes") on day one, inducing immediate cognitive overload.
  2. The absence of an "I'm not sure" option forced users to guess or abandon registration.
  3. Prerequisite dependencies were missing: users could generate policies before defining their business scope or identifying cloud assets.
- **Open Questions:**
  1. *Progress Persistence:* Can a user leave the 18-step onboarding and return later without data loss? (*Decision: Yes. Every completed step saves state incrementally to `tenant_onboarding_state` and allows resuming at any time*).

---

## 1. The 18-Step Guided Journey Overview

```mermaid
flowchart TD
    subgraph Phase1 [Phase 1: Foundation & Discovery]
        S1[1. Registration] --> S2[2. Welcome & Mode Select]
        S2 --> S3[3. Organisation Profile]
        S3 --> S4[4. Business Discovery]
        S4 --> S5[5. Technology Discovery]
        S5 --> S6[6. Compliance Objectives]
    end

    subgraph Phase2 [Phase 2: Strategy & Scoping]
        S6 --> S7[7. Framework Recommendation]
        S7 --> S8[8. Framework Selection]
        S8 --> S9[9. Initial Assessment]
        S9 --> S10[10. Gap Identification]
        S10 --> S11[11. Dynamic Roadmap]
    end

    subgraph Phase3 [Phase 3: Execution & People]
        S11 --> S12[12. Department Setup]
        S12 --> S13[13. Responsibility Assignment]
        S13 --> S14[14. Guided Implementation]
        S14 --> S15[15. Evidence Collection]
    end

    subgraph Phase4 [Phase 4: Assurance & Certification]
        S15 --> S16[16. Internal Audit Walkthrough]
        S16 --> S17[17. Executive Management Review]
        S17 --> S18[18. Certification Readiness & Continuous Mode]
    end
```

---

## 2. Detailed Step-by-Step Architecture Specifications

---

### Step 1: Account Registration & Email Verification
- **Screen Design:** Focused single-column card with clean branding, trust seals (SOC 2, ISO 27001), corporate email validation, and SSO shortcuts (Google Workspace, Microsoft Entra ID).
- **User Objective:** Create a secure tenant account with verified corporate identity.
- **Questions:** "What is your work email?" and "Choose a secure password."
- **Input Fields:** `email` (string), `password` (string, min 12 chars, zxcvbn score >= 3), `fullName` (string).
- **Validation Rules:** Business domain validation (rejects generic freemail providers `@gmail.com`, `@yahoo.com` in production mode); enforces client-side password entropy.
- **Contextual Help:** "We use your work email domain to automatically configure your company's secure workspace."
- **AI Assistance:** None at this step.
- **"I'm Not Sure" Handling:** N/A (Standard authentication step).
- **Backend Actions:** `POST /api/v1/auth/register` $\rightarrow$ Generates verification token, creates user in `users`, sends magic link or email OTP.
- **Database Dependencies:** `tenants`, `users`, `user_sessions`, `audit_ledger`.
- **Next Workflow:** Step 2 upon email verification confirmation.
- **Completion Criteria:** User email verified and active authenticated JWT session issued.

---

### Step 2: Welcome & Experience Mode Selection
- **Screen Design:** Two-column card presenting the 3 customer modes with visual illustrations, expected time commitments, and plain English descriptions.
- **User Objective:** Establish the platform experience level matching their team's maturity.
- **Questions:** "How would you describe your company's compliance experience?"
- **Input Fields:** Mode radio cards:
  - Option A: *"We are new to compliance and want step-by-step guidance."* (Mode A: Guided Compliance - **Recommended**)
  - Option B: *"We have GRC experience and want direct access to all modules."* (Mode B: Professional GRC)
  - Option C: *"We are already certified and need continuous compliance/recertification."* (Mode C: Continuous Compliance)
- **Validation Rules:** Mandatory single selection.
- **Contextual Help:** "Don't worry – you can switch modes or customize advanced views at any time in Administration."
- **AI Assistance:** Virtual Assistant audio/text briefing: "Welcome to SKANDA! If you don't have a dedicated security team, Option A is tailored for you. We will guide you step by step."
- **"I'm Not Sure" Handling:** Selecting *"I'm not sure"* defaults safely to **Mode A** with the explanation: *"We'll guide you step by step so you never have to guess."*
- **Backend Actions:** `POST /api/v1/onboarding/experience-mode` $\rightarrow$ Persists preference.
- **Database Dependencies:** `tenants.experience_mode`, `audit_ledger`.
- **Next Workflow:** Step 3: Organisation Profile.
- **Completion Criteria:** Mode persisted; UI adapts navigation shell.

---

### Step 3: Organisation Profile
- **Screen Design:** Clean structured form requesting fundamental corporate information, auto-populating domain data where available.
- **User Objective:** Define legal business entity and operating jurisdictions.
- **Questions:** "Tell us about your organization."
- **Input Fields:** `legalName` (string), `tradingName` (string), `countryOfIncorporation` (country selector), `operatingRegions` (multi-select), `companySize` (1-10, 11-50, 51-200, 201-1000, 1000+), `primaryIndustry` (SaaS, FinTech, Healthcare, E-Commerce, Other).
- **Validation Rules:** Legal name and incorporation country required.
- **Contextual Help:** "Your incorporation country determines which regional privacy laws (e.g. GDPR, India DPDP) apply to your business."
- **AI Assistance:** Auto-fetches corporate registry public facts based on domain if user opts in.
- **"I'm Not Sure" Handling:** If user is unsure about operating regions, the field provides a helper: *"Select only where you currently have paying customers or physical offices."*
- **Backend Actions:** `POST /api/v1/organizations` $\rightarrow$ Creates primary organization record.
- **Database Dependencies:** `organisations`, `tenants`.
- **Next Workflow:** Step 4: Business Discovery.
- **Completion Criteria:** Primary organization record created with verified unique identifier.

---

### Step 4: Business Discovery & Operational Activities
- **Screen Design:** Interactive multi-card selector with clear icons representing real-world business activities.
- **User Objective:** Identify what the company actually does, what data it handles, and who its customers are.
- **Questions:** "What does your business do day-to-day?"
- **Input Fields:** Multi-select chips:
  - `handles_customer_pii` (We store personal customer data: names, emails, addresses).
  - `processes_payments` (We process credit cards or financial transactions).
  - `hosts_cloud_saas` (We build and host proprietary software in the cloud).
  - `uses_ai_models` (We develop, fine-tune, or integrate AI/LLM systems).
  - `remote_workforce` (We have distributed/remote employees using their own or company laptops).
- **Validation Rules:** At least one business activity must be selected.
- **Contextual Help:** "These activities determine the specific security risks and legal obligations that apply to your audit."
- **AI Assistance:** Suggests common selections based on the industry selected in Step 3 (e.g. SaaS automatically highlights cloud hosting and customer PII).
- **"I'm Not Sure" Handling:** Tooltip explains each item with everyday examples (e.g. *"If customers log in with their email, select 'We store personal customer data'"*).
- **Backend Actions:** `POST /api/v1/discovery/business-profile`.
- **Database Dependencies:** `organization_scopes`, `discovery_responses`.
- **Next Workflow:** Step 5: Technology Discovery.
- **Completion Criteria:** Business operational profile persisted.

---

### Step 5: Technology Discovery & Cloud Footprint
- **Screen Design:** 1-Click connector discovery grid highlighting major cloud, identity, and code hosting platforms.
- **User Objective:** Connect or document technical infrastructure without manual data entry.
- **Questions:** "Where does your software and data live?"
- **Input Fields:**
  - Cloud Providers: AWS, Google Cloud, Microsoft Azure, None/On-Premise.
  - Identity & Productivity: Google Workspace, Microsoft 365, Okta, None.
  - Code & DevOps: GitHub, GitLab, Bitbucket.
  - Optional: "Connect via read-only API now" vs "Document manually for now".
- **Validation Rules:** At least one cloud or productivity environment specified.
- **Contextual Help:** "Connecting read-only integrations allows SKANDA to automatically verify your backup, encryption, and password settings so you don't have to upload manual screenshots."
- **AI Assistance:** Reassures user regarding read-only least-privilege security permissions.
- **"I'm Not Sure" Handling:** User can choose *"Document manually for now"*; SKANDA creates placeholder asset records to be detailed later.
- **Backend Actions:** `POST /api/v1/discovery/technology-profile`.
- **Database Dependencies:** `assets`, `telemetry_streams`, `discovery_responses`.
- **Next Workflow:** Step 6: Compliance Objectives.
- **Completion Criteria:** Technical infrastructure baseline recorded in CMDB.

---

### Step 6: Compliance Objectives & Enterprise Triggers
- **Screen Design:** Goal-oriented selection card mapping business drivers to compliance targets.
- **User Objective:** State why the organization is pursuing compliance.
- **Questions:** "What is your main reason for getting compliant right now?"
- **Input Fields:**
  - *"An enterprise customer deal requires it (e.g., RFP / Vendor Questionnaire)."*
  - *"We want to expand into international markets (US, EU, Singapore)."*
  - *"We are building enterprise trust and preparing for future fundraising."*
  - *"Our board or investors mandated it."*
  - Target Completion Date: `targetDate` (Date picker).
- **Validation Rules:** Objective selected; target date must be in the future.
- **Contextual Help:** "Knowing your target timeline helps us schedule milestone deadlines realistically."
- **AI Assistance:** Calculates feasibility score based on target date (e.g., warns if target is < 30 days for ISO 27001).
- **"I'm Not Sure" Handling:** Default selects *"We want to build enterprise trust"* with a realistic 90-day target timeline.
- **Backend Actions:** `POST /api/v1/onboarding/objectives`.
- **Database Dependencies:** `tenant_frameworks`, `workflow_tasks`.
- **Next Workflow:** Step 7: Framework Recommendation.
- **Completion Criteria:** Compliance targets and timeline established.

---

### Step 7: Intelligent Framework Recommendation
- **Screen Design:** Visual comparison recommendation card highlighting recommended standards with overlap percentages and rationale.
- **User Objective:** Understand which standard(s) best satisfy their business goals.
- **Questions:** "Here is our recommended compliance starting point based on your profile."
- **Output Cards:**
  - **Primary Recommendation:** e.g., **ISO/IEC 27001:2022** (Global gold standard, satisfies 85% of enterprise RFPs).
  - **Complementary Frameworks:** e.g., **SOC 2 Type II** (91% overlap with ISO 27001 controls) or **ISO/IEC 42001:2023** (if user indicated AI usage in Step 4).
- **Contextual Help:** Explains why ISO 27001 is recommended and how SKANDA's crosswalk eliminates duplicate work for SOC 2 or privacy laws.
- **AI Assistance:** Copilot explains: "Because you operate a SaaS application and use AI, implementing ISO 27001 alongside ISO 42001 will allow you to reuse 78% of your policies and evidence."
- **"I'm Not Sure" Handling:** User can click *"Explain the difference"* to see a plain-language table comparing ISO 27001 vs SOC 2 vs ISO 42001.
- **Backend Actions:** `GET /api/v1/frameworks/recommendations`.
- **Database Dependencies:** `compliance_frameworks`, `cross_framework_mappings`.
- **Next Workflow:** Step 8: Framework Selection.
- **Completion Criteria:** Recommendations generated from deterministic mapping rules.

---

### Step 8: Framework Selection & Activation
- **Screen Design:** Toggle selection cards allowing the user to confirm their active frameworks.
- **User Objective:** Formally activate their target framework(s).
- **Questions:** "Confirm the frameworks you want to implement."
- **Input Fields:** Framework toggles (ISO 27001 checked by default; optional add-ons for SOC 2, ISO 42001, DPDP).
- **Validation Rules:** At least one framework must be activated.
- **Contextual Help:** "You can always activate additional frameworks later. Controls implemented for ISO 27001 will automatically credit toward future frameworks."
- **AI Assistance:** Summarizes estimated total control count and implementation effort.
- **"I'm Not Sure" Handling:** Recommends: *"Start with ISO 27001 only. You can add more later with zero lost effort."*
- **Backend Actions:** `POST /api/v1/canonical/programs` $\rightarrow$ Activates framework programs in tenant store.
- **Database Dependencies:** `tenant_frameworks`, `tenant_controls`.
- **Next Workflow:** Step 9: Initial Assessment.
- **Completion Criteria:** Active framework records created; master control templates linked to tenant.

---

### Step 9: Initial Plain-Language Assessment
- **Screen Design:** Conversational question cards (10 quick foundational questions) phrased in plain English without ISO jargon.
- **User Objective:** Baseline the organization's existing security practices.
- **Sample Questions:**
  1. "Do all employees use two-factor authentication (MFA/2FA) on their work accounts?" (Yes / No / Some / I'm not sure)
  2. "Do you have automated daily backups of your customer databases?" (Yes / No / I'm not sure)
  3. "Are all employee laptops encrypted (e.g. BitLocker or FileVault)?" (Yes / No / I'm not sure)
  4. "Do you have a written employee handbook or code of conduct?" (Yes / No / In Progress / I'm not sure)
- **Validation Rules:** All 10 questions answered (any choice valid).
- **Contextual Help:** Explains why each question matters in simple business terms.
- **AI Assistance:** Contextual explainer: "If you use Google Workspace or Microsoft 365, MFA can be verified automatically via integration."
- **"I'm Not Sure" Handling:** Selecting *"I'm not sure"* is treated as "Needs Review" rather than a hard failure; SKANDA flags it for guided verification in the roadmap.
- **Backend Actions:** `POST /api/v1/discovery/interviews/:id/responses`.
- **Database Dependencies:** `discovery_interviews`, `discovery_responses`.
- **Next Workflow:** Step 10: Gap Identification.
- **Completion Criteria:** Initial baseline recorded; gap analysis computed deterministically.

---

### Step 10: Gap Identification & Quick-Win Highlighting
- **Screen Design:** Visual gap summary dashboard highlighting "What You Already Have" (Green), "Quick Wins" (Blue), and "Things to Build" (Amber).
- **User Objective:** See an immediate, encouraging picture of their compliance standing.
- **Questions:** "Here is your initial compliance standing."
- **Output Metrics:**
  - Already Satisfied: e.g. 28% (MFA, Cloud Hosting, Source Control).
  - Quick Wins: e.g. 24% (Policies SKANDA can generate with AI in 5 minutes).
  - Action Items: e.g. 48% (Vendor reviews, risk assessment, access reviews).
- **Contextual Help:** "Most companies are already doing 30%+ of ISO 27001 requirements without realizing it! We just need to formalize your existing good habits."
- **AI Assistance:** Copilot highlights: "Good news! Your Google Workspace and AWS setups satisfy 22 controls immediately."
- **"I'm Not Sure" Handling:** N/A (Analytical output screen).
- **Backend Actions:** `GET /api/v1/canonical/compliance/evaluations`.
- **Database Dependencies:** `control_implementations`, `framework_requirements`.
- **Next Workflow:** Step 11: Dynamic Roadmap Generation.
- **Completion Criteria:** Deterministic gap analysis displayed with zero fabricated scores.

---

### Step 11: Dynamic Compliance Roadmap Generation
- **Screen Design:** Interactive milestone timeline divided into 4 progressive phases:
  - Phase 1: Context & Scoping (Days 1–15)
  - Phase 2: Policies & Risk Assessment (Days 16–45)
  - Phase 3: Control Implementation & Evidence (Days 46–75)
  - Phase 4: Internal Audit & Certification (Days 76–90)
- **User Objective:** View an organized, manageable project plan with realistic deadlines.
- **Questions:** "Your custom 90-day compliance roadmap is ready. Review your phases."
- **Input Fields:** Optional deadline adjustments.
- **Validation Rules:** Phase sequence strictly enforced by Directed Acyclic Graph (DAG) state machine.
- **Contextual Help:** "Each phase contains small, bite-sized tasks. Complete 2–3 tasks per week to stay on track."
- **AI Assistance:** Generates milestone target dates tailored to the user's target completion date from Step 6.
- **"I'm Not Sure" Handling:** User can click *"Accept Recommended Schedule"*.
- **Backend Actions:** `POST /api/v1/canonical/programs/:id/roadmap`.
- **Database Dependencies:** `workflow_tasks`, `tenant_frameworks`.
- **Next Workflow:** Step 12: Department Setup.
- **Completion Criteria:** Structured workflow tasks generated in `workflow_tasks` table.

---

### Step 12: Department Setup & Structure
- **Screen Design:** Pre-populated department chips matching standard company sizes with 1-click toggles.
- **User Objective:** Configure the organizational units that will own compliance tasks.
- **Questions:** "Which departments exist at your company?"
- **Input Fields:** Department toggles: `Engineering`, `Operations`, `Product`, `Human Resources`, `Sales & Marketing`, `Legal / Finance`. Option to add custom department.
- **Validation Rules:** At least one department must be active.
- **Contextual Help:** "In a small team, it's completely normal for 1 or 2 people to run multiple departments."
- **AI Assistance:** Pre-selects departments based on company size and industry.
- **"I'm Not Sure" Handling:** Small teams (< 10 people) are offered: *"Just use 'All Company' for now"*, which unifies task assignments.
- **Backend Actions:** `POST /api/v1/governance-foundation/departments`.
- **Database Dependencies:** `departments`, `organisations`.
- **Next Workflow:** Step 13: Responsibility Assignment.
- **Completion Criteria:** Active department records created in `departments`.

---

### Step 13: Intelligent Responsibility Assignment
- **Screen Design:** Intuitive team invitation card mapping teammates to statutory ISO roles using the Adaptive Role Recommendation Matrix.
- **User Objective:** Distribute compliance responsibilities so the founder is not working alone.
- **Questions:** "Who on your team handles these operational areas?"
- **Input Fields:**
  - Executive Sponsor: [Email of Founder / CEO]
  - Security & Cloud Custodian: [Email of Tech Lead / CTO]
  - Operations & HR Lead: [Email of Ops Lead / Office Manager]
- **Validation Rules:** Valid corporate email addresses; user invites sent via backend.
- **Contextual Help:** "Assigning roles does not mean they have to do complex paperwork. It just means SKANDA will notify them when their specific evidence (like an employee onboarding checklist) is due."
- **AI Assistance:** Explains role assignments: "Assigning Alex (CEO) as Executive Sponsor and Marcus (CTO) as Security Custodian fulfills ISO 27001 Clause 5.3 statutory requirements."
- **"I'm Not Sure" Handling:** User can select *"Assign all roles to me for now"*. SKANDA permits this with a single-user flag and provides an advisory note for external audit preparation.
- **Backend Actions:** `POST /api/v1/admin/users/invite` with pre-assigned RBAC roles.
- **Database Dependencies:** `users`, `roles`, `role_permissions`, `audit_ledger`.
- **Next Workflow:** Step 14: Guided Implementation.
- **Completion Criteria:** Team invited with correct roles; statutory ISO responsibilities mapped.

---

### Step 14: Guided Implementation (Policies & Scope)
- **Screen Design:** The canonical **Guided Implementation Workspace**:
  - *What is this?* (Plain-language overview)
  - *Why does it matter?* (Business impact)
  - *What do I need to do?* (Actionable steps)
  - *How SKANDA helps:* (AI Policy Drafting with 1-click preview)
- **User Objective:** Establish foundational policies and formally approve organizational scope.
- **Action:** User clicks *"Draft with AI Copilot"*, reviews the customized Information Security Policy generated from their profile, makes edits, and clicks *"Approve & Publish"*.
- **Validation Rules:** Executive approval required (cannot be approved by a non-executive employee).
- **Contextual Help:** "Auditors want to see that your policies reflect what your company actually does, not generic 50-page legal templates you don't follow."
- **AI Assistance:** Gemini GRC engine drafts tailored policies incorporating company name, cloud tools, and remote work setup in seconds.
- **"I'm Not Sure" Handling:** Copilot provides an explanation of every clause before user approves.
- **Backend Actions:** `POST /api/v1/ai/generate-policy`, `POST /api/v1/policy-governance/documents/:id/publish`.
- **Database Dependencies:** `governance_policies`, `policy_versions`, `audit_ledger`.
- **Next Workflow:** Step 15: Evidence Collection.
- **Completion Criteria:** Scope statement locked; foundational policies published and active.

---

### Step 15: Guided Evidence Collection
- **Screen Design:** Visual evidence collection checklist showing required proof for active controls, separated into **Automated (API)** and **Manual (Upload)**.
- **User Objective:** Provide verifiable proof for implemented security controls.
- **Questions:** "Collect evidence for your core safeguards."
- **Actions:**
  - Automated: Click *"Sync from AWS / Google Workspace"* $\rightarrow$ Real-time check confirms MFA and encryption.
  - Manual: Drag and drop files (e.g. Employee Background Check policy, Data Backup test screenshot) onto the Smart Evidence Dropzone.
- **Validation Rules:** Client-side SHA-256 calculation; file type restriction (PDF, PNG, JPG, CSV, JSON); max file size 50MB.
- **Contextual Help:** Explains exact examples of acceptable evidence: *"Upload a screenshot showing that your AWS S3 buckets have default encryption enabled."*
- **AI Assistance:** Smart Evidence Analyzer inspects uploaded documents for required metadata, expiration dates, and relevance tags.
- **"I'm Not Sure" Handling:** User can click *"See Example Proof"*, which displays an anonymized, auditor-approved sample screenshot.
- **Backend Actions:** `POST /api/v1/canonical/evidence/upload-secure`.
- **Database Dependencies:** `evidence_records`, `evidence_files`, `evidence_hashes`, `evidence_control_mappings`.
- **Next Workflow:** Step 16: Internal Audit Walkthrough.
- **Completion Criteria:** Core controls have verified, hash-sealed evidence attached.

---

### Step 16: Internal Audit Walkthrough
- **Screen Design:** Interactive pre-audit checklist checking every mandatory requirement of the standard before the real registrar arrives.
- **User Objective:** Conduct the mandatory internal audit (ISO 27001 Clause 9.2) to verify conformity.
- **Questions:** "Review your internal audit checks."
- **Actions:** User or internal auditor walks through the 14 domain checklists, reviews attached evidence, logs any minor observations, and marks domains as Conforming or Non-Conforming.
- **Validation Rules:** Cannot be audited by the exact same person who wrote the policy if team size > 5 (Segregation of Duties). Small-team exception logged if team <= 5.
- **Contextual Help:** "Clause 9.2 requires you to test your own systems before an external certification body conducts your official audit."
- **AI Assistance:** Pre-populates the internal audit report summary based on verified evidence records.
- **"I'm Not Sure" Handling:** Tooltip guides the user on how to conduct an impartial walkthrough.
- **Backend Actions:** `POST /api/v1/canonical/programs/:id/audit-run`.
- **Database Dependencies:** `audit_programs`, `audit_engagements`, `audit_checklists`, `audit_findings`.
- **Next Workflow:** Step 17: Executive Management Review.
- **Completion Criteria:** Internal audit completed and formal audit report logged in WORM ledger.

---

### Step 17: Executive Management Review (Clause 9.3)
- **Screen Design:** Beautiful, pre-compiled Management Review Binder summarizing ISMS performance, internal audit findings, risk changes, and resource needs.
- **User Objective:** Fulfill the formal Clause 9.3 leadership review requirement.
- **Questions:** "Review and approve the annual Information Security Review with executive leadership."
- **Actions:** CEO / Founder reviews the 7 mandatory agenda topics, enters brief meeting minutes/decisions, and digitally signs the review.
- **Validation Rules:** Signed by Executive Sponsor (`executive_sponsor` role).
- **Contextual Help:** "ISO auditors always inspect these meeting minutes. They want to see that executive leadership actively reviews security performance at least once a year."
- **AI Assistance:** Synthesizes internal audit results and open CAPAs into a 1-page executive briefing.
- **"I'm Not Sure" Handling:** Pre-fills standard agenda items and suggested management decisions.
- **Backend Actions:** `POST /api/v1/governance-foundation/management-reviews`.
- **Database Dependencies:** `management_reviews`, `audit_ledger`.
- **Next Workflow:** Step 18: Certification Readiness & Continuous Mode.
- **Completion Criteria:** Clause 9.3 Management Review signed, sealed, and locked.

---

### Step 18: Certification Readiness Attestation & Transition to Continuous Mode
- **Screen Design:** Celebration & Readiness Attestation screen. Displays 100% green checks across all prerequisite gates, generates the **Auditor Inspection Pack (Clean Room)**, and switches the organization into **Mode C (Continuous Compliance)**.
- **User Objective:** Obtain the official readiness attestation and invite their certification registrar.
- **Output:**
  - One-Click **Auditor Clean Room Link** with time-limited, read-only external access for their chosen certification body (BSI, DNV, TÜV, Schellman, etc.).
  - Downloadable **Immutable Evidence Manifest (ZIP)** sealed with SHA-256 digital signature.
  - Congratulations banner with automatic transition to continuous monitoring mode.
- **Contextual Help:** "Congratulations! Your organization has satisfied all implementation milestones. You are ready for your Stage 1 and Stage 2 certification audits."
- **AI Assistance:** Generates a personalized email template to send to their external auditor with the Clean Room link.
- **"I'm Not Sure" Handling:** Provides guidance on how to choose an accredited certification registrar (UKAS, ANAB, JAS-ANZ accredited).
- **Backend Actions:** `POST /api/v1/canonical/audit/binder`, `POST /api/v1/onboarding/complete`.
- **Database Dependencies:** `immutable_audit_manifests`, `tenant_onboarding_state`, `tenants.experience_mode`.
- **Next Workflow:** Primary application shell mounts **Mode C: Continuous Compliance Dashboard**.
- **Completion Criteria:** Onboarding journey marked 100% complete; Clean Room token issued; continuous surveillance active.
