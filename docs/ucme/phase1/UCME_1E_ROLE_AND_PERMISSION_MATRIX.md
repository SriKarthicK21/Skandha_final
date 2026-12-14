# SKANDA UCME: ROLE AND PERMISSION MATRIX (RBAC & SOD)
## User Authorization, Segregation of Duties & Governance Authority

**Document Reference:** `SKD-UCME-1E-RBAC-001`  
**Classification:** RESTRICTED — ENTERPRISE GRC ACCESS CONTROL  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (RBAC Architecture & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Information Security Architect, Application Security Architect  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. Functional Roles & Authority Scope

UCME-1E defines five discrete functional roles governing the onboarding and implementation journey:

| Role Identifier | Role Title | Functional Authority & Scope | Qualification or Prerequisites |
| :--- | :--- | :--- | :--- |
| **`TENANT_ADMIN`** | Tenant Super-Administrator | Configures enterprise profile, manages tenant users, assigns departments, defines high-level settings. | Authenticated tenant administrative token. |
| **`COMPLIANCE_LEAD`** | Chief Compliance Officer / GRC Lead | Selects frameworks, proposes scope boundaries, triggers roadmap generation, assigns tasks, manages overall journey. | Assigned by Tenant Admin; GRC leadership role. |
| **`TASK_ASSIGNEE`** | Control Implementer / DevOps Engineer | Executes assigned implementation tasks, uploads and links evidence, updates work notes, reports blockers. | Operational team member assigned to specific tasks. |
| **`INTERNAL_REVIEWER`** | Peer Reviewer / Technical Assessor | Conducts technical review of completed tasks and attached evidence; signs off on technical sufficiency. | Independent from task execution; technical expertise. |
| **`AUTHORIZED_APPROVER`**| Management Approver / Auditor | Formal sign-off authority for scope boundaries, applicability exemptions (`NOT_APPLICABLE`), and final task completion. | Executive management or designated independent auditor. |

---

### 2. Segregation of Duties (SoD) Constraints

The following Segregation of Duties constraints are enforced as **hard invariants at the API boundary**:

```
+---------------------------------------------------------------------------------------------------+
|                                 SEGREGATION OF DUTIES (SOD) RULES                                 |
+---------------------------------------------------------------------------------------------------+
|  1. Scope Four-Eyes:         scope.approvedBy !== scope.proposedBy                                |
|  2. Task Reviewer Exclusion: task.reviewerId !== task.assigneeId                                  |
|  3. Task Approver Exclusion: task.approverId !== task.assigneeId && task.approverId !== reviewerId|
|  4. Applicability Exemption: applicability.approvedBy !== applicability.proposedBy                |
|  5. Question Governance:     question.approvedBy !== question.authorId                            |
+---------------------------------------------------------------------------------------------------+
```

---

### 3. Action-to-Role Permission Matrix

| Functional Capability | `TENANT_ADMIN` | `COMPLIANCE_LEAD` | `TASK_ASSIGNEE` | `INTERNAL_REVIEWER` | `AUTHORIZED_APPROVER` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Edit Organization Profile** | **YES** | Read-Only | Read-Only | Read-Only | Read-Only |
| **Adopt Framework Release** | **YES** | **YES** | Denied | Denied | Denied |
| **Propose Scope Boundary** | **YES** | **YES** | Denied | Denied | Denied |
| **Approve Scope Boundary** | Denied | Denied | Denied | Denied | **YES (Four-Eyes)** |
| **Complete Assessment Questions** | **YES** | **YES** | Read-Only | Read-Only | Read-Only |
| **Submit Assessment Snapshot** | Denied | **YES** | Denied | Denied | Denied |
| **Generate Implementation Roadmap**| Denied | **YES** | Read-Only | Read-Only | Read-Only |
| **Create & Assign Tasks** | Denied | **YES** | Denied | Denied | Denied |
| **Start & Execute Assigned Task** | Denied | Denied | **YES (Owner)** | Denied | Denied |
| **Attach & Link Evidence to Task** | Denied | Denied | **YES (Owner)** | Denied | Denied |
| **Review Task (SUBMITTED -> APPROVED)**| Denied | Denied | Denied | **YES (SoD)** | Denied |
| **Final Sign-Off (APPROVED -> COMPLETED)**| Denied | Denied | Denied | Denied | **YES (SoD)** |
| **Propose `NOT_APPLICABLE` Exemption** | **YES** | **YES** | Denied | Denied | Denied |
| **Approve `NOT_APPLICABLE` Exemption** | Denied | Denied | Denied | Denied | **YES (Four-Eyes)** |
| **View Governance Dashboard & Metrics** | **YES** | **YES** | **YES** | **YES** | **YES** |
