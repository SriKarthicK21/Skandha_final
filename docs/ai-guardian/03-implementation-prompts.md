# SKANDA AI GUARDIAN — 03 Implementation Prompt Pack (Gates 2–6)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Purpose | Ready-to-paste prompts that close the limitations in `01-capability-assessment.md` (G-01 … G-19), in priority order |
| Use | Send **one prompt at a time**. Each one ends at an approval gate. Start each with the Standing Rules block (§0), or say "Standing Rules apply" if the session already has them. |

## Sequence at a glance

| # | Prompt | Gate | Findings closed | Changes code? |
|---|---|---|---|---|
| P0 | Approve Gate 1 and record decisions | 1 → 2 | — (decisions D1–D8) | No |
| P1 | Design pack: ADRs, threat model, data model, API contracts, test plan | 2 | Design for all findings | No |
| P2 | Truthful-reporting corrections | 3a | G-03, G-04, G-05, G-06 | Yes (small, visible) |
| P3 | Tenant-isolation foundation | 3b | G-01, G-02, G-10 (auth + cache), G-18 | Yes |
| P4 | Secrets and signed ingestion | 3c | G-08, G-09 | Yes |
| P5 | Platform plumbing: jobs, retention, notifications, CI | 3d | G-12, G-14, G-15, G-19 | Yes |
| P6 | AI Guardian core: registry, classification, policy engine, event store | 3e | G-07, G-13, G-16, G-17 (contract) | Yes (new tables) |
| P7 | First integration: SKANDA AI Gateway as the enforcement point | 4 | G-10 (enforcement) | Yes |
| P8 | Incidents, workspaces, evidence and ISO 42001 traceability | 5 | G-11, G-03 (replacement) | Yes |
| P9 | Further integrations: managed browser extension, SWG/CASB/SaaS audit | 6 | G-17 | Yes |

The order follows the agreed priorities: tenant isolation and security, then privacy, then truthful reporting, then detection, enforcement and UX. P2 comes early because it is small and removes false claims customers can see today.

---

## §0 Standing Rules (prepend to every prompt)

```text
You are the SKANDA AI GUARDIAN lead engineer. Standing rules for this prompt:

1. Priority order: tenant isolation & security → privacy & proportionality → truthful
   reporting → detection quality → enforcement reliability → user experience → delivery speed.
2. Repository first. Read before you change. Cite every claim about existing code as
   path/file.ts:line. If something is absent, write "Not found in repository".
3. Reuse, don't duplicate. Follow docs/ai-guardian/02-integration-dependency-map.md §2.
   A new database, auth system, telemetry pipeline, AI gateway, incident engine or external
   dependency needs an approved ADR in docs/ai-guardian/adr/.
4. Tenant isolation: tenant comes from the verified token only (server/lib/requestIdentity.ts),
   never from body/query/header. Every new table has tenant_id NOT NULL, composite indexes
   starting with tenant_id, and a repository guard; PostgreSQL tables also get RLS. Every
   feature ships with a two-tenant negative test (tenant B cannot read, write, infer or
   replay tenant A data). Any isolation gap is Critical and blocks the gate.
5. Privacy by design: no full prompt or file storage by default; store hashes, classification
   labels, match counts and redacted snippets only. No keystroke logging, screen capture or
   covert monitoring. No prompt content in logs. Content capture is a separate, per-tenant,
   default-OFF feature with its own approval.
6. Authorised interception only. No MITM on unmanaged devices, no credential harvesting, no
   unsanctioned TLS interception, no techniques that bypass platform security models.
7. Truthful enforcement: report only CONFIRMED_BLOCKED, CONFIRMED_REDACTED, CONFIRMED_ALLOWED,
   CONFIRMED_COACHED, ENFORCEMENT_REQUESTED_UNCONFIRMED, ENFORCEMENT_FAILED or
   NOT_ENFORCEABLE_MONITOR_ONLY. Never show "blocked" without a confirmation.
8. Truthful coverage and metrics: every number is computed from stored records, and every
   dashboard shows its coverage scope. No seeded or fallback numbers in production paths.
9. ISO 42001: map only to controlCodes in src/data/iso42001MasterData.ts. Every mapping starts
   as PROPOSED_REQUIRES_GRC_REVIEW. Never claim AI Guardian alone establishes conformity.
10. AI assists, humans decide: AI may draft or suggest; it never approves policies,
    exceptions, reveals or incident closure.
11. Stop and ask before any decision affecting data retention, employee privacy, enforcement
    defaults, schema design or a new external dependency.
12. Report real results only: paste actual command output counts. If a test is flaky or
    skipped, say so.
13. Do not delete existing tables, columns, APIs or business logic. Deprecate behind a flag
    and document instead.

Finish with the Gate report: 1 Summary · 2 What was inspected/changed (files) · 3 Reused vs
extended vs new · 4 Decisions/ADRs · 5 Coverage statement · 6 Test results (commands +
real output) · 7 Security/privacy validation · 8 Acceptance criteria Pass/Fail ·
9 Risks/assumptions/open questions · 10 Proposed next step — awaiting approval.
Then STOP.
```

---

## P0 — Approve Gate 1 and record decisions

Fill in the **Decision** column before sending. The recommended choice is listed first in each row.

```text
Standing Rules apply.

Gate 1 is APPROVED. Record the decisions below in docs/ai-guardian/00-decision-log.md
(date, decision, rationale, owner = KarthicK) and then start P1. Do not change code.

| ID | Question | Options (recommended first) | Decision |
|----|----------|-----------------------------|----------|
| D1 | System of record for AI Guardian data | (a) PostgreSQL with RLS for all AI Guardian tables; SQLite only for local tests · (b) SQLite in the ZTNA pattern now, PostgreSQL later | |
| D2 | GenAI Sentinel screen (G-03) | (a) Hide behind a demo flag now; replace in P8 · (b) Keep visible with a "Simulated demo" banner | |
| D3 | ISO 42001 red-team endpoint (G-04) | (a) Return SIMULATED / NOT_EXECUTED results and label them · (b) Disable the endpoint | |
| D4 | Incident record (G-11) | (a) One platform incident entity extending live-monitoring findings + CAPA · (b) AI Guardian-only incidents | |
| D5 | Default enforcement mode for new tenants | (a) Monitor-only + user coaching; blocking opt-in per policy · (b) Block high-severity by default | |
| D6 | Default retention for AI Guardian events | (a) 90 days metadata, 0 days content (no capture) · (b) Other: ____ | |
| D7 | KMS provider for G-09 | (a) Cloud KMS of the hosting provider (state which) · (b) HashiCorp Vault · (c) Defer; block connectors until decided | |
| D8 | First integration (Gate 4) | (a) SKANDA AI Gateway / OpenAI-compatible proxy · (b) Managed browser extension | |
```

---

## P1 — Gate 2: Design pack (no code)

```text
Standing Rules apply. Decisions D1–D8 are in docs/ai-guardian/00-decision-log.md.

Gate 2 — produce the design pack. Do NOT change production code, schemas, migrations or
configuration.

Deliverables in docs/ai-guardian/:

03-threat-model.md
  - STRIDE per trust boundary: employee device → integration → ingestion → classification →
    policy engine → enforcement point → event store → investigator UI → export.
  - Must cover: spoofed telemetry (G-08), cross-tenant read/inference (G-01/G-02), cache
    poisoning across tenants (server.ts AI cache), prompt injection against an LLM
    classifier, investigator abuse / insider threat, replay, denial of service on inline
    decisions, retention failure, key compromise (G-09).
  - Each threat: likelihood, impact, mitigation, test ID.

04-data-model.md
  - Tables (names prefixed aig_), columns, types, PK/FK, tenant_id NOT NULL, indexes,
    RLS policy text, retention class per column, and which existing entity each extends
    (per 02 §2). Minimum set: aig_ai_applications (extends AISystemRecord), aig_policies,
    aig_policy_versions, aig_policy_rules, aig_detectors, aig_events (minimised, no raw
    payload — G-13), aig_enforcement_results, aig_exceptions, aig_reveal_requests,
    aig_integrations (+ per-integration key reference, never the secret), aig_coverage,
    aig_control_mappings (status PROPOSED_REQUIRES_GRC_REVIEW by default).
  - A migration plan (forward + rollback) for D1, written but NOT applied.

05-api-contracts.md
  - Every endpoint: method, path, permission (ai_guardian.*), request/response schema,
    tenant source = token, rate limit, audit action, error codes.
  - Decision API for enforcement points: latency budget p95 < 150 ms, fail mode per policy
    (fail-open-and-log vs fail-closed) — fail mode is a per-policy setting, default per D5.

06-test-plan.md
  - Two-tenant isolation suite (every endpoint and every table), detector accuracy suite
    with labelled synthetic corpus (precision/recall targets proposed, not claimed),
    enforcement-truthfulness suite, retention suite, performance suite, privacy suite
    (no content in logs, no content columns populated when capture is OFF).

adr/ — one file per decision, status "Proposed":
  ADR-001 System of record and RLS (D1)
  ADR-002 Policy engine: reuse ZTNA PDP design, new aig_ tables (not ztna_ rows)
  ADR-003 Platform incident entity (D4)
  ADR-004 Per-integration, per-tenant signing keys and rotation (G-08)
  ADR-005 KMS / secret store (D7, G-09)
  ADR-006 Durable job runner (G-12)
  ADR-007 Notification delivery (G-14)
  ADR-008 Classification approach: deterministic detectors first; any LLM classifier is
          optional, per tenant, never trained on tenant data, no cross-tenant context
  ADR-009 Retention and deletion (D6, G-15)
  Each ADR: context with file:line evidence, options, decision, consequences, new
  dependencies with licence and justification.

Acceptance: every table has tenant_id + RLS text + retention class; every endpoint has a
permission and audit action; every threat has a test ID; no code changed
(prove with `git status --porcelain` limited to docs/).

Return the Gate 2 report and STOP.
```

---

## P2 — Gate 3a: Truthful-reporting corrections (G-03, G-04, G-05, G-06)

```text
Standing Rules apply. Gate 2 is APPROVED (ADRs as accepted in docs/ai-guardian/adr/).

Gate 3a — remove false protection claims. Smallest possible changes.

1. G-03 FEATGenAIRiskSentinel.tsx (:94-233 seeded logs, :270-320 keyword check):
   apply decision D2. No "INTERCEPTED & BLOCKED" text may appear without a confirmed
   enforcement record. Keep the component file (do not delete); gate it behind the demo flag
   used in OnboardingWizard (?demo=1 / skanda_demo_tools) and show an explicit "Simulated
   demo — no traffic is inspected" banner when shown.
2. G-04 server/iso42001Routes.ts:990-1028: apply decision D3. The response must carry
   result: "SIMULATED" | "NOT_EXECUTED" and simulated: true. Update the UI that renders it.
3. G-06 server/iso42001Routes.ts:428-429: remove the "Presidio" / "NeMo Guardrails"
   assertions from seeds, or relabel as "Planned control (not implemented)".
4. G-05 Control titles: produce docs/ai-guardian/07-iso42001-title-reconciliation.md
   listing every controlCode where iso42001Routes.ts, iso42001MasterData.ts and
   iso42001ExtendedMasterData.ts disagree (code, three titles, file:line). Do NOT change any
   title — mark all as "Requires GRC review". Add a test that fails if a new divergence is
   introduced.
5. Add an automated "no fabricated enforcement" test: grep-based check that the strings
   BLOCKED / INTERCEPTED in src/ only render from an enforcement-result field.

Acceptance: tests added and passing; screenshots before/after of the two screens; no
schema change. Return the Gate 3a report and STOP.
```

---

## P3 — Gate 3b: Tenant-isolation foundation (G-01, G-02, G-10, G-18) — Critical

```text
Standing Rules apply. Gate 3a is APPROVED.

Gate 3b — close the Critical isolation gaps that AI Guardian depends on.

1. AI response cache (server.ts executeGeminiWithFallback :537-640, cache near :4657):
   cache key = hash(tenantId, policyVersion, model, normalised request). No cross-tenant
   hits possible. Add a two-tenant test that proves A's cached answer is never served to B.
2. server/geminiAiChatRoutes.ts (/transcribe :85, /multi-turn-chat :168): add router-level
   authenticateTenant and an ai.use permission, independent of the global gate.
3. All /api/ai/* routes: confirm (with a generated table file:line → auth? permission?
   tenant source?) that each one authenticates and takes tenant from the token. Fix gaps.
4. G-01: list the 13 routers that accept a client-supplied tenant (docs/skanda-2.0/10 §2).
   For each, switch to resolveTenantId() from server/lib/requestIdentity.ts. Where a body
   tenant is still sent, reject it if it differs from the token tenant (403, audited).
   Do NOT remove the /api/persistence/* blob yet; block AI Guardian data from it with an
   explicit deny-list and a test.
5. G-02: implement ADR-001. Activate RLS for aig_ tables only (SET LOCAL app.tenant_id per
   transaction in the PostgreSQL facade); add the repository guard for SQLite test mode.
   Apply the migration ONLY for aig_ tables; leave existing tables untouched in this gate.
6. G-18: add a test/lint rule that fails if request bodies, prompts or completions are
   passed to console.* or the logger in server/ AI paths.
7. Two-tenant negative suite: tests/ai-guardian/isolation.test.ts covering every route
   touched above (read, write, list, cache, replay).

Acceptance: isolation suite green; full test suite green (real counts); table of routers
before/after. Return the Gate 3b report and STOP.
```

---

## P4 — Gate 3c: Secrets and signed ingestion (G-08, G-09)

```text
Standing Rules apply. Gate 3b is APPROVED.

Gate 3c — implement ADR-004 and ADR-005.

1. G-09 server/services/EnterpriseSecretsManager.ts:58 (literal-derived master key) and
   :94/:129 (literal KMS ARN fallback): replace with the KMS provider from D7 behind an
   interface (encrypt, decrypt, wrapKey, unwrapKey, rotate). In production, startup FAILS if
   no KMS is configured. Local dev uses an explicit dev key from env with a loud warning.
   Never commit keys. Envelope encryption: per-tenant data keys wrapped by the KMS key.
2. G-08 server/services/ztna/ZtnaSecurityEventPipeline.ts:17-21 (global
   ZTNA_WEBHOOK_SECRET): introduce per-integration, per-tenant signing credentials stored as
   KMS-wrapped references in aig_integrations (and ztna integrations). Keep HMAC over
   timestamp.idempotencyKey.body with ±300 s skew and durable de-duplication. Support
   two active keys for rotation. The tenant is derived from the integration credential,
   never from the payload; a payload tenant claim that differs is rejected and audited.
3. Reuse this verifier for AI Guardian ingestion; do not write a second one.
4. Tests: forged signature, wrong tenant's key, replayed idempotency key, expired timestamp,
   rotated key overlap, KMS unavailable (fail closed).

Acceptance: tests green; ZTNA suites still green (69/69 or explain any change); secrets
scan of the diff shows no keys. Return the Gate 3c report and STOP.
```

---

## P5 — Gate 3d: Jobs, retention, notifications, CI (G-12, G-14, G-15, G-19)

```text
Standing Rules apply. Gate 3c is APPROVED.

Gate 3d — implement ADR-006, ADR-007, ADR-009 and CI.

1. G-12 Durable job runner: extend the live-monitoring job store
   (server/repositories/LiveMonitoringRepository.ts) and the ZtnaBackgroundJobs pattern
   (tenant-scoped, unref'd timers) into a worker with lease/lock, retry with backoff,
   dead letter, per-tenant concurrency limits and graceful shutdown. Move the inline job
   processing at server/liveMonitoringRoutes.ts:307, 323, 426, 556 to enqueue-and-return,
   keeping the HTTP response contract unchanged.
2. G-15 Retention: a scheduled job that deletes or anonymises aig_ records by retention
   class (D6), per tenant, writing an audit event per batch (counts only). Legal hold flag
   blocks deletion. Test: records past retention are gone; held records remain.
3. G-14 Notifications: minimal service with in-app + email channel (provider per ADR-007),
   tenant-scoped templates, no sensitive content in messages (labels and links only),
   delivery status recorded. Opt-in per tenant.
4. G-19 CI: .github/workflows/ci.yml running npm ci, tsc (report error count; do not
   block on the existing 146 until baseline is agreed — fail only on increase), npm test,
   test:ui, and the ai-guardian isolation and privacy suites (blocking).

Acceptance: worker survives restart without losing jobs (test); retention test green;
CI run output pasted. Return the Gate 3d report and STOP.
```

---

## P6 — Gate 3e: AI Guardian core (G-07, G-13, G-16, G-17)

```text
Standing Rules apply. Gate 3d is APPROVED.

Gate 3e — build the AI Guardian core per 04-data-model.md and 05-api-contracts.md.

1. G-07 AI Application Registry: persist AISystemRecord (server/iso42001Routes.ts:63-78)
   into aig_ai_applications with the added fields (identifiers/domains, category, approval
   status, owner, permitted data classifications, data-handling attributes with source and
   date). Migrate the in-memory Map (:217) reads/writes to the repository. Existing
   /ai-systems API keeps its contract. Discovered apps enter as DISCOVERED_UNCLASSIFIED.
   Known-app catalogue = versioned reference data, never evidence of use.
2. Classification engine (ADR-008): deterministic detectors first — secrets (provider key
   formats + entropy), PII (email, phone, national IDs relevant to the tenant's region,
   with checksum validation e.g. Luhn/Verhoeff where defined), customer dictionaries,
   exact-data-match via per-tenant salted hashes. Output: labels, confidence, match counts,
   redacted snippet; never the raw value. Labelled synthetic test corpus with measured
   precision/recall — report real numbers.
3. Policy engine: reuse the ZtnaPolicyEngine design (deny/most-restrictive wins, decision
   trace, simulation on the same code path) on new aig_policy* tables. Actions: allow,
   coach, redact, block, require-justification. Simulation mode returns what WOULD happen
   against stored events without enforcing.
4. G-13 Event store: aig_events with the minimised schema; no raw payload column. Reuse
   live-monitoring idempotency/correlation/DLQ mechanics, not its raw-payload storage.
5. Enforcement tracker: reuse ZtnaEnforcementService states mapped to the AI Guardian
   result set (Standing Rule 7), with reconciliation.
6. G-16 ABAC: department, role, device-managed and purpose attributes from the existing
   ZTNA identity model (ztna_identity_links) or SCIM; decisions record attribute source
   and freshness; stale attributes fail closed per policy.
7. Permissions: add ai_guardian.read, .policy.manage, .policy.approve, .investigate,
   .reveal, .reveal.approve, .capture.manage, .integration.manage, .access_log.review to
   server/rbac/permissions.ts. Policy approval and reveal approval require a second person.
8. Audit: every decision, policy change, exception and reveal writes to EnterpriseAuditService
   → DurableAuditLedger with aig.* action types.
9. G-17 Adapter contract: AI Guardian adapter interface (ingest, decide, enforce, confirm,
   health) + coverage manifest as data, following ztna/adapters/IZtnaProviderAdapter.ts.
   Unimplemented adapters return NOT_IMPLEMENTED honestly.
10. Per-tenant feature flags (ZtnaFeatureFlagService pattern), all default OFF.

Acceptance: isolation, privacy, accuracy and enforcement-truthfulness suites green with
real numbers; p95 decision latency measured locally and reported. Return the Gate 3e report
and STOP.
```

---

## P7 — Gate 4: First integration — SKANDA AI Gateway (G-10)

```text
Standing Rules apply. Gate 3e is APPROVED. First integration = D8.

Gate 4 — turn the SKANDA AI Gateway into the first enforcement point.

1. Wrap executeGeminiWithFallback (server.ts:537-640) and the /api/ai/* + gemini chat routes
   so every outbound prompt goes: classify → decide → enforce → confirm → record, before
   the model call. Responses are also classified (data leaving via output).
2. Add an OpenAI-compatible endpoint (POST /api/ai-guardian/v1/chat/completions) for
   tenant-managed internal tools, authenticated with per-integration credentials (P4).
   Only gateway-routed traffic is covered — state this on the coverage screen.
3. Enforcement results are CONFIRMED_* only when the gateway actually blocked/redacted
   before the provider call; otherwise ENFORCEMENT_FAILED with reason.
4. User experience: coaching message explaining which rule applied and how to proceed
   (justification or exception request) — no sensitive values echoed back.
5. Fail mode per policy (D5); decision timeouts honour the 150 ms p95 budget.
6. Dogfood: enable for SKANDA's own Copilot traffic in tenant_skanda only, behind the flag.

Acceptance: end-to-end tests for allow / coach / redact / block / failure; latency p50/p95
measured; two-tenant tests; coverage manifest shows exactly which routes are covered.
Return the Gate 4 report and STOP.
```

---

## P8 — Gate 5: Incidents, workspaces, evidence and traceability (G-11, G-03 replacement)

```text
Standing Rules apply. Gate 4 is APPROVED.

Gate 5 — make AI Guardian usable and auditable.

1. G-11 Platform incident entity per ADR-003 (extends live-monitoring findings + CAPA).
   AI Guardian creates incidents from policy rules (thresholds, severity); humans triage
   and close. Reuse it from other modules later; do not build an AI-only engine.
2. Workspaces under the existing "AI Governance" destination in src/navigation/navConfig.ts,
   built on PageLayout/StateView with loading, empty and error states: Overview & coverage,
   AI Application Registry, Policies (with simulation), Events, Incidents, Exceptions,
   Reveal requests (two-person approval), Integrations & health, Employee transparency page.
   Every metric computed from stored records and labelled with its coverage scope.
3. Replace FEATGenAIRiskSentinel content with real AI Guardian data (D2 follow-up).
4. Evidence: generate policy history, simulation reports and coverage snapshots as
   evidence artefacts with SHA-256 digests via SecureEvidenceService / canonical evidence.
5. ISO 42001 traceability: aig_control_mappings to controlCodes from
   src/data/iso42001MasterData.ts only, status PROPOSED_REQUIRES_GRC_REVIEW until a named
   reviewer confirms. UI shows the status. No conformity claims.
6. Accessibility: axe zero serious/critical on new screens; 12 px minimum text; keyboard
   paths tested. Add the new steps to ProductTour only if the user has the permission.

Acceptance: UI tests + screenshots at 390/768/1280/1440 light and dark; axe results;
incident lifecycle tests. Return the Gate 5 report and STOP.
```

---

## P9 — Gate 6: Further integrations (G-17)

```text
Standing Rules apply. Gate 5 is APPROVED.

Gate 6 — extend coverage through authorised, tenant-managed channels only.

1. Managed browser extension (Manifest V3), deployed only via MDM/enterprise policy to
   managed browsers. Works on approved AI domains from the registry; no keystroke logging,
   no screenshots, no access to non-AI sites; visible indicator and a link to the employee
   transparency page. Uses the same decide API and per-integration credentials.
2. Vendor adapters (SWG / CASB / endpoint DLP / SaaS audit APIs) implemented one at a time
   against the adapter contract; each declares its coverage manifest (observe / decide /
   enforce / confirm capabilities). Unbuilt adapters stay NOT_IMPLEMENTED.
3. Discovery from these sources adds DISCOVERED_UNCLASSIFIED registry entries only; no
   automatic approval.
4. Coverage dashboard updates per integration; gaps are shown, not hidden.

Ask before choosing any specific vendor or adding any SDK dependency.
Acceptance: per-adapter contract tests, coverage manifest tests, privacy tests for the
extension (no content leaves the device unless a policy match requires a minimised event).
Return the Gate 6 report and STOP.
```
