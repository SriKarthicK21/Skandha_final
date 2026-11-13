# 09 — Workflow, Dependency and State Model

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed; nothing implemented. |
| Purpose | One activity state model that the guided view, the professional view, the reports and the Copilot all read — so a status means the same thing everywhere and can be traced to a record. |
| Rule (R5) | A status is never set because someone clicked "Complete". It is set by a transition with a guard, an actor and an audit event. |
| Reuse (R2) | Extend `WorkflowService` (`src/services/canonical/WorkflowService.ts:1-10`) rather than adding a fourth state machine. |

---

## 1. What exists today (four vocabularies, none authoritative)

| Vocabulary | Values | Evidence | Problem |
|---|---|---|---|
| Universal workflow states | ordered states with audit trail | `src/services/canonical/WorkflowService.ts:1-10, 14-90` | Seeded with `tenant-acme-corp`, fictional names and fixed artefacts — must not be shown to customers |
| 24 implementation stages | stage ids + `prerequisiteStageIds` + owners | `src/utils/isoImplementationWorkflow.ts:33-63` | Stage ≠ activity state; both are used as "status" in different screens |
| 15 journey stages | `JourneyStageKey` | `src/types/journeyEngineTypes.ts:13-31` | Third grouping of the same work |
| Command Centre counters | "4-Milestone", "11 stages", "24-Stage", "Stage 9 of 11" | running app, `01` §1.3 | Presentation-only counts asserted as progress |

**Decision:** the 24 stages stay as **ordering/grouping data**. The 15 journey stages become **labels**. Neither is a status. There is exactly one status per activity: the model in §2.

---

## 2. Activity state model

Nine states, one path forward, one loop back.

```mermaid
stateDiagram-v2
  [*] --> PrerequisitesPending: created
  PrerequisitesPending --> Available: all prerequisites Completed/Verified
  Available --> InProgress: start (exploration allowed without transition)
  InProgress --> ReadyForCompletion: required artefacts present
  ReadyForCompletion --> AwaitingApproval: submitted by owner
  AwaitingApproval --> Completed: approved
  AwaitingApproval --> Returned: returned with reason
  Returned --> InProgress: owner resumes
  Completed --> Verified: independent verification
  Verified --> [*]
  Available --> NotApplicable: with justification + approver
  PrerequisitesPending --> NotApplicable: with justification + approver
```

`Not applicable` is terminal for that activity but keeps its justification and approver forever (`R8`).

### 2.1 Transition table

| From → To | Entry condition | Who may move it | Guard | Audit event | Plain-English text shown |
|---|---|---|---|---|---|
| (new) → `PrerequisitesPending` | Activity exists in a confirmed plan; ≥ 1 prerequisite unmet | system (plan generation) | — | `activity.created` | "Not yet — this needs {prereq} first." |
| `PrerequisitesPending` → `Available` | Every `prerequisiteStageId` is `Completed` or `Verified` | system (event-driven) | — | `activity.unblocked` | "You can start this now." |
| `Available` → `InProgress` | User opens the task workspace and saves input | responsibility holder, `dept_head` of scope, `org_admin` | permission for the target module | `activity.started` | "Started by {name}." |
| `InProgress` → `ReadyForCompletion` | Every required artefact in the activity definition exists (evidence record, document version, control note) | owner | server recomputes artefact presence; client cannot assert it | `activity.ready` | "Everything needed is here. Send it for review?" |
| `ReadyForCompletion` → `AwaitingApproval` | Owner submits; approver exists and ≠ submitter (where independence required) | owner or `org_admin` | SoD check §5 | `activity.submitted` | "Sent to {approver} on {date}." |
| `AwaitingApproval` → `Completed` | Approver decision = approve; approver holds the approval permission | approver only | approver ≠ submitter; approver permission | `activity.approved` | "Approved by {name}. Waiting for verification." |
| `AwaitingApproval` → `Returned` | Approver decision = return, with a reason (required, ≥ 10 chars) | approver only | reason required | `activity.returned` | "{name} asked for a change: {reason}" |
| `Returned` → `InProgress` | Owner edits | owner | — | `activity.resumed` | "Back with you." |
| `Completed` → `Verified` | Independent reviewer records a verification decision, or an audit result is recorded against it | `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, or a holder with `controls.verify` who is not the completer | SoD §5; verification must cite at least one record | `activity.verified` | "Checked by {name} on {date}." |
| any pre-terminal → `NotApplicable` | Justification text + approver decision | approver only | justification required; approver ≠ requester | `activity.not_applicable` | "Not applicable: {justification} — agreed by {name}." |

No transition may be performed by the AI (R7). No transition is inferrable from a UI click alone: the server recomputes the guard.

### 2.2 Exploration vs. completion

| Action | Blocked? |
|---|---|
| Open a `PrerequisitesPending` activity, read what it involves, view the help drawer, ask the Copilot | **Never** |
| Edit a future activity's content | Allowed, saved as a draft, does not advance state |
| Submit for approval while prerequisites are unmet | Blocked, with the prerequisite named and linked |

This is the single most important rule for a first-time customer: they can read ahead, but they cannot accidentally claim progress.

---

## 3. Provenance labels (every requirement / control / activity status)

A status is always a pair: **state** (§2) + **provenance** (§3). Provenance answers "who says so?".

| Label | Meaning | Set by | Rendered as |
|---|---|---|---|
| **Declared** | The customer answered a question. Nothing has been checked. | questionnaire submission | grey chip: "Told us" |
| **Evidence submitted** | Proof uploaded; not yet reviewed | owner | amber chip: "Proof received" |
| **Reviewed** | A person checked the proof | reviewer | blue chip: "Checked" |
| **Verified** | Independent review or audit confirmed it | auditor / independent verifier | green chip: "Checked independently" |
| **Expired** | Evidence is past its validity window | system (`evidenceFreshnessService.ts`) | red chip: "Proof is out of date" |

Rules:

1. The chip text is always present (never colour-only).
2. **"Compliant" is not a provenance label.** Nothing in guided UI may render "Compliant" as a result of a customer answer.
3. A count with provenance always shows the breakdown: "34 of 42 verified · 4 declared · 3 proof received · 1 out of date".
4. An `Expired` item downgrades a control's displayed status but never deletes history.
5. Every chip is clickable to the record(s) that produced it.

### 3.1 How the existing contradiction is resolved

The Command Centre showed "OVERALL GRC ASSURANCE 96.4%", "Evidence Fresh 0%", "EVIDENCE HEALTH 87%", "Evidence Freshness 94%", "Evidence Vault Integrity 95%", "Control Health 95.2%", "88 of 93 verified", "Audit Readiness 92%/98%/READY", "4-milestone", "11 stages", "24-stage", "Stage 9 of 11" simultaneously (`01` §1.3).

Under this model each becomes a **count by provenance with a stated scope**, computed once by one function, and any percentage is shown with its formula and denominator on the same screen. Figures that cannot be produced from records are removed from customer-facing screens — they may remain in staff-only demo surfaces behind a flag.

---

## 4. Dependency model

| Concept | Definition | Source |
|---|---|---|
| Prerequisite | A stage (or activity) that must reach `Completed` or `Verified` before another becomes `Available` | `isoImplementationWorkflow.ts` `prerequisiteStageIds` |
| Blocking release value | How many activities become `Available` when this one completes | computed, used by the ranker (`05` §3) |
| Soft dependency | "Recommended but not blocking" — shown as an advisory line, never a lock | new field, presentation only |
| Cycle | A dependency cycle is a plan defect; the plan generator must reject it | validation at plan generation |

Rules: no activity may depend on itself; the graph must be acyclic (validated on plan creation); a blocked activity always names its blocker and links to it; changing a dependency requires the same approval as a plan change.

---

## 5. Separation of duties

| Rule | Enforcement | Exception |
|---|---|---|
| The submitter of an activity cannot be its approver | Server check on the approval transition | Tenant has exactly one user → allowed, but the record shows "approved by the same person who completed it (single-user organisation)" |
| The completer cannot be the independent verifier | Server check on `Verified` | None — verification requires a second person or an external audit record |
| An `external_consultant` cannot approve or verify inside the customer tenant | Role + responsibility check | None |
| An `INTERNAL_AUDITOR` cannot be the `infosec_owner` of the activity being audited | Cross-check of assignment + role | Tenant too small: allowed with an explicit, recorded acknowledgment |

Every exception is recorded as an audit event with a reason, and appears in the Stage 8 readiness view as "1 item approved without independence — {reason}".

Existing precedent to reuse: the ISO 42001 AI-SIA approval already blocks self-approval; the same guard is extended to the unified model rather than re-implemented.

---

## 6. Audit events

All events are tenant-scoped, append-only, and never editable.

| Event | Required fields |
|---|---|
| `activity.created` / `activity.unblocked` | tenant, activityId, plan version, at |
| `activity.started` / `activity.ready` | + actor, artefacts hash |
| `activity.submitted` | + submitter, approver, artefact ids |
| `activity.approved` / `activity.returned` | + approver, decision, reason (for returns), SoD exception flag |
| `activity.verified` | + verifier, cited record ids, method (test / audit / review) |
| `activity.not_applicable` | + justification, approver |
| `provenance.changed` | from, to, cause (evidence uploaded / reviewed / expiry job), actor |
| `assignment.proposed` / `assignment.approved` / `assignment.ended` | deliverable `08` §5 |
| `plan.generated` / `plan.changed` | plan version, trigger answers, approver |
| `ai.draft.created` / `ai.answer.served` | `07` §8 |

The audit trail shows these in plain English to the customer ("Priya submitted this for review on 3 Nov") and in full detail to auditors.

---

## 7. Migration of existing statuses

Existing records carry statuses from the four vocabularies. Proposed mapping (no data rewritten in this gate — **this is a migration and needs approval**, decision C-2):

| Existing value | Unified state | Provenance |
|---|---|---|
| `not_started` / `pending` | `Available` (or `PrerequisitesPending` if prerequisites unmet) | none |
| `in_progress` | `InProgress` | Declared |
| `submitted` | `AwaitingApproval` | Evidence submitted |
| `approved` / `done` / `complete` | `Completed` | Reviewed |
| `audited` / `closed` | `Verified` | Verified |
| `rejected` / `returned` | `Returned` | Evidence submitted |
| `n/a` | `NotApplicable` | — (justification required; existing rows without one are flagged for completion, not invented) |

Where an existing record has no evidence and no reviewer, it maps to `Completed` + `Reviewed` **only if** an approver is recorded; otherwise it maps to `InProgress` + `Declared` and appears in a "needs confirmation" queue. Nothing is upgraded silently (R5).

---

## 8. Acceptance

1. Every screen that shows an activity status reads it from this model — asserted by a test that greps for the four legacy status literal sets outside the mapping module.
2. No transition can be performed without the guard; a direct API call that skips a state returns 409 with the reason.
3. Every transition writes exactly one audit event; a two-tenant test shows zero cross-tenant events.
4. SoD rules block the four prohibited combinations server-side (not UI-side).
5. `NotApplicable` without justification is rejected.
6. An expired evidence item downgrades its control's chip to `Expired` within one freshness job run, and the history remains.
