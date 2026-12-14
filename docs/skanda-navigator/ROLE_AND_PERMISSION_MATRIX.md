# SKANDA NAVIGATOR: ROLE & PERMISSION MATRIX
## Role-Based & Attribute-Based Access Control (RBAC/ABAC) & Segregation of Duties — Phase NAV-0

---

### 1. Functional Roles for Navigator

Navigator maps user interactions to six standardized platform functional roles registered in `PolicyRegistry.ts`:

1. **`TENANT_ADMIN` (Tenant Administrator):**
   - Full control over tenant organization profile, active frameworks, and tenant-wide experience defaults.
   - Can view and manage tenant users. Cannot self-approve own control reviews or audit evidence.
2. **`COMPLIANCE_LEAD` (GRC Manager / Lead Consultant):**
   - Manages roadmap execution, assigns tasks, formulates scoping justifications.
   - Can dismiss or postpone operational recommendations with mandatory justification.
3. **`TASK_ASSIGNEE` (Control Owner / Operational Staff):**
   - Completes guided task forms, uploads evidence, saves drafts.
   - Cannot review or approve own task submissions.
4. **`INTERNAL_REVIEWER` (Peer Reviewer / Security Specialist):**
   - Reviews task submissions, evaluates evidence validity, approves or requests rework.
   - Must be distinct from the task submitter (Four-Eyes rule).
5. **`AUDITOR_READ_ONLY` (External or Internal Auditor):**
   - Read-only inspection of completed roadmaps, evidence links, and audit logs.
   - Barred from mutating tasks, preferences, or recommendations.
6. **`PLATFORM_CONTENT_ADMIN` (Global Master Content Curator):**
   - Authors and reviews global tour definitions and contextual guidance content.
   - Operates across platform master scope (`tenant_id IS NULL`). Cannot modify tenant records.

---

### 2. Action-to-Role Permission Matrix

| Granular Permission Token | Description | `TENANT_ADMIN` | `COMPLIANCE_LEAD` | `TASK_ASSIGNEE` | `INTERNAL_REVIEWER` | `AUDITOR_READ_ONLY` | `PLATFORM_CONTENT_ADMIN` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `navigator:preferences:read` | Read user's own display preferences | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW |
| `navigator:preferences:write` | Update user's own display mode | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW |
| `navigator:tenant_default:write`| Set tenant-wide experience default | ALLOW | DENY | DENY | DENY | DENY | DENY |
| `navigator:tours:read` | List eligible tours & step data | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW |
| `navigator:tours:progress` | Record tour step progress & reset | ALLOW | ALLOW | ALLOW | ALLOW | DENY | ALLOW |
| `navigator:tours:author` | Draft new global tour definitions | DENY | DENY | DENY | DENY | DENY | ALLOW |
| `navigator:tours:publish` | Approve & publish global tour | DENY | DENY | DENY | DENY | DENY | ALLOW (Four-Eyes) |
| `navigator:guidance:read` | Read contextual guidance content | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW | ALLOW |
| `navigator:guidance:author` | Draft contextual guidance content | DENY | DENY | DENY | DENY | DENY | ALLOW |
| `navigator:guidance:publish` | Approve & publish guidance content | DENY | DENY | DENY | DENY | DENY | ALLOW (Four-Eyes) |
| `navigator:recommendations:read`| View next-best-action cards | ALLOW | ALLOW | ALLOW (Scoped) | ALLOW | ALLOW | DENY |
| `navigator:recommendations:dismiss`| Dismiss/snooze recommendation card | ALLOW | ALLOW | DENY | DENY | DENY | DENY |
| `navigator:dashboard:read` | View compliance journey summary | ALLOW | ALLOW | ALLOW (Scoped) | ALLOW | ALLOW | DENY |

---

### 3. Segregation of Duties (SoD) Rules

1. **Content Authoring vs Content Publication (Rule SoD-NAV-01):**
   - The user who creates a tour definition or guidance content (`created_by`) **cannot approve or publish it** (`approved_by`).
   - Enforced by database triggers and API middleware:
     ```typescript
     if (content.createdBy === caller.actorId) {
       throw new ForbiddenError('Four-Eyes Violation: Author cannot approve their own guidance content.');
     }
     ```
2. **Task Execution vs Task Verification (Rule SoD-NAV-02):**
   - The task assignee who submits a guided task form (`submitted_by`) **cannot verify or approve the task** (`verified_by`).
3. **Mandatory Recommendation Dismissal Justification (Rule SoD-NAV-03):**
   - Dismissing a recommendation requires explicit role authorization (`TENANT_ADMIN` or `COMPLIANCE_LEAD`) and a mandatory non-empty justification string ($\ge 10$ characters).
   - The dismissal event is immutably logged to `platform_audit_ledger`.
