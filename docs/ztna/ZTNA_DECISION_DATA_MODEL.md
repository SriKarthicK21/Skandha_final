# ZTNA Decision Intelligence: Data Model (P1 item 7)

Migration path: the ZTNA in-code additive schema (`ZtnaDecisionRepository.ensureSchema` → `applyDecisionIntelligenceSchema`). This path was approved in the Invocation. The schema is applied in one `BEGIN IMMEDIATE` transaction.

- **Rollback:** `docs/ztna/migrations/ztna_decision_intelligence_rollback.sql`.
- **Status:** REHEARSED_DISPOSABLE only. Never applied to `data/skanda.sqlite` by this execution.
- **Caveat:** the first time the application runs against a database, `ensureSchema` will apply this schema there. That is an operational step for the owner.

## 1. Logical entities to physical storage

| Logical entity | Storage | Justification |
|:--|:--|:--|
| AccessDecision | `ztna_decisions` (existing; no parallel table) | Single source of truth. `record_json` schema v2 adds `reasonDetails`, `inputSnapshot`, `inputDigest`, `policySet`, `combiningAlgorithm` and `recordSchemaVersion`. |
| DecisionEvaluationTrace | `ztna_decisions.record_json.trace` (existing) | Written in the same row and the same statement as the decision, so it is transactionally consistent by construction. |
| DecisionReason | `record_json.reasonDetails` (authoritative) and `ztna_decision_reasons` (index copy) | The index copy exists only for filters and aggregation; it is written with the explanation. |
| DecisionExplanation | `ztna_decision_explanations` | Derived and versioned (`template_version`), with a status of BUILT or FAILED. |
| DecisionEvidenceReference | Read model over trace entries, policy-set references and digests | No copy of sensitive values. Dangling references are computed at read time. |
| DecisionTimelineEvent | Read model over the decision, explanation, ledger reference and replays | No separate store is needed. |
| DecisionReplayRecord | `ztna_decision_replays` | Append-only, with an idempotency key per tenant. |

## 2. Objects added

- **On `ztna_decisions`:**
  - Unique key `ux_ztna_decisions_tenant_id (tenant_id, id)`, used as the parent key for composite foreign keys.
  - Indexes:
    - `idx_ztna_decisions_keyset (tenant_id, evaluated_at DESC, id DESC)`;
    - `_outcome`, `_app`, `_subject` and `_policy`, each on `(tenant_id, X, evaluated_at DESC)`;
    - `_agg (tenant_id, evaluated_at, decision, matched_policy_id, application_id)`;
    - `_risk (tenant_id, evaluated_at, di_identity_risk_level)`.
  - VIRTUAL generated column `di_identity_risk_level`, taken from `record_json` (schema v2 only).
  - Triggers `trg_ztna_decisions_no_update` and `trg_ztna_decisions_no_delete`.
- **`ztna_decision_explanations`:**
  - Columns: `id`, `tenant_id`, `decision_id`, `schema_version`, `template_version`, `evaluator_version`, `status` CHECK(BUILT|FAILED), `explanation_json`, `error_code`, `decision_digest`, `explanation_digest`, `ledger_record_id`, `ledger_integrity_hash`, `decision_evaluated_at`, `created_at`.
  - UNIQUE(`tenant_id`, `decision_id`, `template_version`, `status`).
  - FK(`tenant_id`, `decision_id`) → `ztna_decisions`(`tenant_id`, `id`).
  - Indexes `_decision` and `_coverage`; append-only triggers.
- **`ztna_decision_reasons`:**
  - PK(`tenant_id`, `decision_id`, `seq`), plus `code`, `outcome` and `evaluated_at`.
  - Composite FK; indexes `_code` and `_agg`; append-only triggers.
- **`ztna_decision_replays`:**
  - Columns: `id`, `tenant_id`, `decision_id`, `mode`, `result` CHECK(MATCH|MISMATCH|NOT_REPLAYABLE), `reason_code`, `record_json`, `idempotency_key`, `requested_by`, `evaluator_version`, `ledger_record_id`, `created_at`.
  - UNIQUE(`tenant_id`, `idempotency_key`); composite FK; append-only triggers.

Foreign keys are enforced because `sqliteManager` sets `PRAGMA foreign_keys = ON` per connection. This was verified by test: a child row that references another tenant's decision is rejected.

## 3. Versioning

The following are versioned:

- the decision record schema (`recordSchemaVersion` = 2);
- `explanation.schemaVersion` = 1;
- `template_version` = `ztna-explain-tpl/1`;
- the reason registry `ztna-reasons/1`;
- the evaluator (`engineVersion` = `skanda-pdp-2.0.0`);
- the combining algorithm identifier `MOST_RESTRICTIVE(BASELINE, POLICY[DENY_OVERRIDES|FIRST_APPLICABLE])/v1`;
- the persistence schema version (`DECISION_INTELLIGENCE_SCHEMA_VERSION` = 1).

Correlation: each decision's `correlationId` is propagated into the explanation, the ledger entry, the timeline and the replay ledger entry.

## 4. Field classification and protection

| Field | Class | Protection actually in place |
|:--|:--|:--|
| `subject_user_id`, `device_id`, `ownerUserId`, `application_id` | Identifier (personal-data reference) | Tenant scoping, and authorization on read. No encryption: the platform provides none for these columns, and none is claimed. |
| `inputSnapshot.identity.groups`, risk level and score, account status | Identity attributes | Same as above. E-mail is not copied into the snapshot (test-verified). |
| `network.sourceIp`, `country` | Network identifier | Stored only because the platform already stored them (`request` / `evaluatedContext`). Masked to /16 in the evidence API. |
| Trace `detail` strings | Evaluation evidence | Sanitised on output, never rendered as markup. |
| Tokens, credentials, session material | — | Never stored. Verified by a canary test and a token-pattern scan. |

The existing `evaluatedContext.identity.email` field (from before item 7) remains in `record_json`. Item 7 APIs never return it (verified by test); finding Z7-F-09 covers the legacy route that still does.

## 5. Immutability and tamper evidence

- No application path updates or deletes decision, explanation, reason or replay rows.
- Triggers reject UPDATE and DELETE (test-verified).
- **This is not absolute immutability.** A party with direct database access can drop the triggers. Tamper evidence comes from the existing durable ledger (ADR-008): each explanation's ledger entry binds `sha256(record_json)` (the decision digest) and the explanation digest, and the chain verifies before and after (test-verified). The ledger code is unmodified.

## 6. Retention and erasure (open owner decision)

The decision facts reference people only by identifier. Pseudonymisation would require a mapping table or a re-keying strategy, because the append-only triggers block in-place changes. The owner must decide:

- the retention period for decisions, snapshots, explanations, replays and ledger entries;
- the erasure method.

The ledger digest binds the original row, so any rewrite would show up as tamper evidence by design.

## 7. Rehearsal (disposable database)

`tests/ztna-decision-schema.test.ts` (9 tests) covers:

- the path override;
- failure atomicity (a forced mid-migration failure leaves no partial schema);
- apply and idempotent re-apply;
- composite foreign keys;
- CHECK and UNIQUE constraints;
- append-only triggers on all four tables;
- query plans;
- rollback that restores the pre-migration schema exactly (`sqlite_master` and `table_xinfo`), with `ztna_decisions` rows untouched, followed by a successful re-apply.
