# SKANDA LIRA: APPLICABILITY EVALUATOR & QUESTIONNAIRE FRAMEWORK (v2)
## Stage LIRA-1A: Deterministic Evaluator, Questionnaire Schema & Four-Eyes Governance
**Document Reference:** `SKD-LIRA-1A-APPLIC-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC ARCHITECTURE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1A]` (Current-State Reassessment — Read-Only Gate)  
**Date:** 2026-11-18  
**Author:** Principal Legal Technology Architect, Enterprise Software Architect, Senior Backend Engineer  
**Status:** **Implemented and verified**

---

### 1. Applicability Architecture & Deterministic Evaluator

Legal applicability determines whether a statutory obligation binds a specific corporate entity based on its activities, processing operations, revenue thresholds, headcount, and geographic footprint.

$$\mathbf{Organisational\ Profile\ +\ Questionnaire\ Answers \overset{Deterministic\ Evaluator}{\xrightarrow{\hspace{4.5cm}}} Applicability\ Recommendation}$$
$$\mathbf{\overset{Qualified\ Legal\ Review\ +\ Four\text{-}Eyes}{\xrightarrow{\hspace{5cm}}} Formal\ Corporate\ Applicability\ Determination}$$

#### Fundamental Invariants
1. **Deterministic & Explainable (Zero AI):** The applicability evaluator is 100% deterministic boolean logic. It uses **zero probabilistic AI models**, zero embeddings, and zero heuristics. Every output produces an exact trace of the contributing answers.
2. **Fail-Safe Determination Contract:**
   $$\mathbf{Missing\ or\ conflicting\ questionnaire\ answers\ NEVER\ default\ to\ NOT\_APPLICABLE.}$$
   If an answer is missing, ambiguous, or expired, the evaluator must return `POTENTIALLY_APPLICABLE` or `REQUIRES_LEGAL_REVIEW`.
3. **Four-Eyes Segregation for `NOT_APPLICABLE`:** Marking a statutory obligation as `NOT_APPLICABLE` is an exclusionary legal decision that relieves the organization of compliance controls. It strictly requires:
   - A substantive legal justification (minimum 20 characters).
   - An independent second approver (`approved_by !== proposed_by`).
   - A verified legal qualification (`Qualification`) for the jurisdiction.
   - An expiration date (`review_due_date`, maximum 365 days).

---

### 2. Evaluator Recommendation States

The evaluator produces four precise, unambiguous recommendation states:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                        APPLICABILITY DETERMINATION STATES                              │
├────────────────────────────┬───────────────────────────────────────────────────────────┤
│ State                      │ Criteria & Operational Impact                             │
├────────────────────────────┼───────────────────────────────────────────────────────────┤
│ `APPLICABLE`               │ Entity profile satisfies all statutory criteria.          │
│                            │ • Contributes to compliance readiness denominator.       │
│                            │ • Requires mapped control implementations and evidence.  │
├────────────────────────────┼───────────────────────────────────────────────────────────┤
│ `NOT_APPLICABLE`           │ Entity profile explicitly fails threshold or qualifies    │
│                            │ for statutory exemption (with verified evidence).         │
│                            │ • Excluded from compliance readiness denominator.        │
│                            │ • Requires Four-Eyes legal approval and justification.    │
├────────────────────────────┼───────────────────────────────────────────────────────────┤
│ `POTENTIALLY_APPLICABLE`   │ Entity profile partially matches criteria, or answers are │
│                            │ incomplete or unverified.                                 │
│                            │ • Flagged in compliance dashboards as pending assessment. │
├────────────────────────────┼───────────────────────────────────────────────────────────┤
│ `REQUIRES_LEGAL_REVIEW`    │ Conflicting answers, threshold borderline conditions, or  │
│                            │ complex corporate subsidiary structuring.                 │
│                            │ • Triggers legal matter creation and counsel assignment.  │
└────────────────────────────┴───────────────────────────────────────────────────────────┘
```

---

### 3. Applicability Questionnaires & Threshold Verification

Questionnaires are structured, versioned instruments mapped directly to statutory criteria:

1. **Questionnaire Categories:**
   - `JURISDICTION_NEXUS`: Target jurisdictions, cross-border data flows, subsidiary domicile.
   - `PROCESSING_ACTIVITIES`: High-risk AI processing, systematic monitoring, children's data.
   - `STATUTORY_THRESHOLDS`: Revenue ceilings, active user counts, employee headcount.
   - `REGULATED_SECTORS`: Banking, insurance, critical information infrastructure (CII), healthcare.
2. **Statutory Threshold Integrity (Non-Negotiable #1):**
   - Thresholds (e.g., Singapore DNC \$1M fine threshold, EU GDPR €20M / 4% turnover, Indian DPDP SDF turnover criteria) must cite the **exact verified statutory section**.
   - No arbitrary thresholds may be introduced without a verified source citation.

---

### 4. Dynamic Reassessment Triggers

An applicability assessment is not static; it is subject to automated event-driven invalidation:

```mermaid
graph TD
    Trigger1["1. Organisation Profile Modification<br>(Headcount, revenue, new country, new processing)"] --> Reassess["Automated Applicability Reassessment"]
    Trigger2["2. Verified Legal Change Event<br>(Statutory amendment, threshold adjustment)"] --> Reassess
    Trigger3["3. Expiration of Annual Review Cadence<br>(review_due_date exceeded)"] --> Reassess
    
    Reassess --> Result{"Evaluator Delta?"}
    Result -- No Change --> Keep["Maintain Determination"]
    Result -- Status Changed --> Alert["Trigger Legal Review Alert & Matter Creation"]
```

When an assessment status changes from `NOT_APPLICABLE` to `APPLICABLE`, Skanda immediately alerts the Compliance Officer, recalculates the framework readiness denominator, and generates remediation tasks for unmapped controls.
