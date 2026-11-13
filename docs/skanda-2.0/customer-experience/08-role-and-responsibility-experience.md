# 08 — Role and Responsibility Experience

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. The assignment store described in §5 does not exist. |
| Core distinction | **A responsibility is a job in the programme. A role is a permission set.** Assigning a responsibility grants nothing. |
| Rule (R3/R4) | The server authorises from the RBAC role only. The responsibility model is programme metadata. |

---

## 1. The two vocabularies that exist today

| Vocabulary | Values | Where |
|---|---|---|
| **RBAC roles (7, canonical)** | `SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER` | `server/rbac/permissions.ts:152-160` |
| **Default activity owners** | e.g. `defaultOwner` strings on the 24 workflow stages (Management Representative, Information Security Officer, …) | `src/utils/isoImplementationWorkflow.ts:33-63` |
| **Persona / identity switcher** | impersonation ("switch current user to match simulated persona") | `src/context/GRCContext.tsx:293, 708, 855, 2406, 2447` — **must not be used for this** |

There is no user-facing notion of a functional responsibility. That is the gap this deliverable closes.

---

## 2. Functional responsibilities (9)

| ID | Responsibility | What the person is accountable for in the programme | Typical size of org |
|---|---|---|---|
| `org_admin` | Organisation Administrator | Owns the account, invites people, approves assignments, is the final approver where the standard does not require independence | any |
| `mgmt_rep` | Management Representative | Speaks for leadership; owns scope, objectives, management review, and escalation | any |
| `infosec_owner` | Information Security Owner | Owns the security policy, risk register and control set | any (in small orgs this is the founder) |
| `dept_head` | Department Head | Owns activities inside one department and confirms local practice | > 10 people |
| `it_admin` | IT Administrator | Owns technical controls: accounts, MFA, backups, logging, patching | any |
| `hr_rep` | HR Representative | Owns joiner/mover/leaver, awareness training, disciplinary process | > 20 people |
| `process_owner` | Process Owner | Owns one business process and the procedures that support it | any |
| `employee` | Employee | Completes assigned awareness items and acknowledges policies | any |
| `external_consultant` | External Consultant | Advises and drafts; **cannot** be the sole approver or verifier inside the customer's tenant | as needed |

Notes that matter to a first-time customer:

- **No CISO is required.** In a 12-person company one person usually holds `org_admin` + `mgmt_rep` + `infosec_owner`. SKANDA must allow that and warn only where the standard demands independence.
- A responsibility can be **held by several people** and **delegated for a date range**.
- `external_consultant` is deliberately restricted: they may draft and advise, but approval and verification must be a customer's own person (matching the independence requirement in `02` Stage 7).

---

## 3. Mapping to RBAC roles, and the conflicts

| Responsibility | Natural RBAC role | Conflict / note |
|---|---|---|
| `org_admin` | `GRC_ADMINISTRATOR` (or `SUPER_ADMINISTRATOR` for SKANDA staff) | A customer's "Company Admin" — the session observed in `01` showed `COMPANY ADMIN` — is not one of the 7 canonical roles. Naming must be reconciled, not duplicated. |
| `mgmt_rep` | `CISO` or `GRC_ADMINISTRATOR` | Leadership accountability ≠ the CISO role; a CEO with `EXECUTIVE_VIEWER` can hold `mgmt_rep` but cannot edit. **Expected and correct** — SKANDA must say "you can decide, but you need {name} to make the change". |
| `infosec_owner` | `CISO` | In small tenants nobody holds `CISO`; the responsibility then maps to `GRC_ANALYST` + explicit permission grant. **Conflict:** activities whose completion needs `controls.write` will block — the UI must name the missing permission, not fail silently. |
| `dept_head` | `GRC_ANALYST` (scoped) | RBAC has **no department scoping** today — permissions are tenant-wide (`permissions.ts:152-160`). A department head therefore sees more than they should. **Open risk R-4**, not fixed here. |
| `it_admin` | `GRC_ANALYST` | Needs evidence upload + control update; may lack `policy.write`. Fine. |
| `hr_rep` | `GRC_ANALYST` | Needs `evidence.write` for training records; must **not** see security risk detail if the customer says so — no field-level scoping today. |
| `process_owner` | `GRC_ANALYST` | Same tenant-wide issue as `dept_head`. |
| `employee` | none of the 7 | **Gap:** there is no minimal "read own tasks + acknowledge" role. Needs a new role or a narrow permission bundle → **ADR required** (C-3). |
| `external_consultant` | `EXTERNAL_AUDITOR` is wrong (read-only); `GRC_ANALYST` is too broad | **Gap:** consultants need draft rights without approval rights. Needs a scoped role → **ADR required** (C-3). |

Also conflicting: `INTERNAL_AUDITOR` and `EXTERNAL_AUDITOR` should never hold `infosec_owner` or `it_admin` on the same tenant (independence). Today nothing prevents it.

---

## 4. Suggestion logic (deterministic)

When an activity enters the roadmap, SKANDA proposes an owner. Inputs, in order:

1. **The activity's `defaultOwner`** from the workflow definition (`isoImplementationWorkflow.ts:33-63`) — mapped responsibility id.
2. **The activity's `targetModuleId`** — module→responsibility table (e.g. `assets` → `it_admin`, `vendors` → `process_owner`, `policies` → `infosec_owner`, `user_access_management` → `it_admin`).
3. **Department context** — if the activity is scoped to a department, prefer that department's `dept_head`.
4. **Who already holds the responsibility** in this tenant.
5. **Who has the permission needed to complete it** — if the responsibility holder cannot complete it, the suggestion is flagged *"needs {permission}"*.

If no candidate satisfies 4 and 5: *"We could not suggest an owner. Choose someone, or ask your administrator to give someone the right access."* — never a silent default.

Output is a **suggestion**: "Suggested owner: Priya (IT Administrator) — because this activity is about accounts and Priya looks after your systems." An authorised person approves it.

---

## 5. Assignment model (schema change → approval required)

```
responsibility_assignment
  id, tenant_id, responsibility_id, holder_user_id,
  scope_department_id (nullable), valid_from, valid_to (nullable),
  status ('proposed' | 'active' | 'declined' | 'ended'),
  proposed_by, approved_by, approved_at,
  created_at, updated_at
```

- Tenant-scoped, RLS-enforced like the rest of the data (`docs/ai-guardian/05-data-model.md` pattern).
- **One person holding several responsibilities is normal**, including `org_admin` + `mgmt_rep` + `infosec_owner`.
- A `proposed` assignment does **not** grant anything until `active`.
- Removing an assignment ends it with a date; the audit history is retained (R8).
- This table carries **no permissions**. It is programme metadata.

This is the only new persistent structure the responsibility feature needs. It is flagged for approval in `10` §3 (C-3) and must not be created before approval.

---

## 6. Assignment approval flow

```mermaid
flowchart LR
  S[SKANDA suggests owner] --> P{Responsibility already held?}
  P -->|yes, same person| A[Auto-accept suggestion]
  P -->|new person| R[Proposal to org_admin]
  R -->|approve| ACT[active + audit event]
  R -->|decline with reason| N[proposal declined]
  ACT --> C{Permission check}
  C -->|has permission| W[can start work]
  C -->|lacks permission| X["Needs {permission} — ask admin"]
  X --> G[org_admin grants RBAC permission]
  G --> W
```

Rules: only `org_admin` (or a holder of `user_access_management.write`) can turn a proposal into an active assignment or grant the missing RBAC permission. Every transition writes an audit event (`09` §6).

---

## 7. Responsibility overview screen

One page, mode A "My Organisation" and mode B "Administration", with a plain title: **"Who is doing what"**.

```
Who is doing what                                     ISO/IEC 27001 · as of 13 Nov 2026
┌──────────────────────────┬────────────────┬─────────┬──────────┬──────────────────────┐
│ Person                   │ Responsibility │ Open    │ Overdue  │ Cannot complete       │
├──────────────────────────┼────────────────┼─────────┼──────────┼──────────────────────┤
│ Priya Raman              │ Info Security  │ 6       │ 1        │ —                    │
│                          │ Owner          │         │          │                      │
│ Karthik J (you)          │ Org Admin      │ 2       │ 0        │ —                    │
│ Meera Shah               │ HR Rep         │ 3       │ 2        │ needs evidence.write │
│ (not assigned)           │ Mgmt Rep       │ —       │ —        │ Suggest someone      │
└──────────────────────────┴────────────────┴─────────┴──────────┴──────────────────────┘
Unassigned activities: 4   [Review suggested owners]
```
"Overdue" and "Open" are counts of stored activities, not estimates. "Cannot complete" is a permission fact and is clickable to the fix.

---

## 8. Acceptance

1. Assigning a responsibility changes **no** permission: before/after permission sets are byte-identical (test in `11` §2.4).
2. A responsibility holder without the needed permission sees the explanatory message and a working path to the administrator.
3. All 9 responsibilities can be held by one person without error; only genuine independence requirements (audit verification) block.
4. The overview's counts match a direct database query for the same tenant, and are zero for a second tenant.
5. An `external_consultant` cannot be the sole approver of an activity (blocked server-side, not just hidden).
