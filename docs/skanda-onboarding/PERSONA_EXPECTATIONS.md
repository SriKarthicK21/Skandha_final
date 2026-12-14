# SKANDA ADAPTIVE TENANT ONBOARDING — Persona Expectations Specification
## Authoritative Behavioral, Categorical, and Semantic Requirements for Personas A through E

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Intelligent Tenant Onboarding |
| Phase | `ONB-4` (Enterprise Dynamic Questionnaire and Organizational Assessment Engine) |
| Document ID | `SKD-ONB-PERSONA-004` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Sections 4.3 & 6.5) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, UX Architect |
| Status | **PRE-TEST FROZEN BENCHMARK SPECIFICATION** |

---

## 1. Specification Purpose & Integrity Guard

This document establishes the frozen behavioral benchmark for Personas A through E. In strict compliance with Master Directive §4.3, automated persona tests in WP-14 must assert against the explicit rules, bounds, and requirements defined in this document, **never against a snapshot of the implementation's own generated output**.

---

## 2. Global Persona Governance Invariants

1. **Deterministic Rule-Based Selection:** Every question rendered or skipped for a persona must be derived deterministically from the persona's input profile and controlling answers. Zero AI hallucination, zero random variation.
2. **Claims Scanner Compliance:** All text rendered to any persona must satisfy the claims scanner rules (zero unverified claims of "certified", "audit-ready", "fully compliant", or "guaranteed").
3. **Maturity Score Separation:** DEC-02 applies to all onboarding personas: no customer-facing numeric maturity score is displayed during onboarding without explicit flag authorization.
4. **Scope & Tenant Boundaries:** Answer reuse operates strictly within the same tenant and scope. Reused answers must carry provenance `REUSED_FROM_PRIOR_ANSWER` and require confirmation.
5. **Mode Consistency:** Switching between Beginner and Professional mode changes only the wording variant and metadata depth; stored answers remain 100% identical.

---

## 3. Persona Detailed Behavioral Specifications

### 3.1 Persona A: Early-Stage Startup Founder (SaaS)
* **Profile:** 20 employees, single jurisdiction (United States), technology/SaaS industry, B2B cloud-hosted product. Selected framework: ISO/IEC 27001:2022.
* **Experience Mode:** Beginner (`plainLanguage`).
* **Expected Question Categories Present:**
  - Foundational organizational context & business activities.
  - Basic cloud hosting & SaaS infrastructure (AWS/GCP/Azure).
  - Foundational access control (MFA, password managers).
  - Basic incident response contact.
* **Forbidden Question Categories (Must NOT Appear):**
  - Enterprise multi-tier governance (Board audit committees, internal audit charter).
  - Complex physical data center security (raised floors, biometric cages).
  - Privacy/PIMS specialized questions (ISO 27701, DPO appointments).
  - AI management systems (ISO 42001, model training provenance).
  - Healthcare clinical data / HIPAA discovery.
* **Relative Question Volume:** Lowest relative count (~12 to 18 questions).
* **Tone & Vocabulary:** Plain language, zero GRC jargon, practical security guidance.

### 3.2 Persona B: Regulated Healthcare Organization
* **Profile:** 450 employees, United States and EU presence, healthcare technology provider handling Protected Health Information (PHI) and clinical records. Selected frameworks: ISO/IEC 27001:2022 and ISO/IEC 27701:2019.
* **Experience Mode:** Professional.
* **Expected Question Categories Present:**
  - Healthcare sector regulatory discovery (HIPAA compliance posture, patient data intake, BAA coverage).
  - ISO 27001 organizational security controls.
  - ISO 27701 Privacy Information Management System (PIMS) controls (PII controller/processor role, data subject consent mechanisms, cross-border transfer safeguards).
* **Forbidden Question Categories:**
  - Financial trading / algorithmic banking controls (FINRA/SEC).
  - Specialized AI training governance (ISO 42001).
* **Cross-Framework Answer Reuse:**
  - Common organizational questions (e.g., Information Security Policy, Access Control, Incident Management) share identical canonical keys (`sec.gov.policy_approved`, `sec.auth.mfa_enforced`).
  - Answered once in ISO 27001, automatically populated as candidate reuse in ISO 27701 with status `REUSED_FROM_PRIOR_ANSWER`.

### 3.3 Persona C: Artificial Intelligence Enterprise
* **Profile:** 85 employees, global presence, building foundation LLMs and AI agent workflows. Selected framework: ISO/IEC 42001:2023 (Artificial Intelligence Management System).
* **Experience Mode:** Professional.
* **Expected Question Categories Present:**
  - AI system categorization & risk classification.
  - Training data provenance, copyright screening, and licensing.
  - Model alignment, bias mitigation, and safety evaluation.
  - Human oversight, explainability, and fallback mechanisms.
  - AI compute infrastructure security.
* **Forbidden Question Categories:**
  - Healthcare clinical records management.
  - Retail POS cardholder security (PCI-DSS).
  - Traditional heavy manufacturing physical safety.
* **Tone & Vocabulary:** Rigorous AI governance, ISO 42001 terminology, technical risk prompts.

### 3.4 Persona D: Multi-National Enterprise (Multi-Unit & Multi-Country)
* **Profile:** 5,000 employees, headquarters in US with independent business units in Germany (EU) and Bangalore (India). Operates multiple business units: "Cloud Platform BU" and "Consumer Mobile BU".
* **Experience Mode:** Professional.
* **Scope Architecture & Segregation:**
  - Distinct sessions created with explicit `scope`:
    - Session 1: `scope = { orgUnit: 'Cloud Platform BU', country: 'DE' }`
    - Session 2: `scope = { orgUnit: 'Consumer Mobile BU', country: 'IN' }`
* **Country-Conditioned Regulatory Discovery:**
  - Session 1 (Germany/EU): Activates GDPR questions (Article 30 RoPA, Article 37 DPO, EU cross-border standard contractual clauses).
  - Session 2 (India): Activates DPDP Act 2023 questions (Consent Manager integration, Significant Data Fiduciary duties, grievance redressal).
* **Strict Cross-Scope Boundary Isolation:**
  - Responses recorded for `Cloud Platform BU (DE)` must **never** leak into or pre-populate `Consumer Mobile BU (IN)` sessions unless explicitly scoped at the global enterprise level.

### 3.5 Persona E: Lead GRC Professional / External Auditor
* **Profile:** Senior Compliance Director running concurrent evaluations across ISO 27001, SOC 2, and GDPR.
* **Experience Mode:** Professional (`professionalWording`).
* **Expected Features & Displays:**
  - Clause and criterion mappings visible inline for every applicable question.
  - Mappings explicitly marked with verification status (`CANDIDATE_MAPPING_UNVERIFIED` vs verified).
  - Full visibility of condition logic (why a question is applicable or skipped).
  - Collapsed read-only register of skipped questions with exact controlling response reason.
  - Access to fixed-point scoring breakdowns (completeness %, practice maturity breakdown, evidence availability count).
  - Control effectiveness and compliance status explicitly displayed as `NOT_ASSESSED`.
