# SKANDA AI GUARDIAN — 06 API Contracts (Gate 2, design only)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposed.** Design artefact only. No route, handler or middleware was written. |
| Base path | `/api/ai-guardian/v1` |
| Tenant source | **Verified token only** (`req.tenantContext.tenantId`) for all human endpoints; **integration credential only** for ingestion and the OpenAI-compatible gateway. Never from body, query or header. |
| Evidence convention | `path/file.ts:line` for existing code. **"Not found in repository"** = searched and absent. |
| Related | `05-data-model.md` (tables), `04-threat-model.md` (threat IDs), `07-test-plan.md` (test IDs) |

---

## 1. Cross-cutting contract

### 1.1 Authentication and tenant resolution

| Caller | Mechanism | Tenant determination |
|---|---|---|
| Human user (console) | Existing session token → `authenticateTenant` router middleware, exactly as `server/iso42001Routes.ts:16-17` | `req.tenantContext.tenantId`, fail-closed: missing → `401 AUTH_TENANT_MISSING` (`:23-29`) |
| Integration (ingest, OpenAI-compatible) | Per-integration credential: `X-AIG-Key-Id` + `X-AIG-Signature` (HMAC-SHA256), ADR-004 | The `aig_integration_keys` row resolved from `X-AIG-Key-Id`; its `tenant_id` **is** the tenant |
| Enforcement point (internal, Gate 4) | In-process call from `executeGeminiWithFallback` (`server.ts:537-640`), tenant already resolved for that call | Passed as a function argument from the caller's token context, not from a header |

Rules enforced for every endpoint:

1. A body or query field named `tenantId` is **rejected** with `403 TENANT_MISMATCH` (and audited) when it differs from the resolved tenant; when identical it is ignored, not trusted. Same rule already adopted for the 13 legacy routers (`docs/skanda-2.0/10-api-impact-assessment.md:20-34`, `server/lib/requestIdentity.ts:17-22`).
2. Another tenant's object id returns `404 NOT_FOUND`, never `403`, so existence is not disclosed (threat T-33).
3. Every response is `Cache-Control: private, no-store`.
4. No endpoint accepts a platform-admin scope for tenant prompt metadata. A platform admin without a tenant token gets `403 PLATFORM_ADMIN_SCOPE_DENIED`.

### 1.2 Permissions

The nine permissions below are the approved set for Gate 3e (P6 §7). They are added to the central registry `server/rbac/permissions.ts:20` and enforced with the existing `requirePermission` shape (`server/iso42001Routes.ts:44-58`). Default deny.

| Permission | Grants | Second person required |
|---|---|---|
| `ai_guardian.read` | View registry, policies, events, coverage, own-tenant aggregates | no |
| `ai_guardian.policy.manage` | Create/edit policies, versions, rules, detectors, registry entries | no (drafts only) |
| `ai_guardian.policy.approve` | Publish a policy version; approve a registry application | **yes** — approver ≠ author |
| `ai_guardian.investigate` | Open event detail, run simulations against stored events, create incidents | no |
| `ai_guardian.reveal` | Request an unmasking | no |
| `ai_guardian.reveal.approve` | Approve/deny an unmasking request | **yes** — approver ≠ requester |
| `ai_guardian.capture.manage` | Change content-capture settings (default OFF), enable an LLM classifier | no (but recorded as a high-risk change) |
| `ai_guardian.integration.manage` | Register integrations, rotate/retire signing keys, run health checks | no |
| `ai_guardian.access_log.review` | Read the access log of who viewed which events (investigator oversight) | no |

`ai_guardian.read` is implied by every other `ai_guardian.*` permission.

### 1.3 Error envelope and codes

Every error response:

```json
{ "success": false, "error": "<human message>", "code": "<CODE>", "requestId": "<uuid>" }
```

| Code | HTTP | Meaning |
|---|---|---|
| `AUTH_TENANT_MISSING` | 401 | Verified token present but no tenant claim |
| `UNAUTHENTICATED` | 401 | No/invalid session token |
| `INTEGRATION_AUTH_INVALID` | 401 | Unknown, disabled or retired `X-AIG-Key-Id`, or bad signature |
| `INSUFFICIENT_PERMISSIONS` | 403 | Missing `ai_guardian.*` permission |
| `TENANT_MISMATCH` | 403 | Client-supplied tenant differs from the resolved tenant (audited) |
| `PLATFORM_ADMIN_SCOPE_DENIED` | 403 | Platform admin without tenant scope |
| `SECOND_PERSON_REQUIRED` | 403 | Approver is the requester/author |
| `VALIDATION_ERROR` | 400 | Schema violation (details in `fields`) |
| `NOT_FOUND` | 404 | Absent **or** belongs to another tenant |
| `CONFLICT` | 409 | Illegal state transition (e.g. publishing a superseded version) |
| `PAYLOAD_TOO_LARGE` | 413 | Event above the size cap |
| `UNPROCESSABLE_EVENT` | 422 | Accepted shape but semantically invalid (unknown event type) |
| `RATE_LIMITED` | 429 | Limit exceeded; `Retry-After` set |
| `NOT_IMPLEMENTED` | 501 | Adapter capability genuinely absent — returned honestly, never faked |
| `KMS_UNAVAILABLE` | 503 | Secret store unreachable; fail closed |
| `PERSISTENCE_UNAVAILABLE` | 503 | Durable store unavailable; writes fail closed |
| `DECISION_TIMEOUT` | 504 | Decision API exceeded its budget; the **policy's** fail mode decides the outcome |
| `LEGAL_HOLD_BLOCKS_ACTION` | 409 | Deletion/erasure blocked by legal hold |

### 1.4 Idempotency, pagination, ordering

- **Idempotency**: every `POST` that creates a resource accepts `Idempotency-Key` (1–200 chars). Duplicate → the original response, `200` with `duplicate: true`.
- **Pagination**: `?limit=` (1–200, default 50) + `?cursor=` opaque. Response `{ items, nextCursor, total? }` where `total` is omitted for large tables and never computed cross-tenant.
- **Ordering**: `occurred_at DESC` for events, `updated_at DESC` for configuration.
- **No cross-tenant aggregate is ever returned**, not even as a total.

### 1.5 Audit action for every endpoint, including reads

Every one of the 45 endpoints in §2 declares an audit action; none is left as a dash. Read actions (`aig.*.listed`, `aig.*.viewed`) are recorded with `severity: LOW` and retention class `RC1_EVENT_90D`, so the ledger stays proportionate while investigator behaviour is still accountable (threat T-37, test `PRIV-07`). Sensitive reads are recorded individually rather than sampled: `GET /events/{id}` (`aig.event.viewed`), `GET /access-log` (`aig.access_log.reviewed`), `GET /reveal-requests/{id}/value` (`aig.reveal.consumed`), policy simulation (`aig.policy.simulated`) and evidence generation (`aig.policy.evidence.generated`).

Denials that matter are audited too (marked † where listed): `TENANT_MISMATCH`, `SECOND_PERSON_REQUIRED`, `INTEGRATION_AUTH_INVALID` and `PLATFORM_ADMIN_SCOPE_DENIED`.

---

## 2. Endpoint catalogue

`P` = permission. Rate limits are per tenant per minute unless stated. "Audit action" is the `EnterpriseAuditService` → `DurableAuditLedger` action recorded on success (and on denial where marked †).

### 2.1 Overview and coverage

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 1 | GET | `/overview` | `ai_guardian.read` | — | `{coverage: CoverageSnapshot \| null, counts: {...}, scope: string[], gaps: string[], generatedAt}` — **`counts` computed from stored records; when there are none, `coverage: null` and `reason: "NO_DATA"`** | 120 | `aig.overview.viewed` |
| 2 | GET | `/coverage?window=7d\|30d\|90d` | `ai_guardian.read` | — | `{snapshots: CoverageSnapshot[], scope: string[], gaps: string[], computedFrom: "aig_events"}` | 60 | `aig.coverage.viewed` |
| 3 | GET | `/access-log?from=&to=` | `ai_guardian.access_log.review` | — | `{items: [{actorEmail, action, resourceId, at}]}` | 60 | `aig.access_log.reviewed` |

`CoverageSnapshot` (from `aig_coverage`): `{snapshotAt, windowStart, windowEnd, eventsTotal, eventsCovered, decisionsTotal, confirmedTotal, unconfirmedTotal, failedTotal, notEnforceableTotal, coverageScope: string[], gaps: string[]}`. Every rendering must show `coverageScope`; per Standing Rule 8 no number is displayed without it.

### 2.2 AI Application Registry

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 4 | GET | `/applications?status=&category=&q=` | `ai_guardian.read` | — | `{items: AiApplication[]}` | 120 | `aig.applications.listed` |
| 5 | POST | `/applications` | `ai_guardian.policy.manage` | `AiApplicationInput` | `201 {application}` | 30 | `aig.application.created` |
| 6 | GET | `/applications/{id}` | `ai_guardian.read` | — | `{application}` | 120 | `aig.application.viewed` |
| 7 | PATCH | `/applications/{id}` | `ai_guardian.policy.manage` | partial `AiApplicationInput` | `{application}` | 30 | `aig.application.updated` |
| 8 | POST | `/applications/{id}/approval` | `ai_guardian.policy.approve` | `{decision: "APPROVE"\|"REJECT", note}` | `{application}` — `SECOND_PERSON_REQUIRED` if actor created it | 10 | `aig.application.approved` / `.rejected` |
| 9 | GET | `/applications/discovered` | `ai_guardian.read` | — | `{items}` where `approval_status = DISCOVERED_UNCLASSIFIED` | 60 | `aig.applications.discovered.listed` |

`AiApplicationInput`: `{name, version?, category, riskTier, lifecycleStage, ownerDepartment, technicalLead?, businessOwnerEmail?, externalProvider?, identifiers: string[], permittedClassifications: string[], dataHandling: [{attribute, value, source, observedAt}], deploymentDate?, aisiaRef?}`. `approval_status` is **server-controlled**: creation always yields `DISCOVERED_UNCLASSIFIED` or `PENDING_REVIEW`; a client cannot set `APPROVED` (threat T-18).

### 2.3 Policies, versions, rules, simulation

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 10 | GET | `/policies` | `ai_guardian.read` | — | `{items: Policy[]}` | 120 | `aig.policies.listed` |
| 11 | POST | `/policies` | `ai_guardian.policy.manage` | `{name, description?, policyType, defaultAction, failMode}` | `201 {policy}` | 20 | `aig.policy.created` |
| 12 | GET | `/policies/{id}` | `ai_guardian.read` | — | `{policy, versions: [{id, versionNumber, state, publishedAt}], rules: Rule[]}` | 120 | `aig.policy.viewed` |
| 13 | POST | `/policies/{id}/versions` | `ai_guardian.policy.manage` | `{rules: RuleInput[]}` | `201 {version}` (state `DRAFT`, `rulesDigest` computed) | 20 | `aig.policy.version.created` |
| 14 | POST | `/policies/{id}/versions/{versionId}/submit` | `ai_guardian.policy.manage` | `{note?}` | `{version}` state `PENDING_APPROVAL` | 20 | `aig.policy.version.submitted` |
| 15 | POST | `/policies/{id}/versions/{versionId}/publish` | `ai_guardian.policy.approve` | `{note}` | `{version}` state `PUBLISHED`, previous version `SUPERSEDED`; `SECOND_PERSON_REQUIRED` if actor is the author | 10 | `aig.policy.version.published` |
| 16 | POST | `/policies/{id}/simulate` | `ai_guardian.investigate` | `{versionId?, window: {from,to}, limit?}` — **no payload field: simulation runs against stored events only** | `{wouldMatch: [{eventId, action, matchedRuleIds}], summary: {evaluated, wouldBlock, wouldRedact, wouldCoach, wouldAllow}}` | 10 | `aig.policy.simulated` |
| 17 | GET | `/policies/{id}/versions/{versionId}/evidence` | `ai_guardian.read` | — | `{digest, canonicalJson, generatedAt}` — SHA-256 over the version for evidence artefacts | 30 | `aig.policy.evidence.generated` |
| 18 | GET | `/detectors` / `PATCH /detectors/{id}` | `ai_guardian.read` / `ai_guardian.policy.manage` | `{isEnabled}` | `{detectors}` | 60 / 20 | `aig.detector.updated` |

`RuleInput`: `{priority, effect: "ALLOW"|"COACH"|"REDACT"|"BLOCK"|"REQUIRE_JUSTIFICATION", name, matchClassifications: string[], matchMinConfidence?, matchMinCount?, conditions: {department?, role?, deviceManaged?, purpose?, applicationId?, detectorIds?}, conditionAttributeMaxAgeSeconds?, onMatchReason, exceptionAllowed}`.

Validation rules: `onMatchReason` ≤ 500 chars and **must not contain a `{{value}}`-style placeholder** (threat T-04). A rule with `effect: "BLOCK"` requires `failMode` to be set explicitly on the policy at publish time. Publish requires `ai_guardian.policy.approve` **and** a different actor from the version author.

### 2.4 Events

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 19 | GET | `/events?from=&to=&applicationId=&labels=&result=&limit=&cursor=` | `ai_guardian.read` | — | `{items: EventSummary[]}` — **no content field exists**; `redactedSnippet` only when the caller also holds `ai_guardian.investigate` | 120 | `aig.events.listed` |
| 20 | GET | `/events/{id}` | `ai_guardian.investigate` | — | `{event: EventDetail}` incl. `labels`, `decisionTrace`, `enforcementResult`; `subjectUserRef` stays hashed | 120 | `aig.event.viewed` |
| 21 | POST | `/events/{id}/hold` | `ai_guardian.investigate` | `{legalHold: boolean, reason}` | `{event}` | 20 | `aig.event.legal_hold.set` |

`EventSummary`: `{id, occurredAt, applicationId, applicationName, direction, channel, matchCount, labels: [{label, confidence, matchCount}], result, subjectDepartment}`. `EventDetail` adds `{decisionTrace, policyId, policyVersionId, enforcementResult, attributeSource, attributeObservedAt, normalisationApplied, detectorSetVersion, redactedSnippet?}`.

### 2.5 Enforcement results

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 22 | GET | `/enforcement-results?result=&from=&to=` | `ai_guardian.read` | — | `{items: EnforcementResult[]}` | 120 | `aig.enforcement_results.listed` |
| 23 | POST | `/enforcement-results/{id}/confirm` | `ai_guardian.integration.manage` | `{observedBy: "GATEWAY"\|"PROVIDER", evidence: {observedAt, gatewayRequestId?, providerCallMade}}` | `{result}` — transitions `ENFORCEMENT_REQUESTED_UNCONFIRMED` → `CONFIRMED_*` **only** when the gateway's own record agrees; otherwise stays unconfirmed with reason | 60 | `aig.enforcement.confirmed` / `.confirmation_rejected` |
| 24 | POST | `/enforcement-results/{id}/reconcile` | `ai_guardian.integration.manage` | — | `{result, drift}` — follow-up read; no connection/adapter → `NOT_ENFORCEABLE_MONITOR_ONLY` with reason | 30 | `aig.enforcement.reconciled` |

Response vocabulary is closed (Standing Rule 7): `CONFIRMED_BLOCKED`, `CONFIRMED_REDACTED`, `CONFIRMED_ALLOWED`, `CONFIRMED_COACHED`, `ENFORCEMENT_REQUESTED_UNCONFIRMED`, `ENFORCEMENT_FAILED`, `NOT_ENFORCEABLE_MONITOR_ONLY`.

### 2.6 Exceptions

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 25 | GET | `/exceptions?status=` | `ai_guardian.read` | — | `{items}` | 120 | `aig.exceptions.listed` |
| 26 | POST | `/exceptions` | `ai_guardian.investigate` | `{policyId, ruleId?, applicationId?, subjectUserRef?, justification, validUntil}` (≤ 90 days) | `201 {exception}` status `PENDING` | 20 | `aig.exception.requested` |
| 27 | POST | `/exceptions/{id}/decision` | `ai_guardian.policy.approve` | `{decision: "APPROVE"\|"REJECT", note}` | `{exception}`; requester cannot decide | 20 | `aig.exception.approved` / `.rejected` |
| 28 | POST | `/exceptions/{id}/revoke` | `ai_guardian.policy.approve` | `{reason}` | `{exception}` status `REVOKED` | 20 | `aig.exception.revoked` |

AI may draft a justification for a human to edit; it may never submit or approve one (Standing Rule 10). The API rejects an exception whose `justification` carries `generated: true` provenance without human confirmation.

### 2.7 Reveal requests (two-person)

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 29 | GET | `/reveal-requests?status=` | `ai_guardian.read` | — | `{items}` (no revealed values, ever) | 120 | `aig.reveal_requests.listed` |
| 30 | POST | `/reveal-requests` | `ai_guardian.reveal` | `{eventId, field, reasonCode, reasonText}` | `201 {revealRequest}` status `PENDING` | 10 | `aig.reveal.requested` |
| 31 | POST | `/reveal-requests/{id}/decision` | `ai_guardian.reveal.approve` | `{decision: "APPROVE"\|"REJECT", note}` | `{revealRequest, grant?: {expiresAt}}`; requester cannot decide (`SECOND_PERSON_REQUIRED`) | 10 | `aig.reveal.approved` / `.rejected` |
| 32 | GET | `/reveal-requests/{id}/value` | `ai_guardian.reveal` | — | `{value}` **only** while approved and unexpired; response is never cached, never logged, and records `revealed_value_digest` | 10 | `aig.reveal.consumed` |

### 2.8 Integrations and keys

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 33 | GET | `/integrations` | `ai_guardian.read` | — | `{items}` incl. `capabilities`, `coverageScope`, `lastHealthStatus` — **no key material** | 120 | `aig.integrations.listed` |
| 34 | POST | `/integrations` | `ai_guardian.integration.manage` | `{kind, name, config, capabilities}` | `201 {integration, key: {keyId, secret}}` — **the secret is returned exactly once, never again** | 10 | `aig.integration.created` |
| 35 | PATCH | `/integrations/{id}` | `ai_guardian.integration.manage` | `{name?, status?, config?, capabilities?}` | `{integration}` | 20 | `aig.integration.updated` |
| 36 | POST | `/integrations/{id}/keys` | `ai_guardian.integration.manage` | `{activateImmediately?: boolean}` | `201 {key: {keyId, secret, state}}`; at most two `ACTIVE` keys | 10 | `aig.integration.key.rotated` |
| 37 | POST | `/integrations/{id}/keys/{keyId}/retire` | `ai_guardian.integration.manage` | `{reason}` | `{key: {keyId, state: "RETIRED"}}` | 10 | `aig.integration.key.retired` |
| 38 | GET | `/integrations/{id}/health` | `ai_guardian.read` | — | `{status, checkedAt, detail}`; unimplemented capabilities → `{capability: "NOT_IMPLEMENTED"}` | 60 | `aig.integration.health.viewed` |
| 39 | POST | `/integrations/{id}/health` | `ai_guardian.integration.manage` | — | same, actively probed | 30 | `aig.integration.health.checked` |

Key lifecycle: `PENDING_ACTIVATION` → `ACTIVE` (≤ 2) → `RETIRED`. Overlap exists so a sender can move to a new key without downtime; `retire` immediately stops accepting the key for verification (ADR-004).

### 2.9 Control mappings (ISO 42001 traceability)

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 40 | GET | `/control-mappings?controlCode=&status=` | `ai_guardian.read` | — | `{items, masterDataSource: "src/data/iso42001MasterData.ts", masterDataVersion}` | 120 | `aig.control_mappings.listed` |
| 41 | POST | `/control-mappings` | `ai_guardian.policy.manage` | `{controlCode, subjectType, subjectId?, mappingNote?}` | `201 {mapping}` — `status` **forced** to `PROPOSED_REQUIRES_GRC_REVIEW` | 20 | `aig.control_mapping.proposed` |
| 42 | POST | `/control-mappings/{id}/review` | `ai_guardian.policy.approve` | `{decision: "CONFIRM"\|"REJECT", reviewerName, note}` | `{mapping}`; `reviewerName` required for `CONFIRMED_BY_REVIEWER` | 10 | `aig.control_mapping.reviewed` |

`controlCode` must exist in `src/data/iso42001MasterData.ts` (38 codes, `:304`–`:896`). Unknown code → `400 VALIDATION_ERROR` with `fields.controlCode: "NOT_IN_MASTER_DATA"`. No response field may state or imply conformity.

### 2.10 Flags and transparency

| # | Method | Path | P | Request | Response | Rate | Audit action |
|---|---|---|---|---|---|---|---|
| 43 | GET | `/flags` | `ai_guardian.read` | — | `{flags}` (defaults all false when no row) | 60 | `aig.flags.viewed` |
| 44 | PUT | `/flags` | `ai_guardian.policy.manage` | closed key set, booleans only | `{flags}`; unknown key or wrong type → `400` | 10 | `aig.flags.updated` |
| 45 | GET | `/transparency/me` | `ai_guardian.read` (self-scope: any authenticated user) | — | `{monitored: boolean, categories: string[], integrations: [{name, scope}], lastEventAt?, policySummary: string, contactUrl}` — **no event content, no per-event list** | 30 | `aig.transparency.self_viewed` |

`/transparency/me` is the employee transparency surface required by the privacy rule: it says what is monitored and by which channel, and shows the employee their own last-event timestamp only, never the events.

---

## 3. Decision API (for enforcement points)

### 3.1 Purpose

One deterministic call every PEP uses to obtain an enforcement decision before doing the thing. Gate 4 wraps `executeGeminiWithFallback` (`server.ts:537-640`) and the `/api/ai/*` handlers with it.

### 3.2 Contract

```
POST /api/ai-guardian/v1/decisions
Auth: internal (in-process at Gate 4); per-integration credential when called over HTTP
```

Request:

```json
{
  "integrationId": "aiginteg_gateway_skanda",
  "applicationId": "aigapp_copilot",
  "direction": "PROMPT",
  "channel": "GATEWAY",
  "subject": { "userId": "u-1234", "department": "Finance", "role": "GRC_ANALYST",
               "deviceManaged": true, "purposeCode": "AUDIT_PREP" },
  "content": { "text": "<the prompt>", "bytes": 2048 },
  "attributes": { "source": "ztna_identity_links", "observedAt": "2026-11-13T09:14:02Z" },
  "requestId": "req_9f2c..."
}
```

`content.text` is **transient input only**. It is classified in memory and never persisted; the response contains no echo of it.

Response `200` (within budget):

```json
{
  "success": true,
  "decisionId": "aigdec_01J...",
  "action": "REDACT",
  "labels": [{ "label": "PII_EMAIL", "detector": "pii.email", "confidence": 0.99, "matchCount": 2 }],
  "matchedRules": [{ "ruleId": "aigrule_...", "policyVersionId": "aigpv_...", "effect": "REDACT" }],
  "redactedText": "<prompt with matched values replaced>",
  "coaching": { "ruleName": "Customer email addresses leave the tenant", "message": "...", "nextSteps": ["request_exception"], "contactUrl": "/help/ai-guardian" },
  "failMode": "FAIL_OPEN_AND_LOG",
  "trace": [{ "step": "attribute_lookup", "outcome": "PASS", "source": "ztna_identity_links", "observedAt": "..." }],
  "latencyMs": 62
}
```

Response `200` when the budget is exceeded or attributes are unavailable:

```json
{ "success": true, "decisionId": "aigdec_...", "action": "ALLOW",
  "degraded": true, "degradedReason": "DECISION_TIMEOUT",
  "failMode": "FAIL_OPEN_AND_LOG", "latencyMs": 151 }
```

`degraded: true` is mandatory whenever the decision was produced by the fail mode rather than a completed evaluation. The enforcement result for a degraded decision is `ENFORCEMENT_REQUESTED_UNCONFIRMED` or `NOT_ENFORCEABLE_MONITOR_ONLY` — never `CONFIRMED_*`. For a `FAIL_CLOSED` policy, a timeout yields `action: "BLOCK"` **and still** `degraded: true`.

### 3.3 Latency budget

| Stage | Budget (p95) | Mechanism |
|---|---|---|
| Authentication + tenant resolution | 5 ms | token already verified by middleware |
| Attribute resolution | 25 ms | bounded TTL cache over `ztna_identity_links`; miss beyond budget → fail mode |
| Normalisation + deterministic detectors | 60 ms | no network; per-detector timeout; input length cap |
| Policy evaluation | 10 ms | in-memory rules for the pinned policy version |
| Persistence (event + result) | 40 ms | single round trip inside one tenant transaction |
| Headroom | 10 ms | |
| **Total (p95)** | **< 150 ms** | measured locally and reported at Gate 3e/4; a measured breach is reported as a breach, not rounded away |

Advisory LLM classification is **never** in this path. If a tenant enables it, it runs asynchronously on the stored event and may only raise the recorded risk, never change the inline action for that request (ADR-008).

### 3.4 Fail mode

Per policy (`aig_policies.fail_mode`), default per D5:

| Policy state | Default `fail_mode` | Behaviour on timeout / attribute failure |
|---|---|---|
| `default_action` in {`ALLOW`,`MONITOR`,`COACH`} | `FAIL_OPEN_AND_LOG` | Allow, mark `degraded`, record `ENFORCEMENT_REQUESTED_UNCONFIRMED` or `NOT_ENFORCEABLE_MONITOR_ONLY`, alert |
| `default_action` = `BLOCK` (explicitly opted in) | `FAIL_CLOSED` | Block, `CONFIRMED_BLOCKED` only if the block actually happened before the provider call; otherwise `ENFORCEMENT_FAILED` with reason |

Changing a policy's `fail_mode` is a policy change: versioned, approved by a second person, audited.

### 3.5 Coaching contract (no sensitive values)

`coaching` may contain: rule name, classification **label**, match **count**, how to proceed, a link. It must not contain the matched value, the surrounding text, the employee's name, or a hash of the value. A UI must render the label and count only; the redacted snippet, when shown, comes from `aig_events.redacted_snippet` and requires `ai_guardian.investigate`.

### 3.6 Confirmation semantics

A result may be `CONFIRMED_*` only when all of the following hold, and the database enforces the last two (`05-data-model.md` §3.7):

1. The action was applied by the gateway **before** the provider call (redaction rewrote the outbound payload; block prevented it; coach was shown; allow required no action).
2. `confirmation_method` is set.
3. `confirmed_at` is set.

If the gateway cannot prove (1), the result is `ENFORCEMENT_FAILED` with `failure_reason`. There is no code path that infers confirmation from a request having been sent.

---

## 4. OpenAI-compatible endpoint (Gate 4, D8)

```
POST /api/ai-guardian/v1/chat/completions
Auth: per-integration credential (X-AIG-Key-Id + X-AIG-Signature), NOT a user session
```

Request: OpenAI Chat Completions shape — `{model, messages: [{role, content}], temperature?, max_tokens?, stream?}`. Additional allowed field: `user` (opaque subject ref; hashed before storage). Unknown fields are dropped, and a `tenant`/`tenantId` field is rejected with `403 TENANT_MISMATCH` (T-03).

Behaviour: classify all `messages` (concatenated for classification, individually for redaction) → decide → enforce → call provider → classify the response → record. Coverage statement returned in headers and in `/overview`:

```
X-AIG-Coverage: gateway-routed-only
X-AIG-Decision-Id: aigdec_...
```

`stream: true` is supported only when no rule with `effect: BLOCK` matches on the prompt; a blocked stream returns a non-streaming `403`-style body:

```json
{ "error": { "type": "ai_guardian_blocked", "code": "CONFIRMED_BLOCKED", "decisionId": "aigdec_...",
             "message": "This request was blocked by policy '<rule name>'. Request an exception or rephrase." } }
```

Notes:

- Only gateway-routed traffic is covered. Direct provider consoles, unmanaged devices and any tool not pointed at this endpoint are **not** covered and must be shown as gaps in `/coverage` (Standing Rule 8).
- Model allow-list is server-side; a client cannot name an arbitrary upstream model.
- The upstream API key lives in the server environment, never in the response.

---

## 5. Ingestion contract (signed)

```
POST /api/ai-guardian/v1/events/ingest
Auth: X-AIG-Key-Id + X-AIG-Timestamp + X-AIG-Idempotency-Key + X-AIG-Signature
```

Signature is HMAC-SHA256 over `` `${timestamp}.${idempotencyKey}.${body}` `` — the exact construction already used and tested for ZTNA (`server/services/ztna/ZtnaSecurityEventPipeline.ts:63-65`, `:83-102`), with the same ±300 s window (`:23-24`). This verifier is **reused**, not reimplemented (Gate 3c §3).

Body (minimised by design — the sender is asked for labels, not content):

```json
{
  "eventType": "AI_PROMPT_OBSERVED",
  "occurredAt": "2026-11-13T09:20:00Z",
  "application": { "identifier": "api.openai.com" },
  "subject": { "userRef": "u-1234", "department": "Finance" },
  "content": { "sha256": "<hex>", "bytes": 2048 },
  "labels": [{ "label": "PII_EMAIL", "matchCount": 2 }],
  "redactedSnippet": "contact j***@example.com",
  "correlationId": "corr_..."
}
```

Rules:

- `content.text` is **not** an allowed field. A sender that includes it gets `400 VALIDATION_ERROR` with `fields.content: "RAW_CONTENT_NOT_ACCEPTED"` — this is the G-13 guarantee at the contract level, verified by `PRIV-02`.
- The tenant comes from the credential. A `tenantId`/`tenant` field anywhere in the body → `403 TENANT_MISMATCH`, audited (T-02).
- Duplicate `idempotencyKey` → `200 {accepted: true, duplicate: true}`, no state change (T-09).
- Size cap 256 KB (reused from `server/services/liveMonitoring/signalNormalization.ts:29`) → `413`.
- Response: `202 {accepted: true, eventId, duplicate: false, queued: true}`. Processing is asynchronous; the HTTP response contract is enqueue-and-return (G-12).

---

## 6. Endpoints deliberately **not** created

| Not created | Why | Where the need is met instead |
|---|---|---|
| `DELETE /events/{id}` | Event integrity (T-39) | Retention job only (ADR-009) |
| `PUT /events/{id}` | Same | Correction = new event; legal hold only |
| `POST /decisions/explain` with arbitrary payload | Would be a policy oracle (T-21) | `POST /policies/{id}/simulate` against stored events |
| Any endpoint returning `wrapped_key_ref` | Secret exposure | Key material is write-only; `secret` returned once at creation |
| `GET /platform/ai-guardian/*` cross-tenant view | Tenant isolation | Not permitted; `PLATFORM_ADMIN_SCOPE_DENIED` |
| An AI-driven approve/publish/close endpoint | Standing Rule 10 | Human-only transitions in §2.3, §2.6, §2.7, §2.9 |

## 7. Backward compatibility

- `/api/ai-systems`, `/api/ai-sia`, `/api/iso42001-*` keep their current contracts when the registry moves to `aig_ai_applications` at Gate 3e (Standing Rule 13). The new base path is additive.
- `POST /api/ai-guardian/v1/chat/completions` is additive; existing `/api/ai/*` routes keep working and are wrapped, not replaced (Gate 4).
- No existing route is removed or renamed by this design.
