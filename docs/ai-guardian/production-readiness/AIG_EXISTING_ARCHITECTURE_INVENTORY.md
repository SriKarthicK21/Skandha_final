# SKANDA AI GUARDIAN — Existing Architecture Inventory & Capability Catalogue

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D02` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** — Verified directly from code, schema, configuration, git object, or executed T2 output (`EVD-nnn`).
- **ASSUMPTION** — Unverified premise logged as `ASM-nn`.
- **RECOMMENDATION** — Proposed architectural or implementation change.
- **UNVERIFIED CLAIM** — Statement in UI or prior docs not backed by end-to-end verified execution.

---

## 1. Critical Architectural Reality: Committed Baseline (`HEAD`) vs Uncommitted Working Tree (`WT`)

- **FACT (`EVD-001`, `EVD-003`, `EVD-006`):** At committed `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`, the repository contains **zero** committed AI Guardian extension code (`extension/**`), **zero** AI Guardian backend services (`server/services/aiGuardian/**`), **zero** AI Guardian Express routers (`deviceRoutes`, `telemetryRoutes`, `policyRoutes`), and **zero** applied database migrations for AI Guardian tables.
- **FACT (`EVD-006`, `EVD-011`):** An uncommitted working-tree (`WT_ONLY`) implementation sits atop `HEAD` inside the local workspace, adding `extension/**`, `server/services/aiGuardian/**`, `server/routes/{deviceRoutes,telemetryRoutes,policyRoutes}.ts`, `server/middleware/{deviceAuthMiddleware,telemetryValidationMiddleware}.ts`, `server/services/ai/**`, `src/components/landing/landingContent.ts`, and `docs/ai-guardian/proposed-migrations/018..021*.sql`.
- **FACT (`EVD-011`):** Even within the uncommitted working tree, key runtime boundaries remain **disconnected**: `(global as any).activeDatabase` is never assigned anywhere in `server.ts`, `extension/entrypoints/background.ts` explicitly sets `egressDisabledInIncrement1: true` and never calls HTTP clients, `extension/entrypoints/content.ts` runs hardcoded local rules instead of synced policies, and `server.ts` enforces human-user `authenticateTenant` ahead of device routes.

---

## 2. Existing-State Component Architecture Diagram

```mermaid
flowchart LR
  subgraph EXT["Browser Extension (WT_ONLY - extension/)"]
    CS["content.ts (DOM listeners + hardcoded evaluateLocalPolicy)"]
    DET["detectors.ts (Regex + Luhn; no Verhoeff)"]
    DOC["documents.ts (<=2MB UTF-8 only; binary PDF/DOCX/XLSX disabled)"]
    BG["background.ts (chrome.alarms + LocalStateStore; egressDisabledInIncrement1=true)"]
    EC["enrollment/client.ts -> https://api.skanda.io/v1/ai-guardian/device"]
    TC["telemetry/client.ts -> http://localhost:3000 (Bearer, NO DPoP)"]
    PC["policy/client.ts -> http://localhost:3000 (Bearer, NO DPoP)"]
    PS["policy/store.ts & lifecycle.ts (IndexedDB ES256 JWS)"]
    CS --> DET --> CS
    CS --> DOC --> CS
    CS -->|chrome.runtime.sendMessage| BG
    EC -. "Not imported by background.ts" .- BG
    TC -. "Not imported by background.ts" .- BG
    PC -. "Not imported by background.ts" .- BG
    PS -. "Not read by content.ts" .- CS
  end

  subgraph SRV["Express Server (server.ts WT mounts lines 392-398; ABSENT in HEAD)"]
    GAT["apiAuthPolicy -> authenticateTenant (Human JWT gate - blocks DPoP!)"]
    DR["deviceRoutes.ts (No RBAC; passes raw string to ActivationLock)"]
    TR["telemetryRoutes.ts (DPoP; NO raw-body HMAC; SAVEPOINT SQLite)"]
    PR["policyRoutes.ts (DPoP + ETag 304)"]
    DBG["getActiveDb -> req.deviceDb || global.activeDatabase (UNASSIGNED -> undefined!)"]
    SPG["SchemaPresenceGuards -> SELECT FROM sqlite_master (503 on Postgres)"]
    GAT --> TR & PR
    DR & TR & PR --> DBG --> SPG
  end

  subgraph DATA["Persistence & Shared Platform Engines"]
    PG["PostgreSQL 001..012 (HEAD) / 013..017 (WT)\n018..021 UNAPPLIED in docs/ai-guardian/proposed-migrations"]
    SQL["SQLite data/skanda.sqlite (No RLS; no AIG tables)"]
    KV["KeyProvider.ts (AzureKeyVaultCandidate = plaintext akv-wrap:hex!)"]
    KMS["DeviceTokenService LocalKeyProvider (RAM only; throws in prod)"]
    CAPA["CapaLifecycleEngine / DurableAuditLedger / WorkflowService (HEAD)\n(NOT WIRED to AIG!)"]
    UI["LandingPage + landingContent.ts (CLM-015) + FEATGenAIRiskSentinel (Mock array)"]
  end

  TC -. "Blocked: localhost missing in MV3 manifest + Bearer rejected by DPoP" .-> TR
  PC -. "Blocked: localhost missing in MV3 manifest + Bearer rejected by DPoP" .-> PR
  SPG -. "503 SCHEMA_ABSENT" .-> SQL
  TR -. "No PG support / no outbox / no CAPA trigger" .- PG
```

---

## 3. Complete Component Inventory (19 Categories per Directive §6.1)

| Category | Component Name | Verified Path (`HEAD` vs `WT`) | Responsibility | Dependencies | Integration Points | Status (`HEAD` / `WT`) | Test Coverage | Security Considerations & Limitations | Confidence |
|---|---|---|---|---|---|---|---|---|---|
| 1. Frontend Workspaces | AI Guardian Dedicated Console / Workspace | `src/` (Checked via `navConfig.ts`, `App.tsx`, `trace_wiring.txt`) | Management of devices, policies, incidents, DLP stats | N/A | None (`NOT_FOUND`) | `NOT_FOUND` / `NOT_FOUND` | None | Zero UI screens exist for AIG device fleet, policy publishing, or break-glass triage. | High |
| 1. Frontend Workspaces | Landing AI Guardian Card (`CLM-015`) | `src/components/landing/landingContent.ts:399-410` (`WT_ONLY`) | Marketing badge `Roadmap / In Development` & `CLM-01..04` | `LandingPage.tsx` | None (static copy) | `NOT_FOUND` / `UI_ONLY` | `tests/ui/LandingAndLayout.test.tsx` checks layout | Claims overstate live HMAC & real-time schema enforcement (`CLM-01..04`). | High |
| 1. Frontend Workspaces | FEAT GenAI Risk Sentinel (`SHADOW_AI` tab) | `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx:122-193` (`HEAD+WT`) | Demo UI for Prompt DLP telemetry | React local `useState` | None (hardcoded sample array `PRM-9821`..`PRM-9818`) | `UI_ONLY` / `UI_ONLY` | None | Illustrative static financial prompts only; zero connection to `/api/v1/ai-guardian/*`. | High |
| 1. Frontend Workspaces | Telemetry Explorer & Live Monitoring UI | `src/components/telemetry/TelemetryExplorerWorkspace.tsx`, `LiveMonitoringWorkspace.tsx` (`HEAD+WT`) | General GRC platform telemetry & sensor HUD | `liveMonitoringApiClient.ts` | `/api/v1/monitoring`, `/api/v1/live-monitoring` | `PARTIALLY_IMPLEMENTED` (for GRC sensors, NOT AIG) | `scripts/validateLiveMonitoringPipeline.ts` | Shows synthetic/GRC control telemetry, NOT endpoint GenAI DLP events. | High |
| 2. Routes & Controllers | Device Enrolment & Fleet Router | `server/routes/deviceRoutes.ts` (`WT_ONLY`), mounted `server.ts:392` (`M`) | 11 routes: `/enroll/*`, `/token/renew`, `/heartbeat`, CRUD `/` | `EnrollmentService`, `DeviceHeartbeatService`, `deviceAuthMiddleware` | `ActivationLockGuard`, SQLite DB | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `device-enrollment-integration.test.ts` (uses in-mem `:memory:` + direct `req.deviceDb`) | **No RBAC role guard**; passes raw `string` to `ActivationLockGuard`; `activeDatabase` unset (`EVD-011`). | High |
| 2. Routes & Controllers | Telemetry Batch Ingestion Router | `server/routes/telemetryRoutes.ts` (`WT_ONLY`), mounted `server.ts:395` (`M`) | `POST /api/v1/ai-guardian/telemetry/events/batch` | `TelemetryIngestionService`, `telemetryValidationMiddleware`, `deviceAuthMiddleware` | `ActivationLockGuard` (`LIVE_TELEMETRY_INGESTION`) | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `telemetry-policy-integration.test.ts` (uses direct service calls, not Express HTTP) | **No raw-body HMAC check**; blocked by global human `authenticateTenant` when mounted; `activeDatabase` unset. | High |
| 2. Routes & Controllers | Policy Distribution Router | `server/routes/policyRoutes.ts` (`WT_ONLY`), mounted `server.ts:398` (`M`) | `GET /current` (ETag 304), `/status`, `/manifest`, `POST /acknowledge` | `PolicyService`, `TrustManifestService`, `deviceAuthMiddleware` | `ActivationLockGuard` (`POLICY_DISTRIBUTION_AND_SYNC`) | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | Partial coverage in `telemetry-policy-integration.test.ts` | Missing `/publish`, `/approve`, `/draft` HTTP endpoints; uses SQLite synchronous handle. | High |
| 3. Domain & App Services | Activation Lock Choke Point | `server/services/aiGuardian/activationLock.ts` (`WT_ONLY`) | 8 `GovernedCapability` locks, dual-custody unlock, global kill switch | `EnterpriseAuditService`, `TenantScope`, optional SQLite DB | `deviceRoutes`, `telemetryRoutes`, `policyRoutes`, `ZtnaWebhookVerificationService` | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `ws7-activation-lock.test.ts` (PASS), `ws3-activation-lock-multiprocess.test.ts` (PASS) | Process-local RAM Map unless `setDatabaseConnection()` is called (`never called in server.ts`); SQLite DDL only. | High |
| 3. Domain & App Services | AIG Tenant Persistence Service | `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts` (`WT_ONLY`) | Key/value tenant-scoped KV store (64KB limit, optimistic locking) | `EnterpriseAuditService`, `TenantScope` | **Zero production callers** (`trace_wiring.txt`) | `NOT_FOUND` / `STUB` | `ws5-persistence-cache.test.ts` (11/11 PASS) | Pure in-memory `Map` (`will map to aig_tenant_persistence` comment line 50); volatile across restarts. | High |
| 3. Domain & App Services | Telemetry Containment & Payload Privacy | `server/services/aiGuardian/{telemetryContainment,payloadPrivacy}.ts` (`WT_ONLY`) | Fail-closed prod env check; SHA-256 metadata logger; log allowlist | None | `server.ts:52` imports `shouldStartSyntheticTelemetry` | `NOT_FOUND` / `VERIFIED_IMPLEMENTED` (pure functions) | `ws1-telemetry-containment.test.ts` (PASS), `no-ai-content-in-logs.test.ts` (PASS) | Utility helpers work in isolation, but `FEATGenAIRiskSentinel` and `aig_telemetry_events` aren't connected to `payloadPrivacy`. | High |
| 4. Data Models | Device, Enrollment, Telemetry, Policy Types | `server/services/aiGuardian/{device,telemetry,policy}/types.ts`, `extension/lib/**/types.ts` (`WT_ONLY`) | TypeScript contracts for device registry, events, policy rules | TypeScript | Routes & extension libs | `NOT_FOUND` / `VERIFIED_IMPLEMENTED` (types) | Checked via `tsc` | Minor drift between extension `ClassBDecisionPayload` (camelCase) & server `TelemetryEvent` (snake_case). | High |
| 5. Migrations | Proposed SQLite Migrations `018`–`021` | `docs/ai-guardian/proposed-migrations/018..021*.sql` (`WT_ONLY`) | Schemas for gates, device registry, DPoP replay, telemetry, policies | None | **Unapplied** — outside `server/db/migrations/` | `NOT_FOUND` / `DOCUMENTED_ONLY` | None executed against `pg` or `data/skanda.sqlite` | Commented-out PostgreSQL RLS (`018:76`); SQLite syntax in `020`/`021`; no foreign keys. | High |
| 6. Telemetry Ingestion | Ingestion, Privacy Guard & Deduplication | `server/services/aiGuardian/telemetry/{ingestionService,privacyGuard,deduplicationService}.ts` (`WT_ONLY`) | Savepoint per event, Class A allowlist/denylist, SHA-256 idempotency | `TelemetrySchemaPresenceGuard`, SQLite DB | Called by `telemetryRoutes.ts` | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `telemetry-privacy-redteam.test.ts` (PASS), `telemetry-policy-integration.test.ts` (13/15 assertions pass) | Synchronous SQLite only; no downstream alerting, incident correlation, SIEM export, or rate-limiter. | High |
| 7. Classification & DLP | Extension Local Scanner & Redactor | `extension/lib/detectors.ts`, `documents.ts` (`WT_ONLY`) | 9 regex rules + Luhn + basic redaction; 2MB UTF-8 file read | None | `extension/entrypoints/content.ts` | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | Synthetic T2 DLP corpus (`EVD-012`): Prec `85.7%`, Rec `63.2%`, **FPR `28.6%`** | Aadhaar omits Verhoeff; redactor skips PAN cards/unspaced Aadhaar/bank/conf; no source code/SSN/PHI/binary files. | High |
| 7. Classification & DLP | Backend AI Gateway `OutboundDataProtection` & `RedactionScrubber` | `server/services/ai/gateway/OutboundDataProtection.ts`, `secrets/RedactionScrubber.ts` (`WT_ONLY`) | Luhn, Verhoeff Aadhaar, PAN, email, API key masking, classification gate | `ProviderRouter.ts` | Used ONLY by `ProviderRouter` (Skanda's own AI Gateway), NOT AIG ingestion | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | Synthetic T2 DLP corpus (`EVD-012`): Prec `100%`, Rec `52.6%`, FPR `0%`, FNR `47.4%` | Strong Verhoeff/classification gate for internal LLM calls, but disconnected from AIG extension telemetry/docs. | High |
| 8. Policy Engine | Policy Compiler, Signing (ES256 JWS), Lifecycle & Store | `server/services/aiGuardian/policy/{compiler,signingService,policyService,trustManifestService}.ts` + `extension/lib/policy/*` (`WT_ONLY`) | Canonical rule compilation, P-256 JWS signing, monotonic epochs, IndexedDB staging | Node `crypto`, WebCrypto SubtleCrypto, IndexedDB | **Extension `content.ts` ignores `ExtensionPolicyStore`** | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `policyLifecycle.test.ts` (PASS), `telemetry-policy-integration.test.ts` (compiler/SoD/JWS pass) | Backend signing & extension verification work in unit tests, but browser enforcement executes hardcoded `evaluateLocalPolicy`. | High |
| 9. Browser Extension | WXT MV3 Sensor (`background`, `content`, `options`, 5 adapters, `noticeHost`) | `extension/**` (`WT_ONLY`), built bundle `extension/.output/chrome-mv3/` | DOM paste/submit/Enter/click interception + Closed Shadow DOM modal + IndexedDB ECDSA key | `wxt@0.20.6` | `platforms.ts` matches 5 baseline AI sites (`+1` optional DeepSeek) | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `9/9` unit test files PASS using **MockElement stubs** (`EVD-013`) | `egressDisabledInIncrement1=true`; `Bearer` vs `DPoP` bug; `localhost:3000` invalid for MV3; zero Playwright browser E2E. | High |
| 10. Authentication | Device RFC 9068 / 9449 DPoP Auth | `server/middleware/deviceAuthMiddleware.ts`, `server/services/aiGuardian/device/{tokenService,enrollmentService}.ts` (`WT_ONLY`) | 3-phase challenge enrollment, ES256 `at+jwt` (`15m`), `dpop+jwt` anti-replay | `LocalKeyProvider` (in-memory RAM), SQLite DB | `deviceRoutes`, `telemetryRoutes`, `policyRoutes` | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `device-enrollment-integration.test.ts` (security assertions pass on `:memory:`) | **Fail-open revocation bypass when `db` absent**; **optional `ath`**; throws in prod (`LocalKeyProvider`); collides with `authenticateTenant`. | High |
| 10. Authentication | KeyProvider Vault/KMS Envelope Encryption | `server/services/aiGuardian/crypto/KeyProvider.ts` (`WT_ONLY`) | AES-256-GCM AAD envelope + local dev / mock Azure KV wrapper | Node `crypto` | Used by `ws3-cryptographic-architecture.test.ts` (`EnterpriseSecretsManager`) | `NOT_FOUND` / `STUB` (`AzureKeyVaultCandidateProvider`) | `ws3-cryptographic-architecture.test.ts` (12/12 PASS) | **`AzureKeyVaultCandidateProvider` stores DEK in cleartext hex (`akv-wrap:...`)**; zero real Azure/AWS SDK. | High |
| 11. Authorisation | RBAC Permissions & TenantScope | `server/rbac/permissions.ts` (`M`), `src/utils/rbacPermissions.ts` (`M`), `server/lib/tenantScope.ts` (`WT_ONLY`) | 7 roles, module gates, branded `TenantScope` | `authMiddleware.ts` | Platform routes (`NOT` wired in `deviceRoutes.ts`) | `PARTIALLY_IMPLEMENTED` (`1/47` RBAC test FAIL!) | `tests/rbac-authorization.test.ts`: **46/47 PASS, 1 FAIL** (`EVD-013`) | `deviceRoutes.ts` lacks any permission guard; `getEffectivePermissions()` regression ignores scoped perms. | High |
| 12. AI Gateway Use | Gemini Provider Adapter & Router | `server/services/ai/providers/gemini/GeminiProviderAdapter.ts`, `ProviderRouter.ts` (`WT_ONLY`), `geminiAiChatRoutes.ts` (`HEAD+WT`) | Governed Gemini gateway (`Mode P` fail-closed when pending approval) | `ModelRegistry`, `OutboundDataProtection`, `RedactionScrubber` | Not used by AIG (no AI triage/summary feature built for AIG) | `PARTIALLY_IMPLEMENTED` / `PARTIALLY_IMPLEMENTED` | `tests/ai/gemini-adapter.test.ts` (PASS), `no-ai-content-in-logs.test.ts` (PASS) | AIG has no server-side AI classification, triage, or summary features implemented (`D8`). | High |
| 13. Notifications | Notice UI & Platform Notifications | `extension/lib/ui/noticeHost.ts` (`WT_ONLY`), `src/services/brandguard/brandguardNotificationService.ts` (`HEAD+WT`) | Extension Closed Shadow DOM alerts; no email/Slack/Teams AIG alerts | None | Extension content script only | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `extension/tests/domSecurity.test.ts` (PASS) | Zero admin email/webhook/Slack/Teams alerting on blocked/anomalous AIG events. | High |
| 14. Incident Handling | Security Incident / CAPA Integration | `server/services/CapaLifecycleEngine.ts` (`HEAD+WT`) | Platform CAPA findings lifecycle | Platform GRC DB | **Zero integration with AIG telemetry** | `NOT_FOUND` (for AIG) | None for AIG | Blocked events stop in `aig_telemetry_events`; zero auto-deduplicated security incidents. | High |
| 15. Audit Logging | Durable Audit & Enterprise Audit Service | `server/services/EnterpriseAuditService.ts` (`M`), `DurableAuditLedger.ts` (`HEAD+WT`) | Append-only audit events | Express server / PG | Called by `enrollmentService` & `activationLock` | `PARTIALLY_IMPLEMENTED` | Partial in `local-e2e-simulation.test.ts` | Missing audit on telemetry rejection/replay failure, policy read/fail, or privacy queries. | High |
| 16. Integration Connectors | SIEM / Entra / Intune / Ticketing Connectors | `server/services/ztna/ZtnaWebhookVerificationService.ts` (`HEAD+WT`), `adapters/*` (`HEAD+WT`) | ZTNA raw-body HMAC webhook verifier exists; zero Entra/Sentinel/Jira/Intune AIG integration | `ActivationLockGuard` | `ZtnaWebhookVerificationService` imports `ActivationLockGuard` | `NOT_FOUND` (for AIG enterprise connectors) | `ws1-webhook-security.test.ts` (PASS for ZTNA webhooks) | AIG telemetry export to SIEM, Entra ID group lookup, and Intune deployment specs are absent. | High |
| 17. Background Jobs & Outbox | Telemetry Queue & Background Sweepers | `server/services/OutboxBrokerService.ts` (`HEAD+WT`), `extension/lib/telemetry/outbox.ts` (`WT_ONLY`) | Extension memory priority queue + IndexedDB `LocalStateStore` | `chrome.alarms` | **Disconnected** between `background.ts` and `telemetry/client.ts` | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `extension/tests/telemetryOutbox.test.ts` (PASS) | Extension outbox in RAM `ExtensionTelemetryOutbox` (`outbox.ts`) loses data if SW suspends (`IndexedDB` mismatch). | High |
| 18. Feature Flags | Governance Capability Flags | `server/services/aiGuardian/activationLock.ts` (`WT_ONLY`) | 8 `GovernedCapability` toggles (`LOCKED` by default) | `TelemetryContainment` | Guarded at AIG routers | `NOT_FOUND` / `PARTIALLY_IMPLEMENTED` | `ws7-activation-lock.test.ts` (PASS) | No HTTP API/UI to manage flag transitions; requires in-process call or direct SQLite update. | High |
| 19. Tests | AIG & Extension Test Suites | `tests/ai-guardian/*` (`7` `HEAD+WT`, `16` `WT_ONLY`), `extension/tests/*` (`9` `WT_ONLY`) | Security invariants, schema guards, DPoP unit flows, Mock DOM adapters | `node:test`, `tsx`, `:memory:` SQLite | Pre-prod verification | `PARTIALLY_IMPLEMENTED` | T2 Run (`EVD-013`): **`25/34` pass**, `9` failures/env-blocks; `tsc` 0 errors | HTTP integration tests fail `fetch` under sandbox loopback block; hardcoded stale SQLite hashes; `46/47` RBAC fail; zero browser E2E. | High |

---

## 4. Authoritative AI Guardian Capability Catalogue (`CAP-001`–`CAP-030`)

Weight legend: **3** = security- or privacy-critical · **2** = core functional · **1** = supporting.  
Total Weights = `30` capabilities, **`69` total points** (`14 × 3 + 11 × 2 + 5 × 1 = 42 + 22 + 5 = 69` points — deterministic formula verified in `#4 AIG_MODULE_IMPLEMENTATION_GAP_REGISTER.xlsx`).

| CAP ID | Domain | Capability Description | Weight | `HEAD (eaa2b34d)` Status | Uncommitted `WT` Status | Evidence |
|---|---|---|---|---|---|---|
| `CAP-001` | D1 | Chrome/Edge MV3 Extension least-privilege packaging & CSP hardening | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `extension/wxt.config.ts`, `manifest.test.ts` |
| `CAP-002` | D1 | Multi-platform DOM interception & enforcement (`chatgpt`, `claude`, `gemini`, `copilot`, `perplexity`) | 2 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `extension/entrypoints/content.ts`, `adapters/*` (Mock DOM only) |
| `CAP-003` | D1 | Managed-browser policy enforcement & network-layer blocking (`declarativeNetRequest`/MDM prerequisites) | 3 | `NOT_FOUND` | `NOT_FOUND` | `extension/wxt.config.ts` (`storage, alarms` only) |
| `CAP-004` | D1 | Tamper detection, extension heartbeat & version attestation | 2 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `deviceHeartbeatService.ts`, `heartbeat` route (extension never invokes it) |
| `CAP-005` | D2 | End-to-end telemetry HTTP ingestion (extension outbox -> DPoP gateway -> durable DB) | 2 | `NOT_FOUND` | `STUB` | `background.ts:10`, `telemetry/client.ts:48` (`Bearer` mismatch) |
| `CAP-006` | D2 | Schema v2 envelope validation, field allowlisting & Class A prompt stripping (`PrivacyGuard`) | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `telemetryValidationMiddleware.ts`, `privacyGuard.ts` (SQLite only) |
| `CAP-007` | D2 | Replay-safe idempotent deduplication, clock-skew guard & rate limiting | 2 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `deduplicationService.ts` (no rate limiter) |
| `CAP-008` | D3 | Hardware/non-exportable per-device asymmetric identity & 3-phase enrolment | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `deviceKey.ts`, `enrollmentService.ts` (SW software key; DB unbound) |
| `CAP-009` | D3 | Sender-constrained DPoP (`ath` mandatory, scope check, fail-closed revocation) | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `deviceAuthMiddleware.ts:263` (fail-open), `tokenService.ts:349` (`ath` optional) |
| `CAP-010` | D3 | Tamper-evident raw-body HMAC ingestion signature verification (`CLM-03`) | 3 | `NOT_FOUND` | `NOT_FOUND` | Absent from `telemetryRoutes.ts` (`ZtnaWebhookVerificationService` separate) |
| `CAP-011` | D3 | Production KMS / Vault key custody (signing keys & encrypted DEK wrapping) | 3 | `NOT_FOUND` | `STUB` | `KeyProvider.ts:216` (`akv-wrap:hex`), `tokenService.ts:57` (throws in prod) |
| `CAP-012` | D4 | Deterministic DLP PII/Secret/Card detection with checksum validation | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `detectors.ts` (no Verhoeff; `28.57%` FPR), `OutboundDataProtection.ts` |
| `CAP-013` | D4 | Sensitive IP, source code, healthcare/SSN & multilingual confidential content classification | 2 | `NOT_FOUND` | `NOT_FOUND` | `dlp_eval_results.json`: `0%` recall on code/SSN/PHI/`ja` |
| `CAP-014` | D4 | Safe attachment inspection (plain text + binary PDF/DOCX/XLSX pipeline) | 2 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `documents.ts:80-85` (binary formats hard-blocked) |
| `CAP-015` | D4 | Deterministic redaction/masking before submission (`redactText`) | 2 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `detectors.ts:45-54` (misses cards, bank, confidential, unspaced Aadhaar) |
| `CAP-016` | D5 | Server-side individual employee surveillance lockout (`CLM-02`) | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `activationLock.ts` exists, but `deviceRoutes.ts` omits gate (`user_id` exposed) |
| `CAP-017` | D5 | Pseudonymous actor binding, minimum cohort aggregation & dual-custody break-glass workflow | 3 | `NOT_FOUND` | `NOT_FOUND` | Zero pseudonymisation salt/break-glass API or approval UI |
| `CAP-018` | D5 | Automated data retention & TTL purging per data class | 2 | `NOT_FOUND` | `NOT_FOUND` | No retention/TTL cleanup job for `aig_telemetry_events` or `aig_device_dpop_replays` |
| `CAP-019` | D6 | Signed policy lifecycle (`DRAFT -> IN_REVIEW -> APPROVED -> ACTIVE` + JWS ES256) | 3 | `NOT_FOUND` | `PARTIALLY_IMPLEMENTED` | `policyService.ts`, `signingService.ts`, `signatureVerifier.ts` (no admin CRUD routes) |
| `CAP-020` | D6 | Extension policy evaluation from synced signed bundle (conflict resolution, fail-safe staleness) | 3 | `NOT_FOUND` | `NOT_FOUND` | `content.ts:50-94` runs hardcoded logic; ignores `ExtensionPolicyStore` |
| `CAP-021` | D7 | Telemetry-to-Incident correlation, deduplication & reuse of Skanda `CapaLifecycleEngine` | 2 | `NOT_FOUND` | `NOT_FOUND` | Zero linkage between `aig_telemetry_events` and CAPA/Risk/Notifications |
| `CAP-022` | D8 | Governed AI-assisted classification / alert triage via Skanda AI Gateway (redacted-first opt-in) | 2 | `NOT_FOUND` | `NOT_FOUND` | No AIG AI analysis features implemented; `GeminiProviderAdapter` isolated |
| `CAP-023` | D9 | SIEM / SOAR / Microsoft Sentinel / Ticketing (Jira/ServiceNow) export pipeline | 1 | `NOT_FOUND` | `NOT_FOUND` | Zero AIG outbound integration code |
| `CAP-024` | D9 | Identity & Endpoint MDM readiness (Entra ID group sync, Intune force-install packaging) | 1 | `NOT_FOUND` | `NOT_FOUND` | No Entra sync or MDM deployment templates/profiles |
| `CAP-025` | D10 | PostgreSQL multi-tenant RLS migrations (`FORCE ROW LEVEL SECURITY`) & pooled transactions | 3 | `NOT_FOUND` | `NOT_FOUND` | `018`–`021` unapplied in `docs/`, SQLite-only, `sqlite_master` guards fail on PG |
| `CAP-026` | D10 | Role-Based Access Control (RBAC) enforcement across all AIG admin/device/policy routes | 3 | `PARTIALLY_IMPLEMENTED` (core RBAC exists; `1/47` test fail) | `NOT_FOUND` (on AIG routes) | `deviceRoutes.ts` lacks permission checks; `rbac-authorization.test.ts` fails 1 case |
| `CAP-027` | D11 | Scalable ingestion metrics, dead-letter queue, worker/outbox durability & observability | 1 | `NOT_FOUND` | `NOT_FOUND` | Extension RAM outbox volatile; server synchronous SQLite bottleneck; no DLQ/SLO alerts |
| `CAP-028` | D12 | Automated unit, negative-security & synthetic DLP test harnesses | 2 | `PARTIALLY_IMPLEMENTED` | `PARTIALLY_IMPLEMENTED` | `25/34` T2 checks pass; `9` failures (`EVD-013`) |
| `CAP-029` | D12 | Live end-to-end browser extension & Playwright/WCAG 2.2 AA verification | 1 | `NOT_FOUND` | `NOT_FOUND` | Mock DOM tests only; no Chrome browser load test or WCAG audit on Shadow DOM dialogs |
| `CAP-030` | All | Management Admin Console UI & Enterprise Trust/Claim Governance | 1 | `NOT_FOUND` | `UI_ONLY` | Landing page card `CLM-015` + mock FEAT Sentinel only |

---

## Revision History
| Version | Date | Author | Summary |
|---|---|---|---|
| 1.0 | 2026-12-02 | Integrated Senior Review Panel (AI Audit Executor) | Stage B complete inventory across 19 categories, Mermaid flow diagram, and 30-item capability catalogue (`CAP-001`–`CAP-030`). |
