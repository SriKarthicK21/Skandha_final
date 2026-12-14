# SKANDA GUIDED GRC EXPERIENCE (AGX) — Dual Terminology Specification

| Field | Value |
|---|---|
| Document ID | `AGX-1-TERM-001` |
| Title | Dual Terminology Layer Specification & Governed Seed Vocabulary |
| Phase | `[AGX-0]` Design / Target Delivery `[AGX-1]` |
| Status | Approved Design Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 5 |

---

## 1. Executive Summary & Purpose

A primary barrier to enterprise GRC adoption among non-specialists is impenetrable domain jargon ("Statement of Applicability", "Residual Risk", "Nonconformity", "Management Review"). Conversely, seasoned compliance officers, internal auditors, and certification bodies require precise, standard-aligned statutory and normative nomenclature.

The **Dual Terminology Layer** provides a mathematically consistent, bidirectional translation mapping between **Professional Terminology** (standards-defined, audit-accepted) and **Beginner Wording** (plain-language, outcome-focused, non-patronizing).

### Core Architecture Invariant: Meaning Equivalence
Beginner wording must **never dilute, distort, or misrepresent** the normative or legal meaning of the standard. Every terminology entry undergoes a formal **Meaning Equivalence Review** before publication.

---

## 2. Terminology Data Model & Schema

The terminology layer is stored in `agx_terminology_entries` and exposed to the frontend via the Terminology Service.

### 2.1 TypeScript Schema

```typescript
export interface MeaningEquivalenceReview {
  reviewerName: string;
  reviewerRole: 'LEGAL_COUNSEL' | 'LEAD_AUDITOR' | 'GRC_ARCHITECT';
  reviewedAt: string; // ISO 8601 UTC
  equivalenceVerdict: 'EQUIVALENT' | 'CONDITIONAL' | 'REJECTED';
  rationale: string;
}

export interface TerminologyEntry {
  /** Stable semantic identifier across all locales */
  key: string;
  
  /** Normative / standard-aligned technical term */
  professionalTerm: string;
  
  /** Plain-language, beginner-friendly translation */
  beginnerWording: string;
  
  /** 1-2 sentence plain-language explanation of concept and purpose */
  shortDefinition: string;
  
  /** Specific standard, clause, or control reference where the term originates */
  frameworkReference: {
    standard: 'ISO_27001' | 'ISO_42001' | 'SOC_2' | 'GDPR' | 'COMMON_GRC';
    clauseOrControl: string;
    normativeAnchorUrl?: string;
  };
  
  /** Multi-language locale identifier (ISO 639-1 / BCP 47) */
  locale: string;
  
  /** Certified audit assertion verifying no loss of standard fidelity */
  meaningEquivalenceReview: MeaningEquivalenceReview;
  
  /** Alternative synonyms and search tokens */
  searchTokens: string[];
}
```

---

## 3. Governed Seed Vocabulary: The 10 Core Term Pairs

In strict compliance with Section 5 of the Charter, AGX establishes the following ten foundational term pairs:

### 1. ISMS Scope (`isms_scope`)
* **Professional Term:** ISMS Scope (Information Security Management System Scope)
* **Beginner Wording:** What parts of our company this security plan covers
* **Short Definition:** The clear boundaries of your organization, services, physical locations, and technologies that are governed by your security management system.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 4.3; ISO/IEC 27000:2018 Clause 3.28.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Clause 4.3 explicitly requires determining the boundaries and applicability of the ISMS to establish its scope. "What parts of our company this security plan covers" directly reflects the organizational and technological boundaries without omission.
* **Search Tokens:** `["scope", "boundary", "coverage", "applicability", "boundaries", "systems included"]`

### 2. Asset Inventory (`asset_inventory`)
* **Professional Term:** Information Asset Inventory
* **Beginner Wording:** List of company information, computers, and tools we need to protect
* **Short Definition:** A structured, up-to-date catalog of all hardware, software, data assets, and third-party services that hold or process company information.
* **Framework Reference:** ISO/IEC 27001:2022 Control A.5.9 (Inventory of information and other associated assets).
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* A.5.9 requires that information and other associated assets are identified and an inventory is developed and maintained. The beginner phrasing captures information, devices, and cloud tools accurately.
* **Search Tokens:** `["inventory", "hardware", "software", "laptops", "databases", "equipment", "asset list"]`

### 3. Risk Assessment (`risk_assessment`)
* **Professional Term:** Information Security Risk Assessment
* **Beginner Wording:** Identifying what could go wrong and how serious it would be
* **Short Definition:** The formal process of identifying threats and vulnerabilities, estimating their likelihood and impact, and determining whether the resulting risk exceeds acceptable levels.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 6.1.2; ISO 31000:2018 Clause 6.4.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Risk assessment comprises risk identification, analysis, and evaluation. "What could go wrong" captures threats/vulnerabilities; "how serious it would be" captures likelihood and impact.
* **Search Tokens:** `["risk", "threat", "vulnerability", "impact", "likelihood", "dangers", "hazards"]`

### 4. Risk Treatment (`risk_treatment`)
* **Professional Term:** Risk Treatment Plan
* **Beginner Wording:** Our plan to fix, reduce, or accept those risks
* **Short Definition:** The formal decisions and action plans selected to modify risk levels (mitigate through controls, avoid, transfer/share, or accept).
* **Framework Reference:** ISO/IEC 27001:2022 Clause 6.1.3; ISO 31000:2018 Clause 6.5.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Risk treatment options under ISO 31000 encompass avoiding, taking/increasing, removing risk source, changing likelihood/consequences, sharing, or retaining risk. The phrase "fix, reduce, or accept" captures the full spectrum of operational treatment choices.
* **Search Tokens:** `["treatment", "mitigation", "action plan", "fix risks", "risk reduction", "remediation"]`

### 5. Statement of Applicability (`statement_of_applicability`)
* **Professional Term:** Statement of Applicability (SoA)
* **Beginner Wording:** The checklist of security controls that apply to us (and why)
* **Short Definition:** A central governance document listing all Annex A controls, stating whether each control is included or excluded, along with the operational rationale and implementation status.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 6.1.3 d); Annex A.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Clause 6.1.3 d) defines the SoA as a statement containing the necessary controls, justification for their inclusion, whether they are implemented, and justification for excluding Annex A controls. The beginner term accurately conveys applicability and rationale.
* **Search Tokens:** `["soa", "statement of applicability", "control checklist", "included controls", "annex a", "exemptions"]`

### 6. Control Implementation (`control_implementation`)
* **Professional Term:** Information Security Control Implementation
* **Beginner Wording:** Putting safety measures and policies into daily practice
* **Short Definition:** Deploying technical safeguards, administrative policies, and physical protections to mitigate identified risks and fulfill compliance requirements.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 6.1.3 e), Clause 8.1.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Clause 8.1 requires planning, implementing, and controlling processes to meet requirements and implement actions determined in 6.1. The beginner phrase reflects the combination of policy and operational execution.
* **Search Tokens:** `["controls", "safeguards", "security rules", "implementation", "enforcement", "measures"]`

### 7. Evidence Collection (`evidence_collection`)
* **Professional Term:** Audit Evidence Collection and Artifact Verification
* **Beginner Wording:** Gathering proof that our security rules are actually being followed
* **Short Definition:** Compiling verifiable records, logs, configuration exports, screenshots, and sign-offs that substantiate the active operating effectiveness of security controls.
* **Framework Reference:** ISO 19011:2018 Clause 3.3 (Audit evidence); ISO/IEC 27001:2022 Clause 9.1.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Audit evidence is defined as records, statements of fact, or other information relevant to audit criteria and verifiable. "Gathering proof that our security rules are actually being followed" mirrors operating effectiveness substantiation.
* **Search Tokens:** `["evidence", "proof", "screenshots", "audit artifacts", "logs", "records", "verification"]`

### 8. Internal Audit (`internal_audit`)
* **Professional Term:** Internal Information Security Audit
* **Beginner Wording:** An independent check of our own security work before outside auditors arrive
* **Short Definition:** A systematic, objective assessment conducted internally or by a qualified third party to verify that the management system conforms to planned arrangements and standard requirements.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 9.2; ISO 19011:2018 Clause 3.1.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Clause 9.2 requires conducting internal audits at planned intervals to determine whether the ISMS conforms to organization's own requirements and ISO 27001 requirements. Emphasizing internal objectivity before external audit conveys the exact business purpose.
* **Search Tokens:** `["internal audit", "self-check", "first-party audit", "audit prep", "compliance review"]`

### 9. Nonconformity (`nonconformity`)
* **Professional Term:** Nonconformity and Corrective Action
* **Beginner Wording:** A gap or failure in our security rules, and how we fix it permanently
* **Short Definition:** Non-fulfillment of a requirement (policy, standard, or regulation), accompanied by the systematic root-cause analysis and corrective actions taken to prevent its recurrence.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 10.1; ISO/IEC 27000:2018 Clause 3.47.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* ISO 27000 defines nonconformity as "non-fulfilment of a requirement" and corrective action as action to eliminate the cause of a nonconformity and to prevent recurrence. The beginner phrasing is exact and actionable.
* **Search Tokens:** `["nonconformity", "gap", "violation", "corrective action", "failure", "audit finding", "capa"]`

### 10. Management Review (`management_review`)
* **Professional Term:** Executive Management Review
* **Beginner Wording:** Leadership meeting to check if our security programme is working well
* **Short Definition:** A recurring formal review by top management to evaluate the continuing suitability, adequacy, effectiveness, and resource allocation of the security management system.
* **Framework Reference:** ISO/IEC 27001:2022 Clause 9.3; ISO/IEC 27000:2018 Clause 3.43.
* **Meaning Equivalence Review:**
  * *Verdict:* `EQUIVALENT`
  * *Rationale:* Clause 9.3 mandates that top management review the organization's ISMS at planned intervals to ensure its continuing suitability, adequacy, and effectiveness. "Leadership meeting to check if our security programme is working well" captures top management accountability.
* **Search Tokens:** `["management review", "board review", "leadership sign-off", "executive check", "annual review"]`

---

## 4. User Preference, Experience Modes & Precedence Rules

### 4.1 Relationship to Navigator Experience Modes
As established in `PROGRAMME_RECONCILIATION.md` (Resolution 1):
1. **Initial Default:** When a user initializes Skanda Navigator and selects an Experience Mode (`BEGINNER` / `PROFESSIONAL`), the terminology layer automatically configures its initial display mode:
   - `BEGINNER` mode defaults to **Beginner Wording with Professional Subtitle**.
   - `PROFESSIONAL` mode defaults to **Professional Term with Optional Tooltip Definition**.
2. **Independent Granular Override:** In accordance with `AGX-D01`, the user may override their terminology display mode at any time without changing their overarching Navigator workflow mode.

### 4.2 Presentation Variants

| Variant Name | Visual Representation | Target Context |
|---|---|---|
| **Dual Badge (Default Beginner)** | `The checklist of security controls that apply to us` *(Statement of Applicability)* | Task titles, onboarding questionnaires, onboarding roadmaps |
| **Dual Badge (Default Professional)** | `Statement of Applicability` *(List of applicable controls)* | Audit views, export documents, compliance dashboards |
| **Inline Annotation** | `Internal Audit [Checking our own work]` | Body copy, documentation text, policy headers |
| **Contextual Tooltip** | Hovering or tapping a dotted underline displays definition and counterpart term | Table cells, compact navigation menus, breadcrumbs |

### 4.3 Search Indexing & Synonyms
The platform search engine (`src/services/search/`) must tokenize and index **both** `professionalTerm` and `beginnerWording`, as well as all entries in `searchTokens`.
* A search for `"checking our work"` resolves directly to the **Internal Audit** module.
* A search for `"SoA"` or `"Statement of Applicability"` resolves to the **Applicability Checklist** workspace.

---

## 5. Accessibility & Screen Reader (a11y) Specifications

To comply with WCAG 2.1 AA requirements:
1. **Screen Reader Announcement:** Elements utilizing dual terminology must render semantic markup that does not cause confusing repetitive announcements:
   ```html
   <span class="skanda-dual-term" role="definition" aria-label="Statement of Applicability, also referred to as The checklist of security controls that apply to us">
     <span class="primary-term" aria-hidden="true">The checklist of security controls that apply to us</span>
     <span class="secondary-term text-muted" aria-hidden="true">(Statement of Applicability)</span>
   </span>
   ```
2. **Focus & Keyboard Navigation:** Dotted-underline tooltips must be keyboard-focusable (`tabindex="0"`) and dismissable via the `Escape` key (`aria-expanded`, `aria-describedby`).

---

## 6. Multi-Locale Extensibility (17 Locales)

The system supports all 17 configured platform locales (`src/i18n/config.ts`):
* `en` (English - Canonical baseline)
* `es`, `fr`, `de`, `it`, `pt`, `nl` (European)
* `ja`, `ko`, `zh` (East Asian)
* `ar`, `he` (RTL)
* `hi`, `ta`, `te`, `kn`, `ml` (Indic)

Translations for non-English locales must also record an authorized `MeaningEquivalenceReview` conducted by a native-speaking GRC specialist or legal translator prior to being promoted from `DRAFT` to `VERIFIED`.
