# ZTNA Decision Intelligence — API Contract (P1 item 7)

Base: `/api/v1/ztna`.

**Every route inherits the existing ZTNA chain**: `authenticateTenant` (verified JWT; tenant taken from claims only), then `requireZtnaFeatureFlag`. Each route then runs its own explicit `requirePermission`, which fails closed.

**Envelopes and errors**:
- Success: `{ success: true, data }`.
- Error: `{ success: false, error, code }`. No stack traces or SQL (verified by test).

**Mounting.** Registered once via `registerDecisionIntelligenceRoutes(ztnaRouter, …)`. The pre-existing `GET /decisions` is unchanged. The router is still mounted twice by `server.ts` (`/api/v1/ztna` and `/api/ztna`); see ZTNA-025. The route inventory is in `evidence/item7/route-inventory.txt`.

| Method and path | Permission | Extra controls | Purpose |
|:--|:--|:--|:--|
| GET `/decisions/meta` | ztna.viewer | — | Reason registry, outcome labels and support (including NOT_SUPPORTED), provider signal status |
| GET `/decisions/explorer` | ztna.analyst | Rate limit 120/min; filter allow-list; window ≤ 90 days; limit 1–100; keyset cursor | Decision list (newest first) |
| GET `/decisions/analytics` | ztna.viewer | Rate limit 60/min; window ≤ 90 days | Aggregates and the metric dictionary (no per-user data) |
| POST `/decisions/compare` | ztna.analyst | Simulator flag; rate limit 10/min; ≤ 2,000 decisions (`SKANDA_ZTNA_COMPARE_MAX_DECISIONS`); ≤ 10 s (`SKANDA_ZTNA_COMPARE_MAX_MS`) | Policy-change impact on recorded decisions (simulation) |
| GET `/decisions/:id` | ztna.analyst | — | Summary and explanation status |
| GET `/decisions/:id/explanation` | ztna.analyst | — | Stored explanation, with status BUILT, PENDING or FAILED |
| GET `/decisions/:id/timeline` | ztna.analyst | — | Stage states and execution labels, plus events |
| GET `/decisions/:id/policy-trace` | ztna.analyst | — | Policy trace and conflicts |
| GET `/decisions/:id/evidence` | ztna.analyst | — | References, digests, redacted summaries and dangling references |
| GET `/decisions/:id/replays` | ztna.analyst | — | Replay records |
| POST `/decisions/:id/replay` | ztna.policy_admin | **Step-up MFA** (`requireStepUp`: `amr` + `auth_time` ≤ 300 s); `Idempotency-Key` header (8–128 characters); body only `{mode?: "REPLAY_AS_RECORDED"}`; rate limit 10/min | Read-only replay. Returns 201 for a new replay and 200 when the same key is reused. |

## Explorer

**Query parameters**: `decision`, `reasonCode`, `applicationId`, `userId`, `policyId`, `from`, `to`, `cursor`, `limit`.
- Any other parameter returns 400.
- Unknown `decision` or `reasonCode` values return 400.
- Malformed identifiers or cursors return 400.

**Response**:
```
{ items: [{ decisionId, evaluatedAt, decision, outcomeLabel, subjectUserId, applicationId, deviceId,
            decidingPolicyId, reasonCodes[], recordSchemaVersion, correlationId }],
  nextCursor: string|null, window: { from, to } }
```
- The cursor is `base64url(evaluatedAt|id)`.
- Ordering is `evaluated_at DESC, id DESC`. Pages are complete and have no duplicates (verified at 60 decisions by test and in the browser).
- List rows carry no e-mail, trace or network identifiers.

## Explanation (`data.explanation`)

The explanation contains these fields:
- `decision` (id, correlation, outcome and label, deciding policy and version)
- `evaluator` (engine version, combining algorithm, record schema)
- `summary`
- `reasons[]` (code, category, outcome, decisive flag, sanitised params, rendered text, recorded text, remediation)
- `signals[]` (status, evaluation, detail, provenance, evidence references)
- `stages[]`
- `policyTrace` (combining rule, baseline and policy outcomes, policies[] with rules[] and predicates[])
- `conflicts[]`
- `risk` (assessed or "not assessed")
- `remediation[]`
- `limitations[]`
- `integrity` (decision digest, input digest)

Status is one of `EXPLANATION_BUILT`, `EXPLANATION_PENDING` or `EXPLANATION_FAILED`.

## Replay record

```
{ id, decisionId, mode: "REPLAY_AS_RECORDED", result: "MATCH|MISMATCH|NOT_REPLAYABLE",
  reasonCode: NO_RECORDED_INPUTS|EVALUATOR_VERSION_UNAVAILABLE|INPUT_DIGEST_MISMATCH|POLICY_SNAPSHOT_MISSING|POLICY_SNAPSHOT_HASH_MISMATCH|RECORD_UNPARSEABLE|null,
  record: { recordedDecision, replayedDecision, differences[{field, recorded, replayed}], cause, simulation: true },
  requestedBy, evaluatorVersion, ledgerRecordId, createdAt }
```
- Replay writes exactly one replay row and one ledger entry (`ZTNA_DECISION_REPLAYED`).
- Re-using the same `Idempotency-Key` for a different decision returns 409.

## Tenant isolation

- A decision belonging to another tenant returns the **same 404 body** as a nonexistent decision.
- Verified by test on every `:id` route: the existing HTTP security suite enumerates the router.
- Also verified in the browser.

## Rate-limit response

`429 { code: "RATE_LIMITED" }` with a `Retry-After` header.
