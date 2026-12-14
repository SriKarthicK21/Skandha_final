# ZTNA Access Decision Intelligence: Engine and Architecture (P1 item 7)

Status: delivered for review under ADR-010, which is **PROPOSED**. This document describes engineering behaviour only. It is not a production authorization.

## 1. Components

| Component | Path | Responsibility |
|:--|:--|:--|
| PDP (existing, instrumented) | `server/services/ztna/ZtnaPolicyEngine.ts` | `decide()`, unchanged in outcome, also emits `reasonDetails` and `policySet`. `evaluateAccess` records `inputSnapshot`, `inputDigest`, `combiningAlgorithm` and `recordSchemaVersion` = 2, then fires the post-record hook (asynchronous, never awaited). Exports `snapshotInputs`, `contextFromSnapshot` and `registerDecisionRecordedHook`. |
| Reason registry | `server/services/ztna/decision/ZtnaDecisionReasonRegistry.ts` | 17 codes derived from `decide()`, with typed templates, remediation text and sanitising (control and bidi characters stripped, 160-character cap). |
| Explanation engine | `server/services/ztna/decision/ZtnaDecisionExplanationService.ts` | `buildExplanation` (pure), `checkExplanationConsistency` (independent checker), outbox consumer `buildAndStore` (idempotent), `sweep`, plus read models for explanation, timeline and evidence. |
| Replay and comparison | `server/services/ztna/decision/ZtnaDecisionReplayService.ts` | `REPLAY_AS_RECORDED` and `compareWithPolicyVersion`, both bounded and read-only. |
| Analytics | `server/services/ztna/decision/ZtnaDecisionAnalyticsService.ts` | Tenant-scoped aggregates and the metric dictionary. A metric whose source does not exist is reported as unavailable, never as zero. |
| Repository | `server/repositories/ZtnaDecisionRepository.ts` | Additive schema (atomic), keyset queries, append-only stores. |
| Routes | `server/ztnaDecisionRoutes.ts` (registered once in `server/ztnaRoutes.ts`) | 11 routes; see the API contract. |
| Outbox sweep | `server/services/ztna/ZtnaBackgroundJobs.ts` | Builds up to 200 missing explanations per tenant per tick. |
| UI | `src/components/ztna/ZtnaDecisionIntelligence.tsx` (tab "Decision Intelligence" in the Command Center) | Dashboard, explorer, drawer (10 sections), timeline, policy-trace viewer, replay. |

## 2. Decision lifecycle and data flow

1. `POST /evaluate` calls `evaluateAccess`, which calls `loadContext` and then `decide(ctx, enforcedSet)`. The decision is **returned and recorded exactly as before**, plus the additive fields.
2. `recordDecision` inserts the row into `ztna_decisions` (append-only). The row is the outbox entry.
3. `setImmediate` calls the hook, which runs `buildAndStore`:
   - `buildExplanation(record)`;
   - `checkExplanationConsistency`;
   - a ledger entry `ZTNA_DECISION_EXPLAINED` carrying `decisionDigest` and `explanationDigest`;
   - a transaction inserting `ztna_decision_explanations` (BUILT) and `ztna_decision_reasons`.
4. If the build fails, a FAILED row is inserted. Until either row exists, the status is EXPLANATION_PENDING, and the sweep retries any decision that has no row.
5. Investigators read the stored explanation, which is authoritative. A later re-render (`buildExplanation`) is a derived view only: the test suite checks that it is deterministic, and it never replaces the stored text.

## 3. Signal and stage semantics

- **Signal status:** VERIFIED is used only when the provider is INTEGRATED. No provider is integrated (`PROVIDER_SIGNALS` are all ABSENT), so VERIFIED never occurs. The other statuses are:
  - FAILED: evaluated and not satisfied;
  - NOT_VERIFIED: evaluated on a platform record without provider attestation;
  - UNAVAILABLE: session MFA;
  - NOT_EVALUATED and NOT_APPLICABLE.
- **Stages:**

  | Stage | Status |
  |:--|:--|
  | IDENTITY | COMPLETED or FAILED |
  | AUTHENTICATION_MFA | NOT_IMPLEMENTED |
  | DEVICE_POSTURE | COMPLETED, FAILED or NOT_APPLICABLE |
  | NETWORK_CONTEXT | SKIPPED when no rule referenced it |
  | POLICY_EVALUATION | COMPLETED or FAILED |
  | RISK_ASSESSMENT | Directory risk level only; there is no risk engine |
  | ENFORCEMENT | NOT_IMPLEMENTED (no PEP integrated) |
  | AUDIT | COMPLETED |
  | CONTINUOUS_MONITORING | NOT_IMPLEMENTED per decision |

- **Timeline execution labels:** EXECUTED, EXECUTED_FAILED, NEVER_EXECUTED, NOT_AVAILABLE_IN_DEPLOYMENT. Per-stage timings are not recorded; this is stated in the timeline.
- **Policy trace:**
  - Policies that do not target the application are NOT_APPLICABLE.
  - Rules not reached because FIRST_APPLICABLE stopped are NOT_EVALUATED, never "unmatched".
  - The deciding policy is the one the engine reported.
  - "Why not deciding" states the engine's real combining rule.

## 4. Failure scenarios

| Scenario | Behaviour | Evidence |
|:--|:--|:--|
| Explanation build throws | The decision is unaffected; the status is EXPLANATION_FAILED with the error code. | `ztna-decision-intelligence` test "Enforcement independence" |
| Hook not registered (process without routes) | The decision is unaffected; the sweep builds later. | Legacy-record test (built by the sweep) |
| Redelivery or duplicate kick | ALREADY_BUILT: no second row, reason set or ledger entry. | "Idempotent processing" test |
| Stored explanation bound to a different digest | CONFLICT is recorded in the ledger and never overwritten. | Same test |
| Replay with no snapshot, an old evaluator, a hash mismatch or an input digest mismatch | NOT_REPLAYABLE with the reason code. | "Replay NOT_REPLAYABLE" test |
| Evaluator drift | MISMATCH with a field-level diff and cause `EVALUATOR_DRIFT` (SIMULATED record). | "Replay MISMATCH" test |
| Legacy (schema v1) record | Explained with recorded text only and the RECORD_SCHEMA_V1 limitation; replay is NOT_REPLAYABLE (NO_RECORDED_INPUTS). | Same suite |

## 5. Known limitations

- Rate limiting is module-local and single-process, because no reusable platform limiter exists (premise Z7-PR-10).
- Analytics run synchronously on the API process. After Z7-F-05, about 0.29 s p50 for 90,000 decisions in a 30-day window (lab).
- Hot-path overhead is measured but no target was supplied (NOT_ASSESSABLE).
- Device and identity attributes are platform records submitted through the API, so their status is NOT_VERIFIED until providers are integrated (P0 item 3).
- There is no end-user explanation surface. None existed, and none was created.
