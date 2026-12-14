# ADR-009 — Policy lifecycle and safe rollout

- **Status:** Accepted (2026-11-24) — P1 item 6
- **Context:** A policy went from DRAFT straight to PUBLISHED in one step. There was no shadow mode, no test cases, no lint, no rollback and no way to see what a change would do to real traffic before it decided access.

## Decision

**States:** `DRAFT → SIMULATE → MONITOR → ENFORCE → RETIRED`. Allowed moves:

| To | From | Gates (server-side) |
|:--|:--|:--|
| SIMULATE | DRAFT | No lint ERROR. Freezes the version as an immutable snapshot. |
| MONITOR | SIMULATE | No lint ERROR; ≥ 1 test case and all pass; approver ≠ author of this version; content hash = frozen snapshot hash |
| ENFORCE | MONITOR | Same as MONITOR. Sets `enforcedVersion`. |
| DRAFT | SIMULATE, MONITOR | — |
| RETIRED | any non-retired | Sets `enforcedVersion = null` (deny by default applies) |

- Every transition and rollback needs a reason (min 5 characters) and step-up MFA (`POST /policies/:id/transition`, `/rollback`). Each is written to `ztna_policy_transitions` with evidence: lint counts, test counts and content hash. The same data goes to the durable audit ledger (ADR-008).
- **Versions.** Editing a version that has left DRAFT creates the next version in DRAFT. The previously enforced snapshot keeps being enforced (`enforcedVersion` ≠ `currentVersion`). The editor becomes the author of the new version, so separation of duties applies to each version.
- **Shadow (MONITOR).** On every real decision, the PDP also evaluates each MONITOR version substituted into the enforced set and stores `shadowEvaluations[]` on the decision record. It never changes the outcome and is excluded from the measured PDP latency.
- **Test cases.** Each test case is a request plus an expected decision. They are evaluated against the candidate version substituted into the enforced set. They are never recorded as decisions.
- **Lint** (`ZtnaPolicyLint.ts`). These findings are ERROR and block promotion: EMPTY_RULES, UNKNOWN_APPLICATION, OVERLY_BROAD_ALLOW (for a high-sensitivity or wildcard target), HIGH_SENSITIVITY_MISSING_DEVICE, HIGH_SENSITIVITY_MISSING_MFA. These are WARNING only: WILDCARD_TARGET, CONFLICTING_RULES, DUPLICATE_RULES, UNREACHABLE_RULE, NO_TEST_CASES.
- **Rollback.** You can only roll back to a version that was ENFORCED before, or to a legacy PUBLISHED one. The current version returns to DRAFT and must go through the gates again.
- **Diff.** Shows rule-level ADDED, REMOVED and CHANGED, with field paths, between any two versions. The default is `enforced` against `current`.
- **What-if replay.** This is a simulation only, behind the existing `simulatorEnabled` flag. It re-evaluates up to 5 000 recorded, non-simulated decisions in a time window against the baseline (enforced) and the candidate, and reports changes, a transition matrix and samples. It uses *current* identity, device and application state; this is stated in every result.
- **Legacy data.** Rows with `PUBLISHED` are read as `ENFORCE` of their current version. `ARCHIVED` reads as RETIRED and `IN_REVIEW` as DRAFT. Nothing is migrated. A row is rewritten only when someone acts on that policy.

## Consequences

- **`POST /policies/:id/publish` is kept but now means MONITOR → ENFORCE.** Calling it from DRAFT returns 409. The only callers were ZTNA tests; no other module or UI calls it.
- **Not behind a feature flag (deliberate).** The lifecycle gates are security controls that replace a weaker path. A flag to switch them off would reintroduce single-step publish. The two new behaviours are opt-in in other ways:
  - What-if needs `simulatorEnabled`.
  - Shadow evaluation happens only when someone puts a policy in MONITOR.
- **More step-up prompts.** All lifecycle transitions now require step-up MFA, including DRAFT ↔ SIMULATE. This is stricter than strictly necessary. It was chosen so that one rule applies to the whole endpoint (ZTNA-011 still applies).

## Evidence

- `tests/ztna-policy-lifecycle.test.ts` (10 tests): gates, test cases, shadow mode not enforced, versioning, rollback, retire, lint, diff, what-if, tenant isolation.
- `tests/ztna-policy-engine.test.ts` (updated): immutable version, separation of duties.
- `tests/ztna-security-verification.test.ts`: 8 new routes in the permission inventory; step-up on transition and rollback; the full lifecycle over HTTP.
- UI: `tests/ui/ztna-command-center.ui.cjs` opens every lifecycle pane at 4 widths. Screenshots are in `evidence/ui/*Policy_lifecycle*`.
