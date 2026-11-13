# 05 — "My Compliance Journey" UX Specification

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal / specification.** No component in this document exists yet. Nothing was built in this gate. |
| Purpose | The single workspace a mode-A customer opens after login. It answers the five questions (§4 of the brief) and makes **one** next action obvious. |
| Built on | `src/components/ui/premium/PageLayout.tsx:12-19` (`PageLayout` + `PageState`) and `StateView` (`:72-107`), `src/styles/designTokens.ts`, `src/index.css` type scale (12 px minimum) |
| Route | `/app/implementation_journey` (existing) rendered through a new **Journey view**; no new route is required, and existing deep links keep working (`04` §6) |

---

## 1. Layout

Single column, max width 960 px, 24 px gutters at ≥768 px and 16 px below. No KPI card wall, no charts, no carousels.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│  My Compliance Journey                              [Ask SKANDA]   [Mode: A] │
│  SKANDA Global Operations Ltd · ISO/IEC 27001 · Stage 5 of 9                  │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   ┌── WHAT SHOULD I DO NEXT? ────────────────────────────────────────────┐    │
│   │  Write your information security policy                              │    │
│   │  Why this is next: it unblocks 6 other activities and it is due in   │    │
│   │  5 days.                                                             │    │
│   │  15–20 min · Needs: Information Security Owner · Approver: Admin      │    │
│   │                                     [ Start this activity ]  [Why?]  │    │
│   └──────────────────────────────────────────────────────────────────────┘    │
│                                                                              │
│   Your progress                                                              │
│   ▓▓▓▓▓▓▓▓░░░░░░░░░░░░  8 of 24 activities verified                          │
│   Declared 3 · Evidence submitted 2 · Reviewed 2 · Verified 8 · Expired 0     │
│   [How this is counted]                                                      │
│                                                                              │
│   Also waiting for you  (3)                                                  │
│   • Upload the signed approval for the policy you wrote   due 2 Dec   [Open] │
│   • Check who has admin access                            due 9 Dec   [Open] │
│   • Answer 2 questions we could not finish last time        —        [Open]  │
│                                                       [Show all 11 tasks]    │
│                                                                              │
│   Coming up                                                                  │
│   12 Dec  Policy review due · 20 Dec  Backup restore test · 3 Jan Recert.    │
│                                                                              │
│   Recent activity                                                            │
│   Priya uploaded "Access review Nov 2026" · 2 hours ago                      │
│   You completed "Set up the risk list" · yesterday                           │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 1.1 Section contract

| # | Section | Content | Hidden when |
|---|---|---|---|
| 1 | Header | Journey title, organisation, active framework, current stage of 9 | never |
| 2 | **Next action** | Exactly one activity: title, "Why this is next" (one sentence), duration, owner, approver, two buttons | no eligible activity (see §3.5) |
| 3 | Progress | Count of verified activities, a 5-segment provenance bar, links to the methodology | tenant has no confirmed framework |
| 4 | Also waiting for you | Max 3 activities, then "Show all N" | none assigned |
| 5 | Coming up | Max 3 dated items from policies, evidence expiry, reviews | none within 30 days |
| 6 | Recent activity | Max 3 audit events the user may see | tenant is new |
| 7 | Copilot entry | One button, opens the existing widget (`AICopilotWidget.tsx:230`) with journey context | Copilot unavailable → the button is absent, not disabled-with-no-reason |

### 1.2 Component inventory

| Component | New/Existing | Notes |
|---|---|---|
| `PageLayout` | existing | Provides title, description, actions, state machine |
| `JourneyHeader` | **new** | Organisation · framework · stage-of-9 |
| `NextActionCard` | **new** | One filled button only |
| `ProvenanceBar` | **new** | Five labelled segments with counts; text alternative for screen readers |
| `TaskRow` | **new** | Title, due date, provenance chip, one link |
| `StateView` | existing | Loading / empty / error / no-permission |
| `ConceptHelp` | **new** (`06`) | Inline one-liner + drawer |
| `AICopilotWidget` | existing | Reused unchanged; context prop only |

### 1.3 What is deliberately absent

KPI cards, gauges, donuts, "Assurance 96.4%", streaks, badges, confetti, countdown timers, and any second filled button. If a number is not a count of stored records, it is not rendered (R5).

---

## 2. States

| State | Trigger | What the user sees | What must not happen |
|---|---|---|---|
| Loading | First paint | Skeleton of sections 1–4, `aria-busy` | Spinner-only blank screen |
| Empty — new tenant | No confirmed framework | "Your plan is not ready yet. Answer a few questions so we can build it." → Stage 2 | An invented roadmap |
| Empty — nothing assigned | Framework confirmed, no tasks for this user | "Nothing is waiting for you. Here is what your team is doing." + team list | A fabricated task |
| Error | Fetch failed | "We could not load your journey. Try again." + Retry + reference id | Silent fallback to another screen (defect N-01) |
| No permission | User cannot read the journey | "You do not have access to this page. Ask your administrator." | Rendering an empty journey that looks like no work |
| Partial | Some sections failed | Rendered sections stay; failed section shows an inline error | Whole-page failure |
| Read-only | Auditor / viewer | Same layout, no Start buttons, provenance chips remain | Hiding the data |

Every state uses `PageLayout`'s `PageState` so the behaviour matches the rest of the product.

---

## 3. Next-action algorithm (deterministic, explainable)

### 3.1 Inputs (all from existing records)

| Input | Source |
|---|---|
| Activity list with prerequisites and default owners | `src/utils/isoImplementationWorkflow.ts:33-63` (`prerequisiteStageIds`, `defaultOwner`, `targetModuleId`) |
| Activity state | unified state model (`09`) |
| Due dates, risk severity | risk register, activity metadata |
| The user's assignments | responsibility model (`08`) |
| The user's permissions | `server/rbac/permissions.ts:152-160` via `canUserAccessModule` (`src/App.tsx:650`) |
| Confirmed frameworks | framework selection (Stage 3) |

### 3.2 Eligibility filter

An activity is a **candidate** only if all of:

1. Its state is `Available`, `Prerequisites pending`, `In progress` or `Returned for changes`.
2. It is not `Verified`, `Awaiting approval` (someone else's turn), or `Not applicable`.
3. The signed-in user is the assigned responsibility holder **or** holds the functional responsibility for its type.
4. The user holds the permission required to complete it. If they do not, the card is shown as *"Waiting for <role> — you can read it"* and is excluded from the primary slot.

### 3.3 Score (integer, no randomness, no model)

| Factor | Points | Rule |
|---|---:|---|
| Unblocks | **+20 × N** | N = number of activities whose `prerequisiteStageIds` become fully satisfied when this one completes |
| Mandatory | +30 | Required by a confirmed framework (vs. advisory) |
| Overdue | +40 | Due date before today |
| Due soon | +25 / +10 | Due within 7 / 30 days |
| Risk severity | +35 / +25 / +10 / 0 | Critical / High / Medium / Low |
| Assigned to me | +15 | Responsibility holder is the current user |
| Stage order bonus | +0 | Never used as a score; only as a tie-break |

Tie-break order, applied in sequence until one candidate remains: higher unblocks → earlier due date → lower stage number → lexicographic `activityId`.

### 3.4 "Why this is next" sentence

Generated from the **largest contributing factor**, using a fixed template — so the same state always produces the same sentence:

| Largest factor | Sentence |
|---|---|
| Overdue | "This was due on {date}, so it is first." |
| Unblocks ≥ 2 | "This unblocks {N} other activities, so finishing it saves the most time." |
| Mandatory + due soon | "Your chosen standard requires this, and it is due in {N} days." |
| Risk critical | "This covers a critical risk, so it comes first." |
| Assigned to me | "You own this activity." |
| Default | "This is the earliest activity you can complete right now." |

The Copilot may **explain** this sentence in more detail; it never selects the activity (R7, and `07` §5).

### 3.5 When there is no next action

| Situation | Card |
|---|---|
| Nothing assigned to me | "Nothing is waiting for you." + "See what your team is doing" |
| Everything blocked on others | "Your next step is with {name} — {activity}." + link |
| Everything done | "All your activities are verified. Here is what we are watching for you." → Stage 9 queue |
| No framework | The empty state in §2 |

### 3.6 Determinism guarantee

The function is pure: `(activities, assignments, permissions, today) → ranked list`. Given the same inputs it always returns the same order, so it is unit-testable (`11` §2.2) and identical in the UI, the API and the Copilot.

---

## 4. Activity card

One component, used in the Journey, the roadmap and the task workspace (`02` Stage 5):

```
┌────────────────────────────────────────────────────────────────────┐
│  Write your information security policy              [ High ]      │
│  Why it matters: ISO/IEC 27001 requires a policy approved by       │
│  leadership. It is the base for every other control.               │
│  15–20 min · Owner: Information Security Owner · Approver: Admin   │
│  Needs: nothing yet        Evidence: the approved policy + record  │
│  Blocked by: none                                                  │
│  [ Start this activity ]                        [ What is this? ⓘ ] │
└────────────────────────────────────────────────────────────────────┘
```

Field rules: "Why it matters" ≤ 2 sentences; "Needs" lists only artefacts the user must gather; "Blocked by" appears only when actually blocked and links to the prerequisite; a locked activity still renders (explorable) with `Start` replaced by `Read what this involves`.

---

## 5. Responsive behaviour

| Width | Behaviour |
|---|---|
| **390 px** | Single column, 16 px gutters. Header stacks (title, then meta, then Copilot as an icon button). Next-action card full-bleed with 12 px padding; buttons stack full width, primary first. Progress bar becomes a 5-row legend list. "Also waiting" rows keep due date on its own line. No horizontal scroll; tables inside a task scroll within their own container. |
| **768 px** | Two-column grid for sections 4 and 5; next action still full width. |
| **1280 px** | The layout above, centred at 960 px; sidebar visible (240 px). |
| **1440 px** | Same 960 px column, more breathing room; no extra widgets are added. |

Accessibility (WCAG 2.2 AA): keyboard order follows the visual order; the next-action card is reachable in ≤ 3 Tab presses from the sidebar; the provenance bar has a text alternative; focus ring visible on every interactive element; colour never the only carrier of meaning (chips carry text); `prefers-reduced-motion` disables the progress-bar animation.

---

## 6. Interaction flow

```mermaid
flowchart TD
  L[Login] --> M{Mode?}
  M -->|A| J[My Compliance Journey]
  M -->|B| C[Overview / Command Centre]
  M -->|C| K[Monitoring queue]
  J --> N[Next action card]
  N --> T[Task workspace]
  T -->|needs help| H[Concept help drawer]
  H -->|still unsure| AI[Copilot: explain this]
  AI --> T
  T --> S[Submit for completion]
  S --> R{Reviewer}
  R -->|approve| V[Verified]
  R -->|return| T
  V --> J
  J -->|all done| Q[Continuous queue]
```

---

## 7. Acceptance for this screen (implemented under `11`)

1. A user sees exactly one primary button on the Journey.
2. Every number on the page resolves to stored records; a two-tenant test proves no cross-tenant leak.
3. Changing mode from A to B and back leaves the activity list, counts and permissions identical.
4. With the network failing, the page shows the error state, not another screen.
5. At 390 px there is no horizontal scroll and the primary action is visible without scrolling past the header.
6. The next-action function returns identical output for identical inputs across 100 randomised-but-seeded fixtures.
