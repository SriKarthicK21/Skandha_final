# Observability and Security Operations: ZTNA Item 7 (Phase 5)

- **Status:** existing facilities validated; no new dependency or infrastructure was added (none approved); alerts are a **design**.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. What exists and was validated (LOCAL)

| Signal | Mechanism | Evidence |
|:--|:--|:--|
| Correlation identifiers | `X-Correlation-Id` on all 11 item-7 routes (validated inbound echoed; otherwise generated), carried into evidence-read ledger records. Decision records carry `correlationId`. | `ztna-decision-api-hardening` 7/7 |
| Decisions and policy evaluation | `ztna_decisions` (append-only) with `evaluationLatencyMs`, reason codes and trace; analytics aggregates | Item 7 suites |
| Authorization failures | 401/403 responses with codes; **not counted or logged** as security events | — |
| Ledger integrity | `verifyAuditChainIntegrity()`; append-only triggers | Every concurrency run verified |
| Worker processing | Explanation status (BUILT / FAILED / PENDING) and coverage metric in analytics. Transient lock errors stay PENDING (Z7P-F-11 fix). | Analytics, integrity suites |
| Sensitive access | `ZTNA_DECISION_EVIDENCE_READ` ledger record per evidence read (identifiers only) | api-hardening |
| Webhook failures | Rejection codes in responses; not counted | — |
| Device posture | Recorded in the decision trace and snapshot; no telemetry stream | — |

**Logging canaries (VERIFIED_BY_EXECUTION):**

- secret-like identity attributes never appear in explanation, timeline, evidence, explorer or logs (decision intelligence suite);
- no webhook or JWT secret, signature or subject appears in the server log (webhook end-to-end runs);
- viewer responses contain no e-mail address or IP (privacy suite).

**Gaps:**

- There is no structured logger or metrics facility in the repository; logging is `console.*`.
- There is no metrics endpoint.
- Health and readiness endpoints would need `server.ts`, which is contested.

## 2. Alert rules (design for a future SIEM; not implemented, because no alerting mechanism exists)

**Event schema (proposal):** `{ ts, tenantRef (opaque), eventType, severity, correlationId, actorRef (opaque), objectRef, outcome, reasonCode, count, windowSeconds }`. No e-mail address, IP, token, signature or payload.

| Rule | Signal | Threshold / window | Severity | Runbook |
|:--|:--|:--|:--|:--|
| Ledger chain broken | `verifyAuditChainIntegrity().valid = false` | Any, checked every 15 min | Critical | Freeze writes; preserve the database file; compare `brokenAt` against backup; incident |
| Duplicate ledger entries per logical key | SQL in `ledger-concurrency-remediation.md` §7 | > 0 per hour | High | Check for a second sweeping process (`SKANDA_ZTNA_JOBS`); confirm the platform hook is deployed |
| Explanation backlog | PENDING count, or oldest pending age | > 1,000, or > 15 min | Medium | Check the job runner, lock contention and FAILED codes |
| Explanation failures | FAILED rows per template version | > 1% of builds per hour | Medium | Inspect `error_code`; reason-registry drift |
| Webhook verification failures | 401 `WEBHOOK_SIGNATURE_INVALID` / `TIMESTAMP_INVALID` per source | > 20 in 5 min | High | Sender clock skew vs attack; rotate the secret |
| Cross-tenant probing | 404 on `:id` routes per principal | > 50 in 5 min | High | Correlate with the token subject; suspend if malicious |
| Authorization denials | 403 per principal | > 30 in 5 min | Medium | Role misconfiguration vs probing |
| Replay mismatches | MISMATCH replays | Any | High | Evaluator drift investigation |
| Evidence-read volume | `ZTNA_DECISION_EVIDENCE_READ` per actor | > 200 per hour | Medium | Data-access review |
| Durable audit write failure | `health().durableWriteFailures` increase | > 0 | Critical | The audit fell back to memory (Z7P-F-16); storage incident |

**Identity-level alerts** (cross-tenant probing, denials, evidence reads) process personal data. The purpose is security monitoring; fields are minimised to opaque references; **retention is left to the owner's open retention decision** (no decision supplied). Anomaly detection beyond these rules is a proposal only.
