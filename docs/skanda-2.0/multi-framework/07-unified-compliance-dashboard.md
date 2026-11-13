# 07 — Unified Compliance Dashboard

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Rule | One dashboard for one, two or many frameworks. **One primary action.** Every number computed from stored records, with its scope. |
| Relationship | Extends the CX pack's *My Compliance Journey* (`docs/skanda-2.0/customer-experience/05-my-compliance-journey-ux.md`) with a framework dimension; it is the same screen, not a second dashboard. |

---

## 1. What the dashboard must answer

| Question | Section | Source |
|---|---|---|
| What am I working on? | Framework strip | Active activations (`02`) |
| How far along are we? | Progress, per framework and combined | Requirement assessments (`03`), activity states |
| What is shared? | "Shared work" count + filter | `04` §3 classification |
| What is waiting for me? | Next action (single) | Deterministic ranker (CX `05` §3) |
| What is late? | Overdue list | Activity due dates |
| Is our proof current? | Evidence status by provenance | `governed_evidence_vault`, `evidence_qualification_evaluations` |
| What could hurt us? | Risk summary (counts only) | Risk register |
| What changed? | Recent activity | Audit events |

---

## 2. Layout

```
My Compliance                                            [Ask SKANDA]  Mode A
SKANDA Global Operations Ltd · 2 standards · Stage 5 of 9

┌ ISO/IEC 27001:2022 ────────┐ ┌ ISO/IEC 42001:2023 ────────┐ ┌ + Add a standard ┐
│ 12 of 42 verified          │ │ 3 of 38 verified           │ │ See what fits    │
│ ▓▓▓▓▓░░░░░░░  Declared 4   │ │ ▓░░░░░░░░░░░  Declared 9   │ │ your business    │
└────────────────────────────┘ └────────────────────────────┘ └──────────────────┘

┌ WHAT SHOULD I DO NEXT? ─────────────────────────────────────────────────────┐
│ Write your AI system inventory                                              │
│ Why: it unblocks 5 ISO 42001 activities and is due in 4 days.               │
│ Serves: ISO 42001 · 20 min · Owner: Info Security Owner                     │
│ [ Start this activity ]                                        [Why this?]  │
└─────────────────────────────────────────────────────────────────────────────┘

Your team's progress            34 activities · 18 shared · 9 partial · 7 specific
  Verified 15 · Reviewed 6 · Proof received 5 · Told us 8 · Out of date 0
  [How this is counted]

Also waiting for you (3)    • Upload approval for the policy   due 2 Dec  [Open]
                            • Confirm 2 SOC 2 evidence items     due 9 Dec  [Open]
Coming up                   12 Dec policy review · 20 Dec backup test
Recent                       Priya uploaded "Access review Nov 2026" · 2h ago
```

Responsive: 390 px stacks the framework strip into one card per standard with a horizontal snap; the next-action card stays first; no horizontal scroll.

---

## 3. Framework strip rules

| Rule | Detail |
|---|---|
| Only ACTIVE frameworks appear as progress cards | Pending activations appear once, as an approval row |
| Each card shows its own denominator | "12 of 42 verified" — never a blended percentage |
| The combined figure, if shown at all | Shows the formula and the denominators: "15 of 80 verified (ISO 27001 12/42 + ISO 42001 3/38)" |
| Deactivated framework | Moves to a collapsed "Not in your plan" row with its history link; its numbers leave the denominators and the change is dated |
| "Add a standard" | Opens selection (`01`), never activates |

**Prohibited:** a single "compliance score" that mixes frameworks without stating its formula; "94% compliant"; any figure without a `scope` prop (the same rule as the CX pack).

---

## 4. Per-framework progress, honestly

Three rings are not three numbers to average:

| Display | Computed from |
|---|---|
| Requirements verified | Count of requirement-assessment records with provenance `VERIFIED` for that framework |
| Activities complete | Count of activities in `Completed`/`Verified` whose `frameworkReferences` include that framework |
| Evidence current | Count of evidence items linked to that framework's requirements that are not `Expired` |

A shared activity counts toward **each** framework it references — and the dashboard says so ("shared activities count in both"), because hiding that is a different kind of dishonesty.

---

## 5. Shared-work panel

```
Shared work                          18 activities serve both standards
  • Information security policy      ISO 27001 · ISO 42001
  • Access review                    ISO 27001 · ISO 42001   (extra evidence for SOC 2)
  [Filter the plan to shared work]
```
Counts derive from `frameworkReferences.length > 1` at query time. No stored "efficiency percentage".

---

## 6. Risk and evidence summaries

| Widget | Rule |
|---|---|
| Risk summary | "4 open risks · 1 critical · 2 past treatment date" — counts only, each linking to the register; no risk score without its method |
| Evidence status | By provenance: verified / reviewed / submitted / declared / expired, per framework |
| Overdue | Activities past due date, with owner and days late |

No charts beyond a single progress bar per framework. No donut, gauge, trend line or sparkline in this view.

---

## 7. States

| State | Message |
|---|---|
| No framework selected | "You have not chosen a standard yet. [See what fits your business]" |
| Framework pending approval | "ISO 42001 is waiting for approval from {name}." |
| All activities complete | "Everything is verified. Here is what we are watching for you." → continuous queue |
| Load error | Named error + retry + reference id (never a blank or a fallback screen) |
| No permission | Standard no-permission state |

---

## 8. Gaps and decisions

| ID | Gap | Severity |
|---|---|---|
| D-01 | Current Command Centre mixes framework-agnostic counters with contradictory metrics (CX pack U-01…U-11) | **Critical** |
| D-02 | No per-framework denominators anywhere | High |
| D-03 | No shared-work concept in the UI | Medium |
| D-04 | Evidence status shown as a percentage without a scope | High |
| D-05 | No "add a standard" entry point from the dashboard | Medium |

- **C-13** — confirm the dashboard replaces the Command Centre as the default landing screen for Guided mode, and that Professional mode keeps the Command Centre with a framework filter.
