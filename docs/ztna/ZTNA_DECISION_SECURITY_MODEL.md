# ZTNA Decision Intelligence — Security Model (P1 item 7)

This is an engineering control description backed by test evidence. It is not a security certification, a penetration test or a privacy assessment. Human security review is **PENDING**.

## Controls and evidence

| Threat | Control | Evidence (tag) |
|:--|:--|:--|
| Cross-tenant read of a decision, explanation, trace, evidence, replay or analytics | Tenant comes only from verified claims; every query is tenant-scoped; foreign IDs return the same 404 as nonexistent IDs; composite tenant FKs on child rows | HTTP security suite on every `:id` route plus the list isolation suite; the intelligence suite; the browser check (VERIFIED_BY_EXECUTION) |
| IDOR or guessing | Decision IDs are UUIDv4 (`dec-…`); authorization is enforced on every request regardless | Inspection and test |
| Missing or wrong permission | Explicit `requirePermission` per route, failing closed; for every route, a token holding all *other* ZTNA permissions gets 403 | HTTP security suite (inventory-checked) |
| Unknown or malformed role (open RBAC risk in the AI Guardian programme) | New routes check permissions, never roles; RBAC was not modified | Inspection; dependency recorded |
| Replay abuse | `ztna.policy_admin`, step-up MFA (missing `amr` / stale `auth_time` → 403 STEP_UP_REQUIRED), Idempotency-Key, 10/min rate limit, no caller inputs (400), cross-tenant 404 | Security suite and intelligence suite (HTTP replay test) |
| Replay side effects | Uses the pure `decide()` seam only; writes one replay row and one ledger entry; nothing else | Isolation test: per-table counts across all `ztna_*` tables and `platform_audit_ledger` differ only by those two rows; enforcement actions unchanged |
| Explanation contradicting the decision | Independent consistency checker before storing; a failure is stored as FAILED, never served as BUILT | Golden corpus (23), generated corpus (150) and seeded-defect discrimination (6 mutations) |
| Unverified signal shown as verified | VERIFIED requires an INTEGRATED provider (none exist); the checker flags violations | Tests: no VERIFIED signal across all corpora; MFA is UNAVAILABLE |
| Historical record tampering | No update or delete path; append-only triggers; ledger digest binding; chain verification | Schema suite (triggers), intelligence suite (ledger binding and chain valid). Limit: direct DB access can bypass triggers, so this is tamper-evident, not immutable |
| Injection or markup in user-controlled names | Template parameters sanitised (control and bidi stripped, 160-character cap); React renders text only; no `dangerouslySetInnerHTML` | Injection test (`<img onerror>`, U+202E, BEL, 400 characters) |
| Secret or PII leakage | Snapshot holds identifiers only (no e-mail, tokens or session material); evidence masks IPs to /16; list rows omit e-mail | Canary test (responses, stored explanation, snapshot, logs); token-pattern scan of the evidence folder |
| Duplicate event delivery | Idempotent consumer keyed by (tenant, decision, template, status) plus a digest check; conflict recorded | Idempotency test |
| Explanation blocking enforcement | Hook runs after recording, asynchronously and never awaited; errors are swallowed into FAILED or PENDING | Enforcement-independence test (fault injected in the store) |
| Investigation load degrading the PDP | Indexed keyset queries; covering aggregate indexes; rate limits | Query-plan tests; volume bench; cross-process contention bench: 0 busy errors (lab). Residual: Z7-F-05 |

## Webhooks (other team) — ZTNA-020 revalidation (read-only)

- The service `ZtnaWebhookVerificationService` and the WS-1 suite pass 15/15, unchanged from the baseline. The suite covers:
  - per-tenant keys
  - raw-byte HMAC
  - constant-time comparison
  - ±300 s skew
  - replay rejection
  - cross-tenant credential substitution and payload forgery rejection
  - rotation
  - revocation
  - generic 401s
- Item 7 did not modify the pipeline (asserted by test).
- **Verdict:**
  - Service level: **PASS**.
  - End-to-end wiring: **FAIL (VERIFIED_BY_INSPECTION)**. `server.ts` (contested; staged by another team) has no raw-body capture, so `ztnaRoutes` falls back to `JSON.stringify(req.body)`. The raw-byte guarantee therefore does not hold through the running app. This is reported to the owning team as Z7-F-07; it was not modified.

## Dependencies and limits

- **No provider is integrated** (identity provider, authentication context, device source, ZTNA provider, gateway are all ABSENT). Real MFA propagation is BLOCKED_ON_PROVIDER (ZTNA-011).
- **Rate limiter**: module-local and per process. No shared limiter exists.
- **Audience**: explanation detail requires `ztna.analyst` or a higher permission. Broader audiences need an owner decision. No end-user surface exists.
