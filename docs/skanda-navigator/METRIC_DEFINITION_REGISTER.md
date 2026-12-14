# SKANDA NAVIGATOR: METRIC DEFINITION REGISTER
## Canonical GRC Metrics, Four-Fact Rule & Barred Compliance Claims — Phase NAV-0

---

### 1. The Four-Fact Display Rule

In accordance with Section 1 (Product Principle 2) and Section 6.8 of the Navigator Directive:
- **No Composite Compliance Scores:** Navigator **strictly forbids** composite percentage scores claiming "84% Compliant" or "92% Audit Ready."
- **The Four-Fact Rule:** Whenever operational progress is presented, Navigator must display the exact four distinct factual dimensions side by side:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        THE FOUR-FACT DISPLAY RULE                      │
│                                                                        │
│   ┌─────────────────────┐               ┌─────────────────────┐        │
│   │   FACT 1: TASKS     │               │  FACT 2: CONTROLS   │        │
│   │ 24 / 48 Completed   │               │ 18 / 32 Implemented │        │
│   │ (Operational Work)  │               │ (Technical Posture) │        │
│   └─────────────────────┘               └─────────────────────┘        │
│                                                                        │
│   ┌─────────────────────┐               ┌─────────────────────┐        │
│   │   FACT 3: EVIDENCE  │               │   FACT 4: AUDIT     │        │
│   │ 12 / 18 Verified    │               │    NOT ASSESSED     │        │
│   │ (WORM Hash Valid)   │               │ (External Auditor)  │        │
│   └─────────────────────┘               └─────────────────────┘        │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 2. Metric Specification Table

| Metric ID | Metric Name | Mathematical Formula | Numerator Definition | Denominator Definition | Data Source | Permitted Visibility | Caveats & Guardrails |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **M-NAV-01** | **Task Completion** | $\frac{N_{\text{completed}}}{N_{\text{total}}} \times 100\%$ | Count of roadmap tasks in state `COMPLETED`. | Total count of non-cancelled roadmap tasks in active scope. | `cm_implementation_tasks` (UCME-1E) | All roles | Measures internal operational effort only. Never labelled "compliance percentage". |
| **M-NAV-02** | **Evidence Coverage** | $\frac{N_{\text{verified}}}{N_{\text{required}}} \times 100\%$ | Count of unified controls with at least 1 verified, non-expired evidence link. | Total count of applicable unified controls. | `cm_task_evidence_links` + `evidence` | GRC Lead, Auditor | Evidence must be within 365-day validity window and verified by an independent reviewer. |
| **M-NAV-03** | **Control Implementation** | $\frac{N_{\text{implemented}}}{N_{\text{applicable}}} \times 100\%$ | Count of controls marked `IMPLEMENTED` with verified testing history. | Total count of controls determined `APPLICABLE`. | `controls` + `cm_applicability_decisions` | All roles | Does not imply operating effectiveness; requires recorded effectiveness test. |
| **M-NAV-04** | **Control Effectiveness** | $\frac{N_{\text{effective}}}{N_{\text{tested}}} \times 100\%$ | Count of controls passing formal operating effectiveness evaluation. | Total count of controls evaluated within the last 180 days. | `capa_effectiveness_evaluations` | CISO, GRC Lead | If zero controls evaluated, metric displays **`NOT ASSESSED`** (never 0% or 100%). |
| **M-NAV-05** | **Open Compliance Gaps** | $N_{\text{open\_gaps}}$ (Count) | Count of applicable framework requirements with zero mapped effective controls. | N/A (Integer count) | `cm_effective_mappings_v` | GRC Lead, CISO | Excludes requirements determined `NOT_APPLICABLE` with approved Four-Eyes justification. |
| **M-NAV-06** | **Audit Readiness** | **`NOT ASSESSED`** | N/A | N/A | External Certification Body | All roles | **Permanently displayed as "Not Assessed"**. Only accredited third-party auditors certify readiness. |

---

### 3. Register of Permanently Barred Claims

The following claims are **strictly barred** from Navigator UI components, API payloads, reports, and AI assistant responses:

| Barred Claim or Pattern | Risk & Regulatory Violation | Permitted Compliant Wording |
| :--- | :--- | :--- |
| **"100% Compliant with ISO 27001"** | False sense of security; statutory misrepresentation; auditor sanction. | "32 of 32 mapped internal controls implemented and verified." |
| **"Audit Ready Score: 94%"** | Equates internal task completion with external certification body approval. | "Tasks completed: 94%. Audit readiness: Not Assessed." |
| **"Your organization is certified"** | Fraudulent certification claim; violates accreditation standards. | "Internal pre-audit implementation milestone completed." |
| **"Zero Security Risks"** | Statistically impossible; exposes enterprise to legal liability. | "Zero critical residual risks exceeding board threshold." |
| **"Automated AI Compliance Sign-Off"** | Violates ISO 42001 and GDPR human-in-the-loop governance mandates. | "Draft proposal generated; pending human Four-Eyes approval." |
