# SKANDA UCME: IMPLEMENTATION ORCHESTRATION & TASK LIFECYCLE
## Deterministic Multi-Framework Roadmap Consolidation & Task State Machine

**Document Reference:** `SKD-UCME-1E-ORCH-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC WORKFLOW & ORCHESTRATION  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (Implementation Orchestration & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Senior GRC Consultant, Distributed Workflow Specialist  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Executive Summary & Determinism Mandates

In strict compliance with Section 5 (Rules 3, 7, 8) and Section 6.7 of the UCME-1E Directive:
1. **Multi-Framework Activity Consolidation:** Compliance activities supporting controls across multiple frameworks are consolidated **exclusively by Activity Identity (`activity_id`), never by name or fuzzy text**. One activity supporting controls across ISO 27001, SOC 2, and MAS TRM generates exactly one consolidated roadmap item, carrying explicit relational links to all associated requirements and common control objectives.
2. **Activity Sufficiency Prohibition:** An activity **never satisfies a requirement by itself**. Requirements are satisfied only when associated operating controls are implemented, verified by an independent reviewer, and substantiated by sufficient evidence.
3. **Deterministic Roadmap Generation:** Given identical adopted framework releases, scope definitions, and assessment answers, roadmap generation produces byte-for-byte identical output across environments.
4. **Non-Destructive Regeneration:** Regenerating a roadmap (e.g. after a scope change or framework addition) generates a new roadmap version with a detailed diff. In-flight or completed tasks are **never overwritten or discarded**.

---

### 2. Deterministic Roadmap Generation Algorithm

```
+-------------------------------------------------------------------------------------------------------+
|                                ROADMAP GENERATION PIPELINE                                            |
+-------------------------------------------------------------------------------------------------------+
|  [Step 1: In-Scope Requirements]                                                                      |
|    Filter cm_requirements for adopted frameworks WHERE requirement NOT IN excluded_scope             |
|    AND requirement NOT IN cm_applicability_decisions (status = 'NOT_APPLICABLE')                      |
|                                                                                                       |
|  [Step 2: Approved Association Resolution]                                                            |
|    Join with cm_requirement_mappings WHERE validation_status = 'VALIDATED'                            |
|    Identify target CCOs (cm_common_control_objectives)                                                |
|                                                                                                       |
|  [Step 3: Identity-Based Activity Consolidation]                                                      |
|    Map target CCOs to cm_business_activities by activity_id.                                          |
|    Group by activity_id:                                                                              |
|      - Shared Activities: activity_id associated with 2+ adopted frameworks                           |
|      - Framework-Specific Activities: activity_id associated with exactly 1 framework                 |
|      - Separate Implementation Required: requirements with residual gaps or unmapped controls         |
|                                                                                                       |
|  [Step 4: Deterministic Phase & Priority Assignment]                                                  |
|    Map activities to 13 Governance Phase Categories via governed lookup table.                        |
|    Derive suggested priority (HIGH / MEDIUM / LOW) from residual gap & risk classifications.           |
|    Derive suggested due dates (T+30d, T+60d, T+90d) from baseline frequency.                          |
|                                                                                                       |
|  [Step 5: Immutable Roadmap Version Creation]                                                         |
|    Persist to cm_implementation_roadmaps & cm_implementation_roadmap_items.                           |
|    Record hash into cm_audit_log.                                                                     |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3. Unified Task Lifecycle State Machine (9 States)

In accordance with Section 3 (Inconsistency 3) and Section 6.8, the task lifecycle establishes a complete, deterministic transition table separating stored states from derived conditions:

```mermaid
stateDiagram-v2
    [*] --> NOT_STARTED: Task Created
    NOT_STARTED --> IN_PROGRESS: Assignee Starts Work
    NOT_STARTED --> CANCELLED: Scope Reduced / De-scoped
    
    IN_PROGRESS --> SUBMITTED_FOR_REVIEW: Work & Evidence Attached
    IN_PROGRESS --> BLOCKED: Impediment Encountered (Reason Required)
    IN_PROGRESS --> CANCELLED: De-scoped
    
    BLOCKED --> IN_PROGRESS: Impediment Cleared
    
    SUBMITTED_FOR_REVIEW --> UNDER_REVIEW: Reviewer Begins Review
    SUBMITTED_FOR_REVIEW --> REJECTED: Reviewer Rejects (Feedback Required)
    
    UNDER_REVIEW --> APPROVED: Reviewer Signs Off (Four-Eyes Verified)
    UNDER_REVIEW --> REJECTED: Reviewer Rejects (Feedback Required)
    
    APPROVED --> COMPLETED: Approver Confirms Evidence Sufficiency
    APPROVED --> REJECTED: Approver Rejects
    
    REJECTED --> IN_PROGRESS: Assignee Resumes Remediation
    
    COMPLETED --> [*]: Terminal Verified State
    CANCELLED --> [*]: Terminal De-scoped State
```

#### Detailed Transition Matrix:

| Current State | Target State | Actor Role Permitted | Mandatory Preconditions | Generated Audit Event |
| :--- | :--- | :--- | :--- | :--- |
| `NOT_STARTED` | `IN_PROGRESS` | `TASK_ASSIGNEE` | Task is assigned; tenant token active | `TASK_STARTED` |
| `NOT_STARTED` | `CANCELLED` | `COMPLIANCE_LEAD` | Scope change justification recorded | `TASK_CANCELLED` |
| `IN_PROGRESS` | `SUBMITTED_FOR_REVIEW` | `TASK_ASSIGNEE` | At least 1 evidence link attached; implementation summary $\ge 20$ chars | `TASK_SUBMITTED` |
| `IN_PROGRESS` | `BLOCKED` | `TASK_ASSIGNEE` | **Mandatory text reason $\ge 20$ chars** | `TASK_BLOCKED` |
| `BLOCKED` | `IN_PROGRESS` | `TASK_ASSIGNEE` | Resolution note recorded | `TASK_UNBLOCKED` |
| `SUBMITTED_FOR_REVIEW` | `UNDER_REVIEW` | `INTERNAL_REVIEWER` | **SoD:** Reviewer $\neq$ Assignee | `TASK_REVIEW_COMMENCED` |
| `SUBMITTED_FOR_REVIEW` | `REJECTED` | `INTERNAL_REVIEWER` | **SoD:** Reviewer $\neq$ Assignee; rejection note recorded | `TASK_REJECTED` |
| `UNDER_REVIEW` | `APPROVED` | `INTERNAL_REVIEWER` | **SoD:** Reviewer $\neq$ Assignee; evidence verified | `TASK_APPROVED` |
| `UNDER_REVIEW` | `REJECTED` | `INTERNAL_REVIEWER` | Rejection comments recorded | `TASK_REJECTED` |
| `APPROVED` | `COMPLETED` | `INDEPENDENT_APPROVER` | **SoD:** Approver $\neq$ Assignee $\land$ Approver $\neq$ Reviewer; evidence conditions fully met | `TASK_COMPLETED` |
| `REJECTED` | `IN_PROGRESS` | `TASK_ASSIGNEE` | Rejection history preserved in audit log | `TASK_REWORK_STARTED` |

#### Separation of Derived Conditions from Stored States:
- **`OVERDUE` is NOT a stored state:** It is a dynamic, derived boolean condition computed at query time:
  $$\mathbf{isOverdue} = (\mathbf{currentTimestamp} > \mathbf{confirmedDueDate}) \land (\mathbf{lifecycleState} \notin \{\text{COMPLETED}, \text{CANCELLED}\})$$
- **`DEPENDENCY_BLOCKED` is NOT a stored state:** It is a derived condition indicating that one or more predecessor tasks in the dependency graph have not yet reached `COMPLETED`.
- **`BLOCKED` is a stored manual state:** Used when an assignee manually flags an external blocker (e.g. awaiting budget, procurement, vendor API key).

---

### 4. Segregation of Duties (SoD) & Role Enforcement

To satisfy SOC 2 CC6.3, ISO 27001 A.5.3, and MAS TRM Section 4, the orchestration engine enforces strict role separation at the API boundary:

```
[Assignee / Implementation Owner]
  - Performs remediation
  - Uploads evidence
  - Cannot Review or Approve
        │
        ▼  (Submits)
[Internal Reviewer (Four-Eyes)]
  - Verifies technical completeness
  - Cannot be Assignee
  - Cannot be Final Approver
        │
        ▼  (Reviews)
[Independent Compliance Approver]
  - Confirms regulatory sufficiency
  - Cannot be Assignee or Reviewer
  - Final sign-off to COMPLETED
```

---

### 5. Recurring Activities & Missed-Period Handling

Compliance activities with recurring frequencies (`DAILY`, `WEEKLY`, `MONTHLY`, `QUARTERLY`, `ANNUALLY`) are instantiated deterministically:
1. **Idempotent Instance Key:** Period tasks are generated using a deterministic composite primary key:
   $$\text{TaskInstanceKey} = \text{SHA-256}(\text{tenantId} \parallel \text{taskId} \parallel \text{periodIdentifier})$$
2. **Flood Prevention for Missed Periods:** If a tenant fails to execute a recurring task for multiple periods (e.g. 3 missed monthly reviews), the engine **does not flood the queue with backlogged tasks**. Instead:
   - Past missed periods are marked `MISSED_PERIOD_UNRESOLVED` in the historical compliance log.
   - Exactly **one** active task is maintained for the current operating period.
   - The compliance dashboard highlights the missed periods as operational lapses.
