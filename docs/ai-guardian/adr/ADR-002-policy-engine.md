# ADR-002 — Policy engine: reuse the ZTNA PDP design on new `aig_` tables

| Field | Value |
|---|---|
| Status | **Proposed** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | D5 (monitor-only default), D8 (gateway as first PEP) |
| Affects | `05-data-model.md` §3.2–§3.4; `06-api-contracts.md` §3; Gate 3e |

## Context

AI Guardian needs a policy decision point for **data** classification, not network access. Two things already exist and must not be duplicated (Standing Rule 3):

- A deterministic PDP with the right semantics: deny by default, most-restrictive combination, decision trace, fail-closed on stale/missing attributes, and simulation on the same code path — `server/services/ztna/ZtnaPolicyEngine.ts:7-15`, `:118`, `:258`. Engine version is pinned (`PDP_ENGINE_VERSION`, `:34`).
- The ZTNA policy tables (`ztna_policies`, `ztna_policy_versions`, rules) model identity × device × application access. Their predicates are network-shaped (`server/db/migrations/012_ztna_foundation.sql`), not classification-shaped.

Reusing ZTNA **rows** would mix two domains in one table and make a data-policy change look like a network-access change in the audit trail. Reusing the **code shape** gives the proven semantics without the domain collision.

## Options

### (a) New `aig_policy*` tables that reuse the PDP design and code shape — **chosen**

Pros: correct domain modelling; independent versioning and approval; the ZTNA decision semantics (which the team has already tested) carry over; no risk to the 69 passing ZTNA tests.

Cons: some duplicated evaluation scaffolding (rule iteration, trace building). Mitigated by extracting the shared parts only if a second consumer appears — not pre-emptively.

### (b) Reuse `ztna_policies` rows with a new `domain` column

Pros: one policy table.

Cons: overloads a table whose shape is network-specific; forces AI Guardian changes to touch ZTNA migrations and tests; a bug in one domain's rules can affect the other; the audit trail becomes ambiguous. Rejected.

### (c) A generic platform policy engine for both

Pros: the clean long-term abstraction.

Cons: a platform-wide refactor is out of scope for this gate and would put a working module at risk to serve a module that does not exist yet. Rejected **now**; may be revisited after Gate 5.

## Decision

1. New tables `aig_policies`, `aig_policy_versions`, `aig_policy_rules` (`05-data-model.md` §3.2–§3.4), with immutable published versions, second-person publish approval, and a stored `rules_digest`.
2. The evaluator implements the ZTNA PDP semantics: no applicable rule ⇒ the policy's `default_action` (never an implicit allow); the final action is the most restrictive across all matched rules; every evaluated condition is recorded in a deterministic trace with value, source and freshness; simulation runs the same code path against stored events and never enforces.
3. Actions are the five from the Gate 3e brief: `ALLOW`, `COACH`, `REDACT`, `BLOCK`, `REQUIRE_JUSTIFICATION`.
4. Default enforcement for a new tenant is **monitor-only + coaching** (D5); `BLOCK` requires an explicit policy with a named approver.
5. Fail mode is per policy (`FAIL_OPEN_AND_LOG` for monitor/coach/redact policies, `FAIL_CLOSED` for blocking ones), and changing it is a versioned, approved change.
6. The first enforcement point is the SKANDA AI Gateway (D8), because it is the only channel where a block can be *confirmed* before the provider call.

## Consequences

- Positive: a data-policy change cannot alter network access; ZTNA keeps its tests and its table shape; the decision trace and simulation semantics are already understood by the team.
- Negative: two policy evaluators exist with similar shape. Accepted for now and documented; the extraction point is the third consumer, not this one.
- Neutral: `PDP_ENGINE_VERSION`-style pinning is carried into the AI Guardian engine so a stored decision is reproducible.

## New dependencies

**None.**

## Verification

`07-test-plan.md` ENF-01…ENF-12, ISO-14…ISO-16, PERF-01/PERF-02.
