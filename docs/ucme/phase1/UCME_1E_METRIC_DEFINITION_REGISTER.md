# SKANDA UCME: METRIC DEFINITION REGISTER
## Onboarding, Orchestration & Implementation Metrics Dictionary

**Document Reference:** `SKD-UCME-1E-MET-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC METRIC GOVERNANCE  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Metrics Register & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Enterprise Analytics Architect, Senior GRC Consultant  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Non-Negotiable Metric Integrity Rules

In strict compliance with Section 1 (Product Principle 3), Section 6.6, and Section 6.10 of the UCME-1E Directive:
1. **The Four-Facts Separation Rule:** Self-reported status, verified implementation status, evidence sufficiency, and operating effectiveness are completely independent metrics. They **must never be aggregated into a single composite score**.
2. **Absolute Prohibition on "Compliance Percentages":** **NO screen, API endpoint, report, or export will ever display a "compliance score", "percentage compliant", or "audit-ready score".** Progress in completing implementation tasks is an operational tracking count only, never a certification status.
3. **Persisted Records Only:** Every metric is computed dynamically from immutable, persisted database records with direct drill-down capability. Synthetic or demo data is visibly labeled and excluded from enterprise calculations.

---

### 2. Persisted Metrics Dictionary

| Metric ID | Metric Name | Numerator | Denominator | Data Source Table | Filters Applied | Visibility Rule | Audit & Legal Caveat |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`UCME-MET-01`** | **Selected Frameworks Count** | Count of adopted framework records | N/A (Absolute Integer) | `cm_tenant_framework_adoptions` | `status = 'ADOPTED'` | Visible to all tenant users | Reflects frameworks adopted by tenant; does not imply certification or audit readiness. |
| **`UCME-MET-02`** | **Onboarding Journey Progress** | Count of completed wizard stages | Total required stages (8) | `cm_onboarding_sessions` | Active onboarding session | Visible to Onboarding Team & Admins | Operational onboarding progression only; does not assess control maturity. |
| **`UCME-MET-03`** | **Scope Approval Status** | Discrete Status (`DRAFT`, `PENDING_REVIEW`, `APPROVED`) | N/A (Categorical) | `cm_onboarding_scopes` | Latest `scope_version` | Visible to all tenant users | Boundary is unverified until approved via Four-Eyes review. |
| **`UCME-MET-04`** | **Assessment Completion Rate** | Count of answered questions in session | Total applicable questions | `cm_assessment_responses` | Active `AssessmentSession` | Visible to Onboarding Team | **Self-reported responses only.** Does not represent verified implementation. |
| **`UCME-MET-05`** | **Implementation Task Progress** | Count of tasks in `COMPLETED` state | Total active tasks ($\notin \{\text{CANCELLED}\}$) | `cm_implementation_tasks` | `lifecycle_state = 'COMPLETED'` | Visible on Dashboard & Roadmap Desk | **Operational execution progress only.** Strictly forbidden from being labeled a compliance percentage. |
| **`UCME-MET-06`** | **Pending Tasks Count** | Count of tasks in `NOT_STARTED` or `IN_PROGRESS` | Total active tasks | `cm_implementation_tasks` | `lifecycle_state IN ('NOT_STARTED', 'IN_PROGRESS')` | Visible to Assignees & Leads | Work in flight; requires operational completion. |
| **`UCME-MET-07`** | **Overdue Tasks Count** | Count of tasks where due date passed | Total active tasks | `cm_implementation_tasks` | `confirmed_due_date < NOW() AND state != 'COMPLETED'` | Visible to Assignees & Leads | **Derived condition**, not a stored state. Flags execution schedule slippage. |
| **`UCME-MET-08`** | **Open Gaps by Classification** | Count of findings per gap classification class | Total identified findings | `cm_assessment_findings` | Active finding records | Visible to Compliance Leads | Segmented into 4 orthogonal facts. Gaps require remediation. |
| **`UCME-MET-09`** | **Missing Evidence Count** | Count of mandatory evidence links in `UNVERIFIED` / missing | Total required evidence items | `cm_task_evidence_links` | Target tasks in `SUBMITTED` or `APPROVED` | Visible to Reviewers & Approvers | Identifies documentation deficiencies before final sign-off. |
| **`UCME-MET-10`** | **Pending Approvals Count** | Count of items awaiting Four-Eyes sign-off | Total in-flight approvals | `cm_onboarding_scopes`, `cm_implementation_tasks` | `state IN ('PENDING_REVIEW', 'UNDER_REVIEW')` | Visible to Reviewers & Approvers | Operational bottleneck metric; tracks items awaiting independent review. |

---

### 3. Register of Forbidden Claims & Visual Patterns

The following patterns are **permanently barred from the Skanda codebase and user interface**:

```
[FORBIDDEN] "Your organization is 84% compliant with ISO 27001."
    --> VIOLATION: Conflates task completion with accredited certification.
    --> MANDATED REPLACEMENT: "84 of 100 implementation tasks completed (84%)."

[FORBIDDEN] "Audit-Ready Score: 92%"
    --> VIOLATION: Claims predictive audit outcome without accredited auditor assessment.
    --> MANDATED REPLACEMENT: "92% of required evidence links verified by internal reviewer."

[FORBIDDEN] "Compliance Maturity: High (Calculated from Yes/No answers)"
    --> VIOLATION: Merges unverified self-assessments into a qualitative maturity judgment.
    --> MANDATED REPLACEMENT: "Diagnostic self-assessment completed. 14 gaps identified for review."
```
