# ADR-010 — Access Decision Intelligence and Explainability

| Field | Value |
|:--|:--|
| Status | **PROPOSED** (2026-11-25). This ADR has not been accepted; it awaits an owner decision. |
| Scope | P1 item 7 |
| Number | 010 was the next free ADR number (existing: ADR-006 to ADR-009). |
| Supersedes | Nothing |
| Related | ADR-006 (verified enforcement), ADR-007 (storage topology), ADR-008 (durable audit ledger), ADR-009 (policy lifecycle) |

## Context

The PDP (`ZtnaPolicyEngine.decide`) already produced an attribute-level trace and free-text reasons, but:

- reasons had no machine-readable codes;
- the inputs and the evaluated policy set were not recorded, so a decision could not be reproduced;
- nothing explained a decision to an investigator.

## Decision

1. **A read model, not a second evaluator.** Explanations are built only from the recorded decision row.
   - Inputs used: the trace, the structured reasons, the policy-set references and the input snapshot.
   - They never re-evaluate policy and never infer a reason the record does not contain.
   - An independent checker (`checkExplanationConsistency`) rejects any explanation that contradicts the record. A rejected explanation is stored as `EXPLANATION_FAILED`.
2. **Instrumentation is observational.** `decide()` now also emits `reasonDetails` (one structured entry per recorded reason string, in the same order) and `policySet` (the version and content hash of each policy). `evaluateAccess` records:
   - `inputSnapshot`, which is minimised: no tokens, credentials, session material or e-mail;
   - `inputDigest`;
   - `combiningAlgorithm`;
   - `recordSchemaVersion: 2`.

   Decision equivalence was proven before and after instrumentation on a hand-authored 23-case corpus. The canonical output was byte-identical, with no ledger or enforcement effect during evaluation.
3. **Enforcement independence.**
   - The recorded decision row is the outbox entry.
   - After it is recorded, a post-record hook builds the explanation in `setImmediate`. The hook is never awaited and is wrapped in try/catch.
   - The background job sweeps any explanation that is still missing.
   - Until built, a decision is `EXPLANATION_PENDING`; a build error makes it `EXPLANATION_FAILED`. Access is never affected.
   - No queue, broker or dependency was added.
4. **Signals are honest.**
   - No identity provider, device source, ZTNA provider or gateway is integrated, so no signal is ever `VERIFIED`.
   - A passed check on a platform record is `NOT_VERIFIED`, with its provenance shown.
   - Session MFA is `UNAVAILABLE` (ZTNA-011).
   - A failed check is `FAILED`.
   - Stages that do not exist (authentication context, enforcement point, per-decision continuous monitoring) are `NOT_IMPLEMENTED`.
5. **Outcome coverage.**
   - The PDP emits and explains: ALLOW→ALLOWED, DENY→DENIED, STEP_UP_AUTHENTICATION→CHALLENGED, ALLOW_RESTRICTED→RESTRICTED, REQUIRE_DEVICE_REMEDIATION.
   - `NOT_SUPPORTED`:
     - PENDING_APPROVAL: never emitted.
     - QUARANTINED: a quarantined device yields DENIED with reason DEVICE_QUARANTINED.
     - REVOKED: session revocation is an enforcement action (ADR-006), not a PDP outcome.
   - No enforcement action was added.
6. **Replay** (`REPLAY_AS_RECORDED`) re-runs the existing `decide()` seam with three restrictions:
   - inputs come only from the recorded snapshot;
   - policies come only from recorded versions, and each version's content hash must match the hash recorded at decision time;
   - the evaluator version must be the same.

   Anything missing gives `NOT_REPLAYABLE` with its reason. Replay writes one append-only replay row and one ledger entry. It requires `ztna.policy_admin`, step-up MFA (`requireStepUp`), an Idempotency-Key and a rate limit.
7. **Persistence** uses the ZTNA `ensureSchema` path, as approved in the Invocation. The change is additive and atomic, and a rollback script exists.
   - ztna_decisions stays the only decision table. It gains:
     - investigation indexes;
     - a `(tenant_id, id)` unique key;
     - append-only triggers;
     - one VIRTUAL generated column for aggregation.
   - New append-only tables: `ztna_decision_explanations`, `ztna_decision_reasons`, `ztna_decision_replays`.
8. **Permissions.** No registry additions were made; the Invocation default is "not allowed". The interim mapping uses existing names:
   - read, explanation, timeline, trace, evidence and compare → `ztna.analyst`;
   - aggregates → `ztna.viewer`;
   - replay → `ztna.policy_admin` plus step-up MFA.

   Change request CR-Z7-01 proposes `ztna.decision.{read,evidence,replay,analytics}`.

## Consequences

- Hot-path cost was measured on a lab disposable DB with no targets supplied, so the gate is NOT_ASSESSABLE (see the test report).
  - With the full production configuration, p50 rose from 1.84 to 2.59 ms (+41%) and p95 from 16.09 to 19.05 ms (+18%). CPU per evaluation rose from 2.11 to 3.72 ms.
  - The contributors are the snapshot and digest, seven additional index writes on `ztna_decisions`, and the explanation build on the same event loop.
- The audit ledger receives one `ZTNA_DECISION_EXPLAINED` entry per decision (ADR-008 is unchanged; ledger volume grows by one entry per decision).
- Append-only decision rows conflict with erasure and pseudonymisation of `subject_user_id`. This needs an owner decision (see the Open decisions below).
- Applying the schema to a large existing `ztna_decisions` table builds indexes at first use. This took 2.8 s for 100,000 rows in the lab.

## Conflicts with ADR-007 to ADR-009

There are no conflicts.

- **ADR-007:** one driver per database file and a single host are respected; all tests use the same driver.
- **ADR-008:** the ledger is used through `enterpriseAuditService.recordAuditLog` only, and the ledger code is unmodified.
- **ADR-009:** replay relies on ADR-009's immutable version snapshots. Legacy enforced versions without a snapshot are accepted only when the live row's content hash equals the recorded hash.

## Open owner decisions

The default for each is PENDING.

1. Accept this ADR.
2. Approve the permission names (CR-Z7-01).
3. Retention period and erasure or pseudonymisation of decision rows, input snapshots and ledger entries.
4. Audience scope beyond administrators and auditors. Note that the existing `GET /decisions` (viewer) still returns full records; see finding Z7-F-09.
5. Performance targets and tolerance.
6. Aggregate materialisation (finding Z7-F-05 residual).
