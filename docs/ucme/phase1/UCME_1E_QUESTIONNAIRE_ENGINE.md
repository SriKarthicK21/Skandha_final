# SKANDA UCME: GOVERNED QUESTIONNAIRE ENGINE SPECIFICATION
## Diagnostic Assessment Architecture, Question Bank Governance & Response Models

**Document Reference:** `SKD-UCME-1E-QUEST-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC QUESTIONNAIRE ARCHITECTURE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Questionnaire Engine & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Senior GRC Consultant, Content Licensing Specialist  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Non-Negotiable Content Governance Rules

In strict compliance with Section 5 (Rule 4) and Section 6.5 of the UCME-1E Directive:
1. **Governed, Versioned Content Only:** All diagnostic assessment questions are selected deterministically from an immutable, human-reviewed, version-pinned **Question Bank (`cm_question_bank`)**.
2. **Strict Prohibition on AI Generation:** The engine **never generates questions from requirement text** via AI models or heuristic scrapers. Generating questions dynamically risks misstating regulatory standards, introducing hallucinatory legal mandates, and violating commercial content copyrights (`IDENTIFIERS_ONLY` and `PARAPHRASE_ONLY` licence terms).
3. **Synthetic Question Protocol ("Synthland"):** In non-production environments and automated CI suites, the engine runs exclusively on synthetic test question fixtures. Production assessments report *"No approved assessment content available"* if no human-approved question pack is active, and **never invent fallback questions**.
4. **Self-Assessment Status:** A questionnaire response is an **initial self-assessment only**. It is never treated as verified evidence, never treated as proof of operating effectiveness, and never converted into a compliance percentage.

---

### 2. Governed Question Bank Relational Schema

Questions are structured as relational entities linked directly to the canonical requirement and activity registries:

```sql
CREATE TABLE cm_question_bank (
  id                          TEXT PRIMARY KEY, -- UUID RFC 4122
  question_code               TEXT NOT NULL UNIQUE, -- e.g. 'Q-IAM-01'
  framework_version_id        TEXT NOT NULL REFERENCES cm_framework_versions(id),
  requirement_id              TEXT NOT NULL REFERENCES cm_requirements(id),
  activity_id                 TEXT REFERENCES cm_business_activities(id),
  question_text               TEXT NOT NULL,
  guidance_explanation        TEXT NOT NULL,
  why_it_matters              TEXT NOT NULL,
  answer_type                 TEXT NOT NULL, -- Enum defined in Section 3
  validation_rules_json       TEXT, -- JSON schema for input validation
  conditional_trigger_json    TEXT, -- Profile conditions that activate this question
  expected_evidence_type      TEXT,
  licence_class               TEXT NOT NULL, -- 'PUBLIC_DOMAIN' | 'PARAPHRASE_ONLY' | 'RESTRICTED_COMMERCIAL'
  author_id                   TEXT NOT NULL,
  reviewed_by                 TEXT NOT NULL,
  approved_by                 TEXT NOT NULL, -- Four-Eyes human approver
  content_version             INTEGER NOT NULL DEFAULT 1,
  status                      TEXT NOT NULL DEFAULT 'ACTIVE', -- 'DRAFT' | 'ACTIVE' | 'DEPRECATED'
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  row_version                 INTEGER NOT NULL DEFAULT 1
);
```

---

### 3. Canonical Answer Types & Behavior Specifications

The assessment engine supports seven distinct answer types designed for rich diagnostic accuracy without simplistic Yes/No reduction:

| Answer Type | UI Widget & Interaction | Validation Rules | Downstream Action & Invariants |
| :--- | :--- | :--- | :--- |
| **1. Multiple Choice** | Single-select radio group with explicit labels | Exactly one option selected from predefined set | Directly determines gap classification based on option mapping. |
| **2. Multi-Select** | Checkbox group with minimum/maximum select rules | Array of option IDs; validates against allowed options | Evaluates partial implementation if only subset of mandatory items selected. |
| **3. Yes / No with Follow-Up** | Binary toggle; choosing "No" expands conditional follow-up form | Requires non-empty explanation if "No" is chosen | "No" creates a `NOT_IMPLEMENTED` finding and spawns remediation task. |
| **4. Maturity Scale** | 5-level qualitative slider (`AD_HOC`, `REPEATABLE`, `DEFINED`, `MANAGED`, `OPTIMIZING`) | Exactly one level selected; **strictly non-numeric** | **FORBIDDEN: Numeric scoring.** Levels represent operational maturity, never a compliance percentage. |
| **5. Evidence-Backed Response** | File upload dropzone + text rationale | Validates file type, size $\le 25\text{MB}$, and clean virus scan | Sourced into `SmartEvidenceHub`; marked `UNVERIFIED_EVIDENCE` until reviewer approves. |
| **6. Free Text** | Multi-line textarea with character limits | Length 10 to 2000 chars; sanitized against formula injection | Classified `CONFIDENTIAL`; guidance banner warns against entering passwords or PII. |
| **7. Not Applicable (with Justification)** | N/A button opening formal justification dialog | **Mandatory text justification $\ge 30$ characters** | **CRITICAL INVARIANT:** Selecting N/A **NEVER sets `NOT_APPLICABLE`**. It automatically creates a proposal in `cm_applicability_decisions` (`PENDING_REVIEW`) requiring Four-Eyes sign-off. |

---

### 4. Response Immutability & Versioning

```
[Draft Questionnaire Session]
              │  (Autosave via optimistic locking: row_version)
              ▼
[Final Assessment Submission]
              │  (Attributable Human Action with Authenticated Token)
              ▼
[Immutable Assessment Snapshot] ──► SHA-256 Hash Chained to cm_audit_log
              │
              ▼
[Gap Classifier & Roadmap Generator]
```

- **Autosave & Concurrency:** The wizard auto-saves in-progress responses per section. Concurrent editors are protected via `row_version` optimistic locking (HTTP 412 Precondition Failed on conflict).
- **Snapshot Immutability:** Upon formal submission, responses transition to `SUBMITTED` and become read-only.
- **Re-Assessment Protocol:** A subsequent assessment does not overwrite past answers; it spawns a new `AssessmentSession` linked to the prior session ID, allowing delta comparisons over time.

---

### 5. Synthetic Question Content Pack ("Synthland")

For development, testing, and automated CI suites, the engine loads synthetic diagnostic question packs representing fictional standards (`SYNTH-SEC-2026`):

```json
[
  {
    "questionCode": "SYNTH-Q-01",
    "frameworkCode": "SYNTH-SEC-2026",
    "requirementCode": "SYNTH-REQ-1.1",
    "questionText": "Does the organization enforce multi-factor authentication on all administrative consoles?",
    "guidanceExplanation": "Administrative access refers to root, superuser, or tenant administrator roles.",
    "whyItMatters": "Prevents unauthorized infrastructure modification from compromised passwords.",
    "answerType": "YES_NO_WITH_FOLLOWUP",
    "licenceClass": "PUBLIC_DOMAIN"
  },
  {
    "questionCode": "SYNTH-Q-02",
    "frameworkCode": "SYNTH-SEC-2026",
    "requirementCode": "SYNTH-REQ-2.3",
    "questionText": "How frequently are employee access entitlements recertified by department managers?",
    "guidanceExplanation": "Periodic review ensures privileges are revoked when employees change roles.",
    "whyItMatters": "Mitigates privilege creep and unauthorized lingering access.",
    "answerType": "MATURITY_SCALE",
    "licenceClass": "PUBLIC_DOMAIN"
  }
]
```
