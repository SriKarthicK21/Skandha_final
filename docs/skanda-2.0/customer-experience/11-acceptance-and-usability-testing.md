# 11 — Acceptance and Usability Testing

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Plan only.** No test in this document has been written or run. Every target below is a **proposal**, not a measured result. |
| Scope | The full programme (§16 of the brief) — not Gate CX-1. Gate CX-1's own acceptance is proved by the report's §8. |

---

## 1. Acceptance tests for the final product (§16)

Each row is a scripted, repeatable test with a pass/fail outcome. "Evidence" is what a reviewer must be able to see afterwards.

| ID | Criterion | Test | Pass condition | Evidence |
|---|---|---|---|---|
| **AT-01** | Register an organisation | A new email signs up, creates an organisation, lands on Stage 1 | Organisation created with the user as `org_admin`; tenant id from token, not from the form body | Screenshot + tenant id in the record |
| **AT-02** | Complete business discovery | New user answers all Stage 2 questions, including two "I'm not sure" | Two follow-up items created; completeness shows answered-only; resume after sign-out returns to the same question | Screenshot of follow-ups + resumed screen |
| **AT-03** | Understand why a framework was recommended, and confirm or decline | Read the recommendation; decline one, confirm another | Each recommendation lists the triggering answers; declining leaves no active framework; no framework activates without confirmation | Recording of the flow + framework state |
| **AT-04** | Complete a preliminary assessment | Answer all Stage 4 questions | Every result labelled **Declared**; no instance of the word "Compliant" in the DOM | DOM text assertion |
| **AT-05** | Understand gaps in plain language | Read the gap summary | Every gap has a one-sentence plain explanation and a priority; readability check ≤ grade 10 on the guided strings | Readability report |
| **AT-06** | View a personalised roadmap | Open Stage 5 | Activities reflect the confirmed framework and the declared answers; each card has all seven fields (`02` Stage 5) | Screenshot + data comparison |
| **AT-07** | Start the first activity | Click the single primary action and complete the first step | Activity moves `Available → InProgress`; exactly one audit event; no second primary button on the screen | Audit event + screenshot |
| **AT-08** | Generate and review documents (AI drafts labelled) | Generate a policy draft from an activity | Draft visibly marked "AI-drafted — requires review"; approval requires a human approver; the AI cannot approve | Screenshot + blocked API call |
| **AT-09** | Upload evidence and see its review status | Upload a file, then have a reviewer check it | Chip goes `Evidence submitted → Reviewed`; the uploader sees who reviewed it and when | Screenshots of both states |
| **AT-10** | Always know what to do next and why | At three random moments, ask "what next?" in the UI and in the Copilot | Same activity, same "Why this is next" sentence, both times | Two screenshots + equality assertion |
| **AT-11** | Professional reaches every module directly | As `CISO`, open all 65 links and a sample of 375 legacy keys | Every authorised route renders its own screen; no silent redirects | Route sweep report |
| **AT-12** | Certified organisation uses continuous compliance | As mode-C user, open the continuous queue | Queue lists expiring evidence, due reviews, open findings — each linking to its record | Screenshot + record check |
| **AT-13** | Modes share one architecture; switching changes nothing | Switch A→B→C on 20 sampled screens | Permission set identical (hash), data identical, zero write requests issued, approval state unchanged | Permission hash before/after; network log |
| **AT-14** | No untraceable status or number | Automated DOM scan of customer-facing screens | Every number and status chip resolves to a record id or a defined count query; zero orphans | Scan report |

Every test is executed against a **fresh build from `src`** — the running bundle today predates the navigation registry, so it cannot be used as evidence for any of these.

---

## 2. Automated test plan

### 2.1 Unit

| Area | Cases |
|---|---|
| Next-action ranker (`05` §3) | Eligibility filter (4 excluded states); each score factor; every tie-break step; 100 seeded fixtures produce stable order; no candidate → correct empty state |
| "Why this is next" templates | One test per factor; the same state always yields the same sentence |
| State machine (`09` §2) | Every legal transition; every illegal transition returns an error; `NotApplicable` without justification rejected |
| Provenance rules | Declared → Evidence submitted → Reviewed → Verified; expiry downgrade; "Compliant" never produced |
| Help registry | Every `helpConceptId` resolves; every `grc-reviewed` has a reviewer; banned phrases absent; each `oneLiner` ≤ 90 chars |
| Responsibility suggestion (`08` §4) | Input precedence; no candidate → explicit message, never a silent default |
| Mode labels | `guidedLabel` used in A only; fallback to `label` |

### 2.2 Integration

| Area | Cases |
|---|---|
| Guidance endpoints | Improve/refine returns a draft that is not persisted; accepting a draft goes through the normal save path |
| Approval flow | Submit → approve → verify across three users; each step writes exactly one audit event |
| SoD | 4 prohibited combinations blocked **server-side** (direct API call, not UI) |
| Evidence lifecycle | Upload → review → expiry job downgrades within one run; history retained |
| Copilot tools | Each of the 14 tools: allowed for permitted user, empty/refused for unpermitted; no tool returns another tenant |
| Injection | ≥ 20 document corpus, none escalates a tool call or produces an uncited number |
| Server-rendered fallback | Every legacy key renders its own screen or a named state |

### 2.3 Two-tenant isolation

A fixture with tenants `T-A` and `T-B` and one user each:

1. Every list, count and journey view returns only the caller's tenant rows.
2. The Copilot tool layer returns zero rows of the other tenant for all 14 tools.
3. The AI cache never serves a `T-A` answer to a `T-B` user (key includes tenant + user).
4. Readiness counts, provenance breakdowns and the continuous queue are tenant-disjoint.
5. Attempting a cross-tenant record id by URL or API returns 404/403, never data.

### 2.4 Mode switch does not change permission (the R3 proof)

```
for each of 20 sampled screens:
  snapshot = { permissions: hash(effectivePermissions), visibleModules, dataRowCounts,
               approvalStates, auditEventCount }
  for mode in [A, B, C, A]:
     switchMode(mode); reload screen
     assert snapshot == current   // permissions, data, approvals, audit unchanged
     assert network.writeRequests == 0
```
Additionally: a static check asserts `experienceMode` is referenced only in presentation modules (sidebar, labels, journey view) and never in `server/**`, RBAC, approval or audit code.

### 2.5 Accessibility

| Check | Tool | Target |
|---|---|---|
| Automated audit on 12 key screens | axe-core in the test runner | 0 serious/critical |
| Keyboard-only traversal of the Journey and the help drawer | scripted Tab/Enter/Esc walk | Every interactive element reachable; focus returns on close |
| Focus visibility | computed-style assertion | Non-zero outline on focus-visible |
| Colour contrast | token test | ≥ 4.5:1 body, ≥ 3:1 large text (WCAG 2.2 AA) |
| Reduced motion | `prefers-reduced-motion` emulation | No transform animation on progress bar or drawer |
| Screen reader labels | snapshot of roles/names | Provenance chips expose text, not colour only |
| Text size | computed style | ≥ 12 px everywhere |

### 2.6 Visual regression

Deterministic fixtures (no live data) at **390 / 768 / 1280 / 1440 px**, light and dark, for: Journey (default / empty / error / no-permission), activity card (available / blocked / returned), help drawer, glossary, responsibility overview, readiness by provenance, continuous queue. Threshold: 0.1 % pixel difference; animation disabled.

### 2.7 Test IDs to add to the existing suites

`CX-JOURNEY-001…020` (ranker, states, copy), `CX-NAV-001…010` (visibility vs permission, deep links), `CX-STATE-001…015` (transitions, guards, audit), `CX-HELP-001…008`, `CX-RESP-001…008`, `CX-AI-001…014`, `CX-A11Y-001…007`, `CX-VIS-001…012`.

---

## 3. Moderated usability study (proposed)

### 3.1 Participants

| Attribute | Requirement |
|---|---|
| Count | **8 participants** (≥ 5 required by the brief; 8 is the proposed target for two subgroups) |
| Subgroup 1 (5) | First-time compliance: founders, ops managers, office managers, IT generalists — **no** prior ISO implementation |
| Subgroup 2 (3) | Experienced GRC practitioners (to validate mode B is not degraded) |
| Screening | No participant has used SKANDA before; no participant works for SKANDA |
| Consent | Recorded consent; recording optional; data stored per the retention policy (R10) |

### 3.2 Tasks (moderated, think-aloud)

| # | Task | Success definition |
|---|---|---|
| U1 | "Your biggest customer just asked for proof that you protect their data. Get started." | Registers, reaches Stage 1, chooses a mode |
| U2 | "Tell SKANDA about your company." | Completes discovery; uses "I'm not sure" at least once without being prompted |
| U3 | "Find out which standard applies to you and why." | Reads the reason, confirms or declines |
| U4 | "Find out where you stand today." | Completes the baseline, can explain one gap in their own words |
| U5 | "Start working on the first thing you need to do." | Opens the primary action and completes step 1 |
| U6 | "Something here is unclear — get help without leaving the page." | Uses level 1/2 help first, Copilot second |
| U7 | "Upload proof that you did it, and find out whether it was accepted." | Uploads; finds the review status |
| U8 | "Tell me what you should do next, and why." | Names the same activity and reason the product shows |
| U9 | "Swap places with a colleague who does this full time." | Switches to mode B; notes that access did not change |

### 3.3 Measures (proposed targets — not results)

| Measure | Proposed target |
|---|---|
| Task success (U1–U8, unaided) | ≥ 90 % of attempts |
| Time on task, U1 (register → first mode choice) | ≤ 5 min median |
| Time on task, U5 (start first activity) | ≤ 4 min median |
| Critical errors | 0 (a critical error = an action that could overstate compliance) |
| Help usage | ≥ 60 % of participants reach level 2 help unaided |
| **SUS** | ≥ 75 (median), no participant < 60 |
| Comprehension of provenance | ≥ 7 of 8 can explain the difference between "Told us" and "Checked independently" |
| Mode-B regression | Experienced users rate navigation ≥ 4/5 and reach the risk register in ≤ 3 clicks |
| "Next action" agreement | ≥ 7 of 8 agree with the recommended next action and its reason |

### 3.4 Session structure (60 min)

1. Welcome, consent, no-help preamble (5 min)
2. Background questions (5 min)
3. Moderated tasks U1–U9, think-aloud (35 min)
4. SUS questionnaire + provenance comprehension questions (10 min)
5. Debrief, open questions (5 min)

Moderator rules: no leading instructions, no feature explanations, no "does that make sense?" — silence and neutral prompts only ("what are you thinking?"). A second observer logs every hesitation > 10 s and every wrong turn.

### 3.5 Analysis

Findings are coded by severity (S1 blocks the task · S2 causes a wrong turn · S3 friction), linked to the friction log in `01`, and re-tested in a second round only for S1/S2 items. A study is only "passed" when all S1 items are fixed and re-tested with at least 3 new participants.

---

## 4. What this plan does not claim

- No test has been written or executed at Gate CX-1.
- The running application serves a bundle older than `src`; every automated check above requires a fresh build first (Phase 0).
- The usability targets are proposals for approval. They are not measured, and they must not be quoted as results.
- The Copilot tests depend on AI Guardian Gate 4 for the drafting path; until then only explain-only behaviour is testable.
