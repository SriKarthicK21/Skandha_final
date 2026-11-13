# SKANDA AI GUARDIAN — 01 Capability Assessment (Gate 1, read-only)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Baseline | Git `HEAD 8fdc701` plus the uncommitted working tree, including the SKANDA 2.0 flow changes applied earlier today (`docs/design/02-implementation-report.md`) |
| Method | Read-only inspection of code and configuration. No production code, schema, migration or configuration was changed. The commands are listed in §6. |
| Evidence labels | **[V]** verified in code · **[I]** inferred (basis given) · **"Not found in repository"** = searched and absent |
| Related | `docs/skanda-2.0/01`, `09`–`12` (platform-wide findings F-01…F-24), `docs/design/01`–`02` |

---

## 1. Headline

SKANDA has **no AI Guardian / DLP capability today**. It has no classifier, no secret detector, no policy decision point for data, no AI-traffic interception and no AI-application inventory that is persisted.

What exists is **one good pattern library** to build on, plus **several components whose claims overstate reality**.

**Reuse first:**

- **ZTNA module** (`server/services/ztna/*`):
  - a deterministic, versioned, deny-by-default PDP with decision traces and simulation;
  - a verified-enforcement state machine (REQUESTED → CONFIRMED / FAILED / UNSUPPORTED) with reconciliation;
  - an HMAC + timestamp + idempotency webhook pipeline;
  - per-tenant feature flags;
  - honest "not implemented" provider adapters;
  - SQLite persistence with `tenant_id` on every table;
  - 69 passing tests.
- **Live monitoring pipeline** (`server/services/liveMonitoring/*`): integration bindings, payload caps, idempotency keys, correlation IDs, retry/backoff, dead letters, replay, finding de-duplication.
- **Durable audit ledger** (`server/services/audit/DurableAuditLedger.ts`): append-only, hash-chained, per tenant.

**Do not trust as-is:**

- The **ISO 42001 module**: AI systems, telemetry and red-team results are kept only in memory. The red-team endpoint **always returns `BLOCKED`**. Seed data claims guardrails ("Presidio PII redactor", "NeMo Guardrails") that **do not exist in the code**.
- The **"GenAI Sentinel" screen**: client-side keyword matching that reports "INTERCEPTED & BLOCKED" with no enforcement.
- The **integration-fabric adapters**: authentication is a string check and discovery returns hard-coded results.

## 2. Capability inventory

| Capability | Exists? | Location | Maturity | Reuse / Extend / Build | Notes |
|---|---|---|---|---|---|
| ISO 42001 clause and control library | Yes (3 copies) | `src/data/iso42001MasterData.ts` (38 Annex A `controlCode`s), `src/data/iso42001ExtendedMasterData.ts`, `server/iso42001Routes.ts:156-215` (`AUTHENTIC_ANNEX_A_CONTROLS`) | Partial | **Extend** the master data. Do not use the server copy for traceability | **Copies disagree on titles.** Server copy: A.8.3 = "Communication of incidents", A.9.4 = "Processes for human oversight" (`iso42001Routes.ts:199, 206`). Master data: A.8.4 = "Communication of incidents", A.9.4 = "Intended use of the AI system" (`iso42001MasterData.ts:785, 849`). A.6.1.2 / A.6.1.3 titles also differ between copies. **Requires GRC review before any AI Guardian mapping** (finding G-05) |
| ISO 42001 API (AIMS) | Yes | `server/iso42001Routes.ts` (33 handlers). Fail-closed tenant (`:23-29`), permission guard (`:44-58`) | Partial | **Extend** | Router-level `authenticateTenant` (`:16-17`), permissions `ai_governance.read/manage`, `ai_system.manage`, `ai_soa.manage` (`server/rbac/permissions.ts:140-144`) |
| AI inventory (AI systems) | Partial | `AISystemRecord` (`iso42001Routes.ts:63-78`); `GET/POST/PUT /ai-systems` (`:559, 574, 613`) | Stub (persistence) | **Extend** into the AI Application Registry | Stored in `tenantAISystems = new Map()` (`:217`) — **lost on restart**. No DB table (`ai_system`/`ai_application` not found in `server/db/`, `server/repositories/`). Categories are model-centric (`FOUNDATION_LLM`…); no SaaS-app identifiers (domains, app IDs), no approval status, no discovery fields |
| AI system impact assessment (AI-SIA) | Yes | `AISIARecord` (`:119-137`), `GET/POST /ai-sia` (`:643, 662`), self-approval blocked (tests) | Partial | **Reuse** as the "AI Risk" link | In memory only (`:221`). Seed data cites guardrails that do not exist (`:428-429`) |
| AI risk assessment / risk register | Partial | `EnterpriseRiskIntelligenceEngine.ts` (in-memory Maps `:75-84`); SQLite `risks` table (0 rows) | Partial | **Extend**: needs persistence (SKANDA 2.0 MIG-007) | Appetite under a `'GLOBAL'` key (`:125, 458`), not per tenant (platform finding F-11) |
| AI policies (AI usage / acceptable-use policy) | Partial | Policy governance engine `server/services/PolicyGovernanceEngine.ts` + `PolicyRepository.ts` (JSON / PG). Guidance text only: `iso42001MasterData.ts:821-826` | Partial | **Reuse** to hold the human-readable AI usage policy document | **Machine-enforceable DLP policy model: Not found in repository.** Policy routes have no authorisation (`docs/skanda-2.0/10` §2) |
| AI system lifecycle | Yes (enum) | `lifecycleStage` (`iso42001Routes.ts:68`) | Stub | Extend | No workflow, no persistence |
| AI monitoring / telemetry | Stub | `GET /telemetry` (`iso42001Routes.ts:970-988`) returns seeded metrics for `tenant_skanda` only (`:166-…`); **no ingestion endpoint** | Stub | **Build** on the live-monitoring pipeline | Metrics such as `promptInjectionBlockedCount` come from seeds, not observation |
| AI red-teaming | Stub (misleading) | `postRedTeamHandler` (`iso42001Routes.ts:990-1028`) | Stub | Rebuild later (out of scope) | `result: (isJailbreak \|\| isInjection) ? 'BLOCKED' : 'BLOCKED'` (`:1006`) — **always BLOCKED**, no model is called (finding G-04) |
| AI Gateway (LLM routing) | Partial (internal only) | `executeGeminiWithFallback` (`server.ts:537-640`), `server/geminiAiChatRoutes.ts` (`/transcribe :85`, `/multi-turn-chat :168`), ~20 `/api/ai/*` routes | Partial | **Extend** into a PEP (enforcement point) | Routes SKANDA's own features to Gemini with model cascade and retry (`:580-640`). **No prompt classification, redaction, filtering, per-tenant quota or AI audit log.** Response cache key omits tenant (F-11). `geminiAiChatRoutes` has no router-level auth (relies on the global gate, which is OFF outside production) |
| "Shadow AI" / GenAI Sentinel screen | UI only | `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:94-233` (hard-coded prompt logs, vendors), `:270-320` keyword check | Stub (misleading) | **Replace** when AI Guardian data exists | `lower.includes('salary' \| 'password' …)` → "INTERCEPTED & BLOCKED" (`:274-290`), client-side only, no PEP (finding G-03) |
| DLP / PII / secret detection | No | Searched `server/`, `src/services`, `src/utils` for redact/Luhn/entropy/provider key formats/PII regex: **Not found in repository** | — | **Build** | Only DPDP/ISO auto-tagging of evidence by Gemini (`src/services/dpdpAutoTagService.ts:189-232` → `/api/ai/dpdp-auto-tag`); that is document tagging, not DLP |
| ZTNA (PDP, PEP adapters, enforcement) | Yes | `server/services/ztna/*` (2,811 lines), `server/ztnaRoutes.ts`, 15 `ztna_*` SQLite tables (`server/repositories/ZtnaRepository.ts`) | **Implemented** (core); adapters not implemented | **Reuse the patterns**; do not overload ZTNA entities | PDP: deny by default, most restrictive wins, fail-closed on stale attributes, decision trace, simulation on the same code path (`ZtnaPolicyEngine.ts:1-15, 187-355`). Enforcement states (`ZtnaEnforcementService.ts:2-15`). Provider adapters honestly marked NOT IMPLEMENTED (`adapters/UnimplementedProviderAdapter.ts:1-15`; e.g. `CloudflareAccessAdapter.ts:5`). Feature flags default OFF per tenant (`ZtnaFeatureFlagService.ts:5-34`). Tests: 18 + 30 + 16 + 5 passing |
| Telemetry pipeline (integration signals) | Yes | `server/services/liveMonitoring/LiveMonitoringPipeline.ts` (1,543), `signalNormalization.ts` (396), `LiveMonitoringRepository.ts` (1,205, JSON or PostgreSQL), `server/liveMonitoringRoutes.ts` (21 routes, auth + permissions) | **Implemented** (single process) | **Extend** with an AI Guardian event type and a separate minimised event store | Strengths: 256 KB payload cap (`signalNormalization.ts:29`), verified integration binding required (`:206-215`), idempotency key and correlation ID (`:119-135`), retry with backoff and dead letter (`LiveMonitoringPipeline.ts:408-490`), replay (`:1286-1300`). Gaps: job processing runs **inline on HTTP requests** (`liveMonitoringRoutes.ts:307, 323, 426, 556`) — no worker; **raw payload preservation** (`rawPayloadPreserved: true`, `LiveMonitoringPipeline.ts:349`) is unsuitable for prompt content |
| Webhook ingestion security | Yes (ZTNA) / unsafe (generic) | ZTNA: `ZtnaSecurityEventPipeline.ts:1-14, 66-80` (HMAC over `timestamp.idempotencyKey.body`, ±300 s, durable de-duplication). Generic `/api/webhooks/incoming` (`server.ts:1520+`, hardened today, F-02) | ZTNA: Implemented | **Reuse the ZTNA verifier**; extend to **per-integration, per-tenant** secrets | ZTNA uses one global `ZTNA_WEBHOOK_SECRET` (`:17-21`), not per integration or tenant (finding G-08) |
| Other telemetry and outbox services | Stub | `TelemetryIngestionPipeline.ts:109-123` (30 s timer for hard-coded `tenant-acme`); `OutboxBrokerService.ts:41-175` (in-memory DLQ, `simulateFailure`, no broker client) | Stub | **Do not reuse** | Message brokers (Kafka/SQS/…) are named in comments only; no client libraries in `package.json` |
| RBAC | Yes | `server/rbac/permissions.ts` (7 roles, 103 permissions), `requirePermission` (`server/middleware/rbacMiddleware.ts:45`, `server/rbac/authorizationService.ts:199`), ISO 42001 local guard (`iso42001Routes.ts:44`) | Partial | **Extend**: add `ai_guardian.*` permissions | Three role vocabularies (`docs/skanda-2.0/01` F-17). No Investigator, DPO or Auditor-reviewer roles |
| ABAC (department, purpose, device) | No | Department attributes in middleware/rbac: **Not found in repository** (only `ztna_identity_links.department`, `sqliteManager.ts:541`) | — | **Build** (SKANDA 2.0 Phase 9) | ZTNA PDP evaluates attributes but only for ZTNA access |
| Enforcement location | API (partial) + UI | API: ~6/31 routers authorise (`docs/skanda-2.0/10` §2). UI: `canUserAccessModule` (`src/App.tsx`). DB: **no RLS active** (`SET LOCAL` not found; F-10) | Partial | Build DB-level enforcement for new tables | — |
| Tenant isolation | Mixed | ZTNA, ISO 42001, live monitoring: token tenant only. Elsewhere: client-supplied tenant on 13 routers, global JSON blob (F-01), in-memory broadcast (F-11) | Partial | **New AI Guardian tables must use the ZTNA pattern** plus RLS on PostgreSQL | See §4 |
| Audit logging | Yes (two paths) | `DurableAuditLedger.ts` (append-only triggers, hash chain, `listByTenant`), injected into `EnterpriseAuditService.ts:28, 78, 150` (`recordAuditLog :104`, `recordAuditEvent :210`, `verifyAuditChainIntegrity :475`); second path `writeAuditLog` → JSONL (`authorizationService.ts:91-117`) | **Implemented** (durable ledger) | **Reuse** `EnterpriseAuditService` → durable ledger for every decision and every privileged reveal | Not used by the ISO 42001 or AI routes (0 calls). File-level tampering is possible; no external anchoring (`docs/skanda-2.0/12`) |
| Evidence management | Partial | `SecureEvidenceService.ts` (hash, signed URL, path guard added today), canonical evidence service (`src/services/canonical/CanonicalEvidenceService.ts`, used server-side), governance foundation (SQLite SoA/CAPA/MR) | Partial | **Extend** (evidence artefacts with immutable digest) | No unified evidence entity yet (SKANDA 2.0 MIG-008). Malware scan is EICAR-only (F-13) |
| Incident management | Fragmented | `ProductionReadinessService.ts:126` (`incidentLedger` Map, seeded `INC-SEC-2026-001` `:429`); client-side types `serviceManagementTypes.ts:238`, `dpdpPlatformTypes.ts:608`, `regulatoryTypes.ts:271`; permissions `ciso.incident.read/manage` (`permissions.ts:56-57`) | Stub | **Decision needed (ADR)**: there is no tenant-scoped, persisted security-incident engine to extend | Closest durable workflows: live-monitoring findings (dedup, retest, verified closure — `liveMonitoringRoutes.ts` `/findings…`) and CAPA (`CapaLifecycleEngine.ts`, SQLite) |
| Notifications (email / chat / push) | No | Searched for nodemailer, SMTP, Slack webhooks, notification services: **Not found in repository** (only BrandGuard mitigation text) | — | **Build** (minimal, ADR) | In-app toasts only (`src/components/common/ToastContainer.tsx`) |
| Secrets manager | Stub | `EnterpriseSecretsManager.ts:58` master key derived from a literal string; KMS ARN fallback literal (`:94, 129`). ZTNA stores `credentialVaultKey` references (`ztnaRoutes.ts:280`) | Stub | **Blocker for connectors**: needs a real KMS/secret store | F-12 |
| Background jobs / scheduler | Partial | `setInterval` timers: `ZtnaBackgroundJobs.ts:47` (tenant-scoped, unref'd), `ContinuousComplianceEngine.ts:91`, `OutboxBrokerService.ts:109`, `TelemetryIngestionPipeline.ts:109`, SSE heartbeat `server.ts:457` | Partial | **Reuse** the ZTNA job pattern; a durable job store needs an ADR | No distributed lock and no durable schedule; single process |
| Retention / deletion jobs | No | No scheduled retention or purge job found for telemetry or audit data (grep for purge/retention returned document text only) | — | **Build** | Needed for privacy (rule 7) |
| Dashboards and charts | Yes | Recharts (14 files) and D3 (9 files) (`docs/design/01` D-33). New `PageLayout` + `StateView` (`src/components/ui/premium/PageLayout.tsx`). Navigation config (`src/navigation/navConfig.ts`, AI Governance destination) | Partial | **Reuse** `PageLayout`, the navigation config and the AI Governance destination | Chart wrappers are not standardised yet |
| Test infrastructure | Yes | 14 `tsx` suites (409 assertions), Vitest (23 tests), ZTNA harness (`tests/ztna/harness.ts`, `env.ts`) | Partial | **Reuse** the ZTNA harness pattern plus Vitest | Two-tenant HTTP tests exist only for ZTNA / ISO 42001 |
| CI | No | `.github/`, other CI configuration: **Not found in repository** | — | Build (platform Phase 1.5) | — |
| Integration / connector framework | Stub ×2 | `server/services/compliance/IntegrationFabricService.ts` (authenticate = string check `:46-78`, hard-coded discovery `:234-236, 314`), `IntegrationSdkAdapters.ts` (6 adapters); `server/connectors/GitHubMonitoringConnector.ts` makes real API calls (`:30, 207-210`) | Stub / one real | **Reuse the GitHub connector shape** (real fetch, token, health) and the ZTNA adapter contract. **Do not reuse** the fabric adapters | Two parallel adapter frameworks — avoid a third |
| Catalogue of known AI applications | No | Vendor names appear in UI seed data only (`FEATGenAIRiskSentinel.tsx:199-233`) | — | **Build** as versioned reference data | Must never be treated as evidence of use |
| Employee transparency page | No | Not found in repository | — | Build | — |

## 3. Findings register

Tenant-isolation gaps are always rated **Critical**. "Platform" findings are tracked in `docs/skanda-2.0`; only those that block AI Guardian are repeated here.

| ID | Severity | Finding | Evidence | Impact on AI Guardian | Recommendation |
|---|---|---|---|---|---|
| G-01 | **Critical** | Global cross-tenant persistence file and client-supplied tenant on 13 routers (platform F-01, F-05) | `server.ts:659-729`; `docs/skanda-2.0/10` §2 | Any AI Guardian data written through these paths could leak between tenants | AI Guardian uses only token-tenant repositories (ZTNA pattern) and never the blob or legacy routers |
| G-02 | **Critical** | No database-level isolation: PostgreSQL RLS is defined but never activated; the SQLite path has no RLS equivalent | `server/db/migrations/002_rls_policies.sql`; no `SET LOCAL` in code | Prompt-derived metadata needs isolation enforced in the database, not just in the API (engineering standard) | Gate 2 must decide on **D1** (system of record) and specify RLS plus repository guards for new tables |
| G-03 | High | The GenAI Sentinel UI claims "INTERCEPTED & BLOCKED" from a client-side keyword check | `FEATGenAIRiskSentinel.tsx:274-290` | Directly contradicts the "truthful enforcement" rule; customers may already believe AI DLP exists | Label it as a demo or hide it behind a flag until AI Guardian replaces it (needs approval — visible change) |
| G-04 | High | The ISO 42001 red-team endpoint always returns `BLOCKED` | `iso42001Routes.ts:1006` | Fabricated evidence of AI safeguards | Mark results "simulated", or disable |
| G-05 | High | Three ISO 42001 control copies with conflicting titles (incident communication is A.8.3 in one and A.8.4 in another) | `iso42001Routes.ts:198-206` vs `iso42001MasterData.ts:785, 849` | The traceability chain could map AI Guardian incidents to the wrong control | Use `iso42001MasterData.ts` only, and mark every AI Guardian mapping **"Proposed – requires GRC review"** until a lead implementer confirms the titles |
| G-06 | High | Seed data asserts guardrails that do not exist ("Presidio PII redactor", "NeMo Guardrails") | `iso42001Routes.ts:428-429` | False assurance in AI-SIA records | Remove or relabel (seed demo tenant only) |
| G-07 | High | AI inventory, AI-SIA, telemetry and SoA for ISO 42001 are kept in memory only | `iso42001Routes.ts:217-222` | The registry cannot be the system of record for discovered applications | Persist (new tables, extending `AISystemRecord`) — schema decision at Gate 2 |
| G-08 | High | Webhook signing uses one global secret, not per integration or tenant | `ZtnaSecurityEventPipeline.ts:17-21` | A leaked secret would allow forged events for every tenant (spoofed telemetry threat) | Per-integration credentials bound to the tenant (signed tokens or mTLS), with rotation |
| G-09 | High | No real secrets manager / KMS | `EnterpriseSecretsManager.ts:58` | Connector credentials, tenant-scoped encryption keys and optional content capture cannot be protected | Real KMS integration before any vendor connector or content capture (ADR) |
| G-10 | High | The SKANDA AI gateway sends prompts to Gemini with no classification, redaction, tenant-scoped cache or audit log; `geminiAiChatRoutes` has no router-level authentication | `server.ts:537-640, 4657`; `geminiAiChatRoutes.ts:168` | SKANDA itself is an unmonitored AI application today | Make the gateway the first PEP (recommended Gate 4) |
| G-11 | Medium | No security-incident engine to extend; incidents are scattered and seeded | `ProductionReadinessService.ts:126, 429` and three client type families | Rule 3 forbids a second incident engine, but no first one exists | ADR at Gate 2: build the canonical incident entity once, in the platform, and reuse it for AI Guardian (needs your approval) |
| G-12 | Medium | Jobs run inline on HTTP requests; no durable worker | `liveMonitoringRoutes.ts:307, 323` | Classification and correlation need asynchronous processing with back-pressure | A durable job runner, extending the live-monitoring job store |
| G-13 | Medium | Raw payload preservation in the signal pipeline | `LiveMonitoringPipeline.ts:349` | Would persist prompt content, against the minimisation rule | AI Guardian events use a separate schema with field-level retention; no raw payload |
| G-14 | Medium | No notification delivery | §2 | Coaching, escalation and incident alerts cannot reach people | Minimal notification service (ADR) |
| G-15 | Medium | No retention or deletion jobs | §2 | Privacy rule 7 cannot be met | Retention-class deletion job with audit events |
| G-16 | Medium | No ABAC (department, purpose, device) | §2 | Policy conditions and investigation scoping need attributes | Reuse the ZTNA attribute model; source attributes from SCIM/IdP |
| G-17 | Medium | Two adapter frameworks are simulated (fabric, SDK) | `IntegrationFabricService.ts:46-78, 234-236` | Risk of building a third, or of reusing fake ones | AI Guardian adapters implement the ZTNA-style contract plus the coverage manifest |
| G-18 | Low | Multi-turn chat and other AI routes log only error messages (no prompt bodies found in logs) | `geminiAiChatRoutes.ts:146-313` | Positive for privacy; keep it that way | Add a lint/test check: no prompt content in logs |
| G-19 | Low | No CI | §2 | AI Guardian accuracy and isolation suites need to run automatically | Platform Phase 1.5 |

## 4. Tenant isolation across data paths (AI Guardian view)

| Path | Current state | Required for AI Guardian |
|---|---|---|
| Database | Token tenant + `tenant_id` columns in ZTNA/SQLite; no RLS | `tenant_id NOT NULL` + composite indexes + RLS (PostgreSQL) + repository guard; two-tenant tests |
| Object storage | `data/evidence_vault/<tenant>/` with a path guard (added today) | Tenant-prefixed keys; no prompt/file storage by default |
| Queues / jobs | JSON/PG job store keyed by tenant (live monitoring) | Tenant on every job; per-tenant concurrency limits |
| Caches | AI response cache not tenant-scoped (`server.ts:4657`) | Tenant- and policy-version-scoped keys only |
| Search | None | Not planned at Gate 3–4 |
| Embeddings / vectors | **Not found in repository** | EDM/fingerprint indexes per tenant with per-tenant salt; never shared |
| Logs | Console logging; no structured redaction | Structured logs with a deny-list for content fields |
| AI classification context | None | LLM classifier (if approved) runs per request, never with cross-tenant context or caching |

## 5. What AI Guardian can truthfully claim today

Nothing. There is no integration that observes employee AI use, no classifier and no PEP. Any current UI suggesting otherwise is covered by G-03, G-04 and G-06.

## 6. Commands run (read-only)

```
git log --oneline -3 ; find server src … -newer <snapshot>        # confirm baseline
grep -rniE "guardian|\bdlp\b" server src                           # prior work: none
grep -nE "iso42001(Ai)?Router\.(get|post|…)" server/iso42001Routes.ts
sed -n 1,140p / 970,1038p server/iso42001Routes.ts
grep -nE "ai_governance\.|ai_system\." server/rbac/permissions.ts
sed -n 537,640p server.ts                                          # AI gateway
grep -rnE "redact|Luhn|entropy|AKIA|sk-|ghp_|piiRegex" server src/services src/utils
grep -nE "…" server/services/liveMonitoring/*.ts server/repositories/LiveMonitoringRepository.ts
wc -l server/services/ztna/*.ts ; sed -n 1,30p ZtnaPolicyEngine.ts / ZtnaSecurityEventPipeline.ts / ZtnaEnforcementService.ts
cat server/services/ztna/adapters/{CloudflareAccessAdapter,UnimplementedProviderAdapter}.ts
grep -rlnE "incident" server ; grep -rnE "nodemailer|SMTP|hooks.slack.com" server src/services
grep -nE "public …" server/services/EnterpriseAuditService.ts ; grep -rn "writeAuditLog(" server
grep -rnE "setInterval" server ; grep -rlnE "purge|retention" server
grep -nE "controlCode: 'A\.…'|title:" src/data/iso42001MasterData.ts   # control-title cross-check
```

Test status at the start of Gate 1 (from today's runs, unchanged code paths): 14/14 service suites pass (409 assertions; `iso42001-compliance-revalidation` 73/73; ZTNA 69/69), Vitest 23/23.
