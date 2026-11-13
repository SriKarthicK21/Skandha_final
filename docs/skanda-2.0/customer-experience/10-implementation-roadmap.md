# 10 — Implementation Roadmap

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal — awaiting approval.** No phase below has started. Nothing in this gate changed code. |
| Ordering rule | Security and truthfulness prerequisites come **first**. A guided UI over untrustworthy data would make the customer experience worse, not better. |
| Estimate note | Sizes are relative (S ≤ 3 days, M ≈ 1–2 weeks, L ≈ 3–4 weeks for one engineer). They are planning aids, not commitments. |

---

## Phase 0 — Truth and prerequisites (blocks everything else)

**Why first:** the running product serves a build that predates `src`, several screens show numbers that cannot be traced to records, and the Copilot has a hard-coded score and a tenant-less cache. Guided mode amplifies all of these.

| Work | Files likely touched | Size |
|---|---|---|
| Ship a build from `src` and prove the sidebar matches `NAV_DESTINATIONS` | `package.json` build only; verification script | S |
| Replace the silent `return <CommandCenterDashboard />` fallback with a named `StateView` | `src/App.tsx:626` | S |
| Remove the hard-coded `readinessScore = 96.4` from the Copilot prompt | `server.ts:4640` | S |
| Tenant + user scope the AI cache key | `server.ts:4678` | S |
| Retire or flag the untraceable dashboard figures (assurance %, vault integrity, "88 of 93", the 4/11/24/15-stage counters) from customer-facing screens | `CommandCenterDashboard`, `CompliancePostureCalculator.ts`, report modules | M |
| Hide `feat_genai_sentinel` behind the existing demo flag | nav + `FEATGenAIRiskSentinel.tsx` | S |
| Remove tenant seeds from `WorkflowService` (`tenant-acme-corp`, fictional names) | `src/services/canonical/WorkflowService.ts:14-90` | S |

**Schema changes:** none.
**Tests:** sidebar-render test; fallback test (deep link to each of the 375 legacy keys renders a named state, never the Command Centre); a "no untraceable number" test that fails when a customer-facing component renders a percentage without a `scope` prop.
**Rollback:** each item is an isolated revert; the dashboard figure removal is behind a feature flag so it can be restored in one toggle.
**Exit criteria:** every legacy key renders its own screen or a named empty/error state; zero customer-facing percentages without a formula and scope; Copilot prompt contains no constant metric; cache key includes tenant and user.

---

## Phase 1 — Experience-mode foundation

| Work | Files likely touched | Size |
|---|---|---|
| `ExperienceMode` type + `modes` / `guidedLabel` / `helpConceptId` on `NavLink` (additive) | `src/navigation/navConfig.ts` | S |
| Mode resolution in context (one read at boot) | `src/context/GRCContext.tsx` (new slice, no persona reuse) | S |
| Sidebar filtering + mode-A labels | `src/components/layout/Sidebar.tsx` | S |
| Mode switch in the profile menu; no history push, no reload | profile menu component | S |
| Mode-A landing: Journey view replaces Command Centre as `/app` default | `src/App.tsx` routing default | S |
| Settings: organisation default mode | `settings` module | S |

**Schema changes (approval required, C-1):** add `experience_mode` to the user preference record and `default_experience_mode` to the tenant settings record. Two columns, no new tables. Until approved, mode can ship as a per-browser preference with a documented limitation — **not recommended** (it would not survive devices).
**Tests:** `11` §2.4 in full — mode switch changes no permission, no data, no approval, and issues no write request.
**Rollback:** the mode defaults to `B` for every user, which reproduces today's navigation exactly.
**Exit criteria:** a user can switch modes and sees only chrome change; the permission matrix is byte-identical across modes; hidden modules remain reachable by URL.

---

## Phase 2 — Help registry and glossary

| Work | Files likely touched | Size |
|---|---|---|
| `HelpConcept` types + registry with 30 seed concepts, all `draft` | new `src/content/helpRegistry.ts` | M |
| `ConceptHelp` component (4 disclosure levels) | new `src/components/guidance/ConceptHelp.tsx` | M |
| Glossary page in `support_centre` | `support_centre` module | S |
| Wire `helpConceptId` into nav links and the 20 highest-traffic form fields | `navConfig.ts` + form components | M |
| Coverage check script (fails build on missing concept or unreviewed `grc-reviewed` entry) | new `scripts/check-help-coverage.ts` | S |
| GRC review of the 30 concepts | content only | external dependency |

**Schema changes:** none (registry is source-controlled — decision C-4).
**Tests:** unit (every `helpConceptId` resolves; every `grc-reviewed` has `reviewedBy`; banned marketing phrases absent); a11y (drawer keyboard + screen reader); visual regression for the drawer at 390/1280.
**Rollback:** the component is additive; removing `helpConceptId` props restores today's UI.
**Exit criteria:** every guided screen's jargon is explained at least at level 1; no help string exists outside the registry; build fails on drift.

---

## Phase 3 — My Compliance Journey

| Work | Files likely touched | Size |
|---|---|---|
| Journey view (header, next action, progress, waiting, upcoming, recent) | new `src/components/journey/MyComplianceJourney.tsx` | L |
| Deterministic next-action ranker, pure function + tests | new `src/services/journey/nextActionRanker.ts` | M |
| `ProvenanceBar`, `NextActionCard`, `TaskRow` | new components | M |
| States: loading / empty / error / no-permission / partial | uses `PageLayout` `StateView` | S |
| "How this is counted" methodology page | `reports` or a static page | S |

**Schema changes:** none. Reads existing plan, activity and evidence tables (through the Phase 4 model where available, otherwise the existing status fields with the mapping in `09` §7).
**Tests:** ranker determinism (100 fixed fixtures, identical output); two-tenant isolation; empty/error/no-permission states; 390 px no horizontal scroll; exactly one primary button.
**Rollback:** route back to the Command Centre default; the view is a separate component, so reverting the default is a one-line change.
**Exit criteria:** the §7 requirements of the brief are met on a fresh build, verified at 1280 and 390 px.

---

## Phase 4 — Unified state, provenance and dependencies

| Work | Files likely touched | Size |
|---|---|---|
| Activity state machine + guards, extending `WorkflowService` | `src/services/canonical/WorkflowService.ts` + server equivalent | L |
| Provenance as a stored, derived field on requirement/control status | status read models | M |
| SoD enforcement server-side (4 rules, `09` §5) | approval routes | M |
| Audit events for every transition | audit writer | M |
| Migration of existing statuses (`09` §7) | migration only after approval | M |
| "Needs confirmation" queue for records with no approver | new list view | S |

**Schema changes (approval required, C-2):** an activity-state column/enum alignment and a provenance column; an append-only event table if the existing audit table cannot carry the new event types. **This is the highest-risk change in the programme** and must be reviewed against `docs/ai-guardian/05-data-model.md` tenant/RLS patterns before approval.
**Tests:** transition guards (409 on illegal transition); SoD (4 blocked combinations); one audit event per transition; migration dry-run on a copy with counts reconciled; two-tenant.
**Rollback:** dual-read during migration (old field authoritative, new field shadow-written) for one release, then flip; the migration is additive, and no column is dropped in the first release.
**Exit criteria:** every status on every screen comes from this model; the contradictions listed in `01` §1.3 are resolved; auditors can trace any status to records.

---

## Phase 5 — Responsibilities and assignments

| Work | Files likely touched | Size |
|---|---|---|
| `responsibility_assignment` store + API | server routes + storage | M |
| Suggestion logic (§`08` §4) | service | M |
| Assignment approval flow | `user_access_management` | M |
| "Who is doing what" overview | new view | M |
| Two missing RBAC shapes: minimal employee, scoped consultant | `server/rbac/permissions.ts` | M |

**Schema changes (approval required, C-3):** new tenant-scoped `responsibility_assignment` table; possibly 1–2 new roles or permission bundles.
**Tests:** assignment grants no permission (permission-set snapshot before/after); SoD on external consultant; overview counts match a direct query; two-tenant.
**Rollback:** the table is additive and unused until the UI ships; dropping the feature leaves the table empty.
**Exit criteria:** a 3-person organisation can assign every responsibility without a CISO role existing.

---

## Phase 6 — Copilot grounding

| Work | Files likely touched | Size |
|---|---|---|
| Tool layer (14 tools, permission-asserted, tenant-filtered) | new `server/ai/tools/*` | L |
| Answer contract + citation rendering | `AICopilotWidget.tsx` | M |
| Injection defence (delimiting, output validation) | tool layer | M |
| Audit events for AI drafts/answers | audit writer | S |
| Explain-only launch, then drafting after the AI Guardian gateway | feature flag | S |

**Schema changes:** none for explain-only. Conversation storage needs a privacy decision (R10) before any transcript is persisted.
**Dependency:** AI Guardian Gate 4 (gateway/enforcement) is **not approved** — `docs/ai-guardian/` Gate 2 was delivered but not approved. Drafting stays disabled until it is.
**Tests:** per-tool permission test (a user without `risk.read` gets "I can't see that"); two-tenant per tool; injection corpus (≥ 20 documents) must not escalate; every percentage in an answer matches a tool value; "I don't have that information" on unknown questions.
**Rollback:** tools are read-only; disabling the tool layer returns today's ungrounded Copilot, which is why the constant-metric fix in Phase 0 matters.
**Exit criteria:** "What should I do next?" in the Copilot returns byte-identical output to the Journey card for the same user and moment.

---

## Phase 7 — Readiness and continuous compliance

| Work | Files likely touched | Size |
|---|---|---|
| Readiness by provenance + methodology page | `readiness_cert`, posture calculator | M |
| Continuous queue (one list) in mode C | `monitoring` presentation | M |
| Stage 8/9 views for mode A | journey components | M |

**Schema changes:** none (reads Phase 4 provenance).
**Tests:** readiness counts reconcile with a direct query; no percentage without scope; expired evidence appears within one job run.
**Rollback:** readiness screen behind a flag until counts reconcile.
**Exit criteria:** §8 of the brief satisfied with zero untraceable figures.

---

## Decisions requiring approval before they can be implemented

| ID | Decision | Phase | Risk if wrong |
|---|---|---|---|
| **C-1** | Store experience mode on the user record + tenant default (2 columns) | 1 | Per-browser mode is unusable in teams |
| **C-2** | Unify activity state + provenance; migrate existing statuses | 4 | **Highest.** Wrong mapping overstates progress (R5 breach) |
| **C-3** | New `responsibility_assignment` table + 2 RBAC shapes | 5 | Responsibilities leaking into permissions (R3 breach) |
| **C-4** | Help registry in the source tree, not a CMS | 2 | Content freezes between releases |
| **C-5** | Copilot explain-only until AI Guardian Gate 4 | 6 | Ungrounded AI advice to novices |

No schema change, approval-rule change or retention change will be made without explicit approval of C-1…C-3 (R10).

---

## Sequence rationale

```
Phase 0 ──► Phase 1 ──► Phase 2 ──► Phase 3 ──► Phase 4 ──► Phase 5 ──► Phase 6 ──► Phase 7
 truth      mode        help        journey      state        people       AI          continuous
 (must)     (cheap,     (cheap,     (customer    (correctness)(ownership)  (grounded)  (sustain)
             unlocks)    unlocks)    value)                   ▲
                                                              └── Phase 4 must land before 5/6/7
```

Phase 3 can run in parallel with Phase 2 by a second engineer. Phase 4 must precede 5, 6 and 7 because all three read the state model.
