# SKANDA-AI-GUARDIAN-EXEC-003 — Root-Cause Analysis & Integration Evidence Audit (§7)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-RCA` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`, §7) |
| **Timestamp (IST)** | `2026-12-02T19:00:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Primary Evidence Run** | `exec-003/runs/revalidation/revalidation_results.json` · `exec-003/runs/p0-baseline/` |

---

## 1. Evidence Level Taxonomy (`E0`–`E5`)

- **`E0`**: Static source inspection / Git baseline / SQL AST / SHA-256 manifest.
- **`E1`**: Isolated single-function unit execution (`Local` / JSDOM / `:memory:`).
- **`E2`**: Synthetic / mocked harness execution (`app.handle`, SQLite `:memory:`, Express mini-router).
- **`E3`**: Real unmocked server application HTTP dispatch (`supertest` / loopback real `app`, no custom mock wrapper).
- **`E4`**: Real PostgreSQL engine (`RLS` under non-superuser role, real transaction GUC, real SQL migrations).
- **`E5`**: Live Chromium / Playwright MV3 extension end-to-end across real UI & browser transport.

---

## 2. Workstream Root-Cause Analyses (`WS-01` to `WS-05`)

### 2.1 `WS-01` — Auth, Device Trust, Capabilities, Activation Lock & Cryptography (`P0-02/03/04`)

1. **Defect 1A: Infinite Request Hang (`HTTP 599`) on All `policyRoutes` & `telemetryRoutes` (`AIA-FND-007` / `AIG-FND-005`)** `[FACT | Confidence: High]`
   - **Hypotheses Tested:**
     - *H1:* Network timeout or dead database pool inside auth middleware. *(Refuted — `controlProbeMs: 3ms` on `:200` with identical route shape minus middleware.)*
     - *H2:* Middleware factory `authenticateDevice(getDb)` is registered uninvoked as an Express handler `(req, res, next)` instead of `authenticateDevice(getDb)`. *(Confirmed.)*
   - **Root Cause:** `authenticateDevice` is a higher-order factory `(getDb) => async (req, res, next) => ...`. Registering `router.get('/...', authenticateDevice, ...)` passes `req` as `getDb`, ignores `res` and `next`, and returns the inner Promise middleware function to Express — which never invokes `next()` or `res.end()`.
   - **Defect Location:** `server/routes/policyRoutes.ts:102, 162, 201, 235`; `server/routes/telemetryRoutes.ts:89`.
   - **Verified Runtime Output (`E2`, `repro_phase0_verify.ts`):** `policyStatus: 599`, `telemetryStatus: 599` (timed out at 200 ms) vs `controlProbeStatus: 200` (`3 ms`).
   - **Contributing Factors:** Untyped `router.get` variadic middleware acceptance; zero `E3` supertest smoke tests (`Vitest` excludes server integration suites).
   - **Acceptance Criteria (`>= E3`):** Every policy/telemetry route passes `authenticateDevice(getActiveDb)` (invoked with DB getter), never hangs (>0 responses within `<100ms`), and rejects unauthenticated callers with `401`.

2. **Defect 1B: Permanent Tenant Lockout (`HTTP 423`) & Global Middleware Mis-Ordering on `deviceRoutes.ts` (`AIA-FND-008` / `AIG-FND-007`)** `[FACT | Confidence: High]`
   - **Hypotheses Tested:**
     - *H1:* `ActivationLockGuard` deliberately locks all tenants in dev mode. *(Refuted — probing an explicitly unlocked tenant `'tenant-unlocked-ex3'` STILL returned `423`.)*
     - *H2:* `deviceRoutes.ts` passes a bare string (`'system'`, `req.body.tenantId`) instead of an `ActivationScope` object `{ tenantId, environment }` to `ActivationLockGuard.assertUnlocked(scope, 'EXTERNAL_INTEGRATIONS')`. *(Confirmed.)*
   - **Root Cause:** Two compounded defects in `server/routes/deviceRoutes.ts`: (i) lines `43–51` pass a `string` where `assertUnlocked` destructures `scope.tenantId`, reading `undefined` and interpolating `"tenant 'undefined'"` even when the tenant is unlocked; (ii) lines `83–86` register `requireAigCapability` globally on `router.use(...)` BEFORE per-route `authenticateDevice(getActiveDb)` (`L199`), trusting unauthenticated headers/body (`req.body?.tenantId`) before device authentication runs.
   - **Verified Runtime Output (`E2`):** Unlocked tenant request yielded `{ status: 423, code: 'CAPABILITY_ACTIVATION_LOCKED', error: "Capability 'EXTERNAL_INTEGRATIONS' is LOCKED for tenant 'undefined'. Live operations fail closed." }`.
   - **Acceptance Criteria (`>= E3`):** Per-route auth (`authenticateDevice` / `requireAuth` + RBAC) runs strictly BEFORE capability/activation-lock middleware; typed `ActivationScope` object passed; unlocked tenant gets `200`/`401` (unauth), locked tenant gets `423` with real `tenantId`.

3. **Defect 1C: Device Auth Fail-Open When `db === null`, RAM Replay Cache & Optional DPoP `ath` (`AIG-FND-005`, `AIG-FND-006`, `AIG-FND-004`)** `[FACT | Confidence: High]`
   - **Root Cause:** `authenticateDevice(getDb)` accepts `getDb() === null` in `deviceAuthMiddleware.ts` (`dbNullFailOpen: { status: 200, body: { bypassed: true, userId: null } }`); `DeviceTokenService` (`server/services/aiGuardian/device/tokenService.ts:32-64, 349-391`) keeps ES256 keys in process RAM (blocking prod via `PRODUCTION_KEY_PROVISIONING_LOCKED`), only checks `payload.ath` when `if (payload.ath)` is truthy (`dpopMissingAthAccepted: true`), and falls back silently to `memoryReplayCache`; `telemetryRoutes.ts:1-101` computes no raw-body HMAC beyond DPoP.
   - **Acceptance Criteria (`>= E3`/`E4`):** Null DB / DB error fails closed `503` (never `200 bypassed: true`); mandatory DPoP `ath` binding & distributed SQL/Redis replay table; telemetry raw-body SHA-256 HMAC verified; KMS-backed key provider (no process-local signing keys in prod).

4. **Defect 1D: Unprotected Admin Device Routes & Platform RBAC Regression (`AIG-FND-008`, `AIG-FND-009`)** `[FACT | Confidence: High]`
   - **Root Cause:** `deviceRoutes.ts:95-140, 251-370` expose employee `user_id` attribution and fleet revocation with zero `requirePermission(...)` and no `EMPLOYEE_MONITORING` lock check (`deviceRoutes.ts` only checks `EXTERNAL_INTEGRATIONS`). Meanwhile, shared `src/utils/rbacFrontend.ts:425-427` spreads `[...canonicalPerms, ...roleDefaults]`, expanding restricted server permissions and breaking `tests/rbac-authorization.test.ts` (`46` passed, `1` failed at `src/utils/rbacFrontend.ts:426`, `EXIT 1`).
   - **Acceptance Criteria (`>= E3`):** `47/47` PASS on `tests/rbac-authorization.test.ts`; admin device endpoints enforce canonical `requirePermission` + `EMPLOYEE_MONITORING` lock + anonymised/scoped employee views.

5. **Defect 1E: Unencrypted Hex DEK Envelope Stub (`AIG-FND-003`)** `[FACT | Confidence: High]`
   - **Root Cause:** `server/services/aiGuardian/crypto/KeyProvider.ts:216, 233` defines `AzureKeyVaultCandidateProvider` which writes `"akv-wrap:" + plaintextDek.toString('hex')` and unwraps by slicing hex — zero Azure SDK encryption, zero confidentiality.
   - **Acceptance Criteria (`>= E3`):** Remove plaintext `akv-wrap:` stub; require live `@azure/keyvault-keys` / HSM wrap or explicit fail-closed `KeyProviderUnavailableError` when unconfigured (never emit plaintext DEKs).

---

### 2.2 `WS-02` — Multi-Tenant Isolation, PostgreSQL RLS & Cross-Tenant State (`AIA-FND-001`, `AIG-FND-002`)

1. **Defect 2A: Non-Tenant-Isolated ISO 42001 RAM Maps, Global `/suppliers` & `localStorage` Leak (`AIA-FND-001`)** `[FACT | Confidence: High]`
   - **Root Cause:** `server/iso42001Routes.ts` holds state in `7` process-global in-memory structures (`0` SQLite/PG tables: `sqliteIsoTables: 0`) and serves a static global `/suppliers` list (`suppliersIdenticalAcrossTenants: true`). On the frontend, `iso42001Service` persists systems under un-tenant-keyed `localStorage` key `['skanda_iso42001_systems']` (`localStorageLeaksAcrossTenantContexts: true`).
   - **Acceptance Criteria (`>= E4`/`E5`):** Zero RAM `Map` persistence for ISO 42001 domain entities; PostgreSQL tables with `FORCE ROW LEVEL SECURITY` and composite tenant foreign keys; tenant-scoped browser storage cleared on tenant switch.

2. **Defect 2B: PostgreSQL RLS Bypass Hazards (`003`–`016`) & Mocked Test Runner (`AIG-FND-002`)** `[FACT | Confidence: High]`
   - **Hypotheses Tested:**
     - *H1:* `server/db/rlsTestRunner.ts` proves multi-tenant PostgreSQL RLS isolation. *(Refuted — `E0` shows `rlsTestRunner.ts:1-80` executes against an `in-memory mockDatabase` (`E2`), not real PostgreSQL (`E4`).)*
   - **Root Cause (`E0` verified across official `001`–`017` SQL migrations):**
     1. Migrations `003`, `004`, `005`, `009`, `016` enable RLS (`ENABLE ROW LEVEL SECURITY`) **without `FORCE ROW LEVEL SECURITY`**, leaving table-owning roles immune to RLS.
     2. Migration `003:295` contains permissive null bypass `tenant_id IS NULL OR ...` inside policy predicate.
     3. Migration `013:374` declares `SECURITY DEFINER SET search_path = public` without non-privileged owner verification or safe tenant enforcement.
     4. Migration `009` previously referenced mismatched GUC `'app.current_tenant'` (later patched in `014`; `tenantGuard.ts:181-184` now sets both `app.tenant_id` and `app.current_tenant_id`).
   - **Environment Gate:** Live `E4` PostgreSQL execution is **`BLOCKED_BY_ENVIRONMENT` (`PRQ-01`)**.
   - **Acceptance Criteria (`>= E4`):** Real PostgreSQL non-superuser test proves cross-tenant `SELECT`/`INSERT`/`UPDATE`/`DELETE` returns `0` rows/throws; `FORCE ROW LEVEL SECURITY` on every tenant table; zero `IS NULL OR` predicates; zero unguarded `SECURITY DEFINER`.

---

### 2.3 `WS-03` — Database Schemas, Migrations, Telemetry PK & Persistent WORM (`AIG-FND-002`, `AIA-FND-003`, `AIA-FND-012`)

1. **Defect 3A: Zero Applied Schemas in Runtime SQLite & Unapplied Proposed Migrations (`AIG-FND-002`, `AIG-FND-019`)** `[FACT | Confidence: High]`
   - **Root Cause:** `data/skanda.sqlite` contains **`0`** AI Guardian tables (`sqliteAigTables: 0`) and **`0`** ISO 42001 tables (`sqliteIsoTables: 0`). Candidate migrations `018`–`021` remain unapplied in `docs/ai-guardian/proposed-migrations/`, with SQLite-only `sqlite_master` dialect assumptions and `AiGuardianPersistenceService.ts` stubbed in memory.

2. **Defect 3B: Cross-Workstream Migration Numbering Collisions & `021` Global PK Collision (`AIA-FND-012`)** `[FACT | Confidence: High]`
   - **Verified File Collisions (`E0` `baseline_capture.json`):**
     - Sequence `001`: `server/db/migrations/` vs `server/migrations/001_canonical_mysql.sql`
     - Sequence `017`: `server/db/migrations/` vs `docs/skanda-onboarding/proposed-migrations/` vs `docs/policy-procedure-remediation/PPG_003/migrations/`
     - Sequence `018`: `docs/ai-guardian/proposed-migrations/` (has commented `-- ALTER TABLE` RLS) vs `docs/skanda-onboarding/proposed-migrations/`
     - Sequences `019`–`021`: zero RLS statements.
   - **Telemetry PK Collision (`E2`, `revalidation_results.json`):** Migration `021` declares `PRIMARY KEY (event_id)` globally without `tenant_id` (`telemetryGlobalPkCollidesAcrossTenants: true` — Tenant B inserting an identical client-generated UUID/event ID collides with / overwrites / fails against Tenant A).
   - **Non-Destructive Resolution Strategy:** Assign globally monotonic canonical sequence numbers (`DEC-006`, sequential `>= 018+` in `server/db/migrations/`) without altering historical `001`–`017` files; change telemetry PK to composite `(tenant_id, event_id)`; uncomment and harden `FORCE ROW LEVEL SECURITY` across `018`–`021+`.

3. **Defect 3C: Non-Persistent In-Memory `CryptographicWormLedger` (`AIA-FND-003`)** `[FACT | Confidence: High]`
   - **Root Cause:** `server/services/CryptographicWormLedger.ts:28` stores all audit blocks exclusively in `private blocks: WormBlock[] = []` (`wormVerifyInRam: true`). Every restart erases tamper-evident audit history with `0` disk/DB persistence.
   - **Acceptance Criteria (`>= E4`):** Database-backed append-only table with trigger-enforced immutability (`UPDATE`/`DELETE` denied even for app role), tenant-scoped hash chaining (`tenant_id, sequence_no, prev_hash`), verified across simulated process restart.

---

### 2.4 `WS-04` — Unified AI Security Gateway & Out-of-Browser Bypass Elimination (`AIA-FND-009`, `AIG-FND-012`)

1. **Repo-Wide Uncontrolled AI Egress Inventory (`E0` Full Scan — `exec-003/runs/p0-baseline/ai_egress_lines.json`)** `[FACT | Confidence: High]`
   - While `ProviderRouter` (`Mode P` fail-closed `503`: `modePBlocks503: true`) and `OutboundDataProtection` (`RESTRICTED` payload block: `outboundProtectionBlocksRestricted: true`) **work when invoked**, **`6` live backend execution paths** bypass both completely (`usesGateway: false`):

| # | File Path | Verified Bypass Lines (`ai_egress_lines.json`) | Direct SDK / HTTP Target | Direct Env Keys Read | Uses Gateway? |
|---|---|---|---|---|---|
| 1 | `server.ts` | `L38`, `L523-527`, `L2569` | `@google/genai` (`GoogleGenAI`) | `GEMINI_API_KEY` | **No** (`false`) |
| 2 | `server/geminiAiChatRoutes.ts` | `L2`, `L12-16`, `L112`, `L221` | `@google/genai` (`GoogleGenAI`) | `GEMINI_API_KEY` | **No** (`false`) |
| 3 | `server/complianceNewsTickerRoutes.ts` | `L3`, `L8-12`, `L321` | `@google/genai` (`GoogleGenAI`) | `GEMINI_API_KEY` | **No** (`false`) |
| 4 | `server/meetingAiScopeRoutes.ts` | `L3`, `L11-14` | `@google/genai` (`GoogleGenAI`) | `GEMINI_API_KEY` | **No** (`false`) |
| 5 | `server/policyGenerationRoutes.ts` | `L16`, `L27-33` | `@google/genai` (`GoogleGenAI`) | `GEMINI_API_KEY` | **No** (`false`) |
| 6 | `server/services/PolicyDocxGenerator.ts` | `L100-112`, `L154-197` | `@google/genai` (even inside `case 'OPENAI'`!) + raw `fetch('https://api.anthropic.com/v1/messages')` | `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY` | **No** (`false`) |

   - **Root Cause:** Incremental feature routes instantiated raw `GoogleGenAI` SDKs or direct `fetch` calls using raw env vars (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`) rather than routing through a single sanctioned `ProviderRouter` + `OutboundDataProtection` + `AiEgressAudit` facade.
   - **Additional Bug Confirmed (`E0` `PolicyDocxGenerator.ts:154-197`):** `case 'OPENAI'` falls through / invokes `@google/genai` directly rather than an OpenAI client or gateway.
   - **Acceptance Criteria (`>= E3`):** Static CI lint/AST check forbids importing `@google/genai` or raw LLM vendor URLs outside `server/services/aiGateway/**`; all `6` paths route exclusively through `ProviderRouter` + `OutboundDataProtection` + `Mode P` enforcement; every egress request produces an immutable `WORM` + telemetry record.

---

### 2.5 `WS-05` — ISO 42001 SoD, Schema Validation & Honesty-in-Reporting (`AIA-FND-002`, `AIA-FND-010`, `AIA-FND-011`)

1. **Defect 5A: ISO 42001 SIA Segregation-of-Duties Self-Approval Bypass (`AIA-FND-002`)** `[FACT | Confidence: High]`
   - **Root Cause:** `server/iso42001Routes.ts:722, 741, 767` checks self-approval only if `req.body.approvedBy` is explicitly supplied; omitting `approvedBy` falls back to `approvedBy: user.name` and creates an approved SIA record (`HTTP 201`) in violation of Segregation of Duties (`siaOmittedApprovedByStatus: 201`).
   - **Acceptance Criteria (`>= E3`):** Approval transition requires explicit, distinct `approverId !== creatorId` recorded server-side from verified user identity; creating an SIA with omitted `approvedBy` either stays `DRAFT` or fails validation `400`/`403` when transition attempted by author.

2. **Defect 5B: Unvalidated Spread Overwrites Immutable Primary ID on `PUT /ai-systems/:id` (`AIA-FND-010`)** `[FACT | Confidence: High]`
   - **Root Cause:** `server/iso42001Routes.ts:679` merges `{ ...current[index], ...req.body }`, allowing client payload `req.body.id` (e.g. `'HIJACKED-EX3-ID'`) and tenant/audit fields to overwrite immutable server identity (`putOverwriteStatus: 200`, `putReturnedId: 'HIJACKED-EX3-ID'`).
   - **Acceptance Criteria (`>= E3`):** Strict allowlisted DTO validation (`zod`); immutable fields (`id`, `tenantId`, `createdAt`, `createdBy`) stripped/rejected; unknown ID returns `404`.

3. **Defect 5C: Split-Brain UI Metrics & Fabricated Compliance Scores (`AIA-FND-011`)** `[FACT | Confidence: High]`
   - **Root Cause:** ISO 42001 UI modules render static hardcoded strings `['99.98', 'Grade A+', '92.4', '99.98', '0.40%']` (`revalidation_results.json`) independent of real backend persistence state (`0/9` backed by persisted DB queries when DB empty), alongside incomplete keyboard/ARIA semantics (`E5` Playwright blocked by `PRQ-03`).
   - **Acceptance Criteria (`>= E5`):** Zero hardcoded/synthetic AIMS scores in non-demo runtime; every dashboard KPI sourced from real DB API or explicitly labelled `NOT_CONFIGURED` / `NO_ASSESSMENT_RECORDED`; WCAG 2.1 AA keyboard/ARIA verified in `E5`.

---

## 3. Targeted P1 Deep-Dive Verification (Directive §Step 5)

| Area | Phase 0 Evidence (`E0`–`E2`) | Root Cause / Exact Gap |
|---|---|---|
| **Extension DLP (`AIG-FND-011/014`)** | `E0`/`Design` (`EXEC_003_DLP_EVALUATION_PLAN.md`) | Prior benchmark (`59.26%` recall / `50%` FPR) used only `N=35` cases with zero Verhoeff (Aadhaar) or Luhn checksums, no SSN/IBAN/PHI/secret entropy, and no live MV3 `E5` execution. Requires stratified `n >= 139/class` corpus & Wilson 95% CI gates. |
| **Extension DOM Write-Back (`AIA-FND-004`, `AIA-FND-005`)** | `E0`/`E1` (`chatgpt.ts:60-64`, `revalidation_results.json`) | `chatgpt.ts:60` assigns `input.innerText = text` (DOM mutated) and then throws `ReferenceError: InputEvent is not defined` on `L61` under Node/JSDOM before returning `false` (`E5` real Chromium check blocked by `PRQ-03`). `DeepSeek` registered in `platforms.ts` but missing from `ADAPTER_MAP` (`deepseekAdapterMissing: true`). |
| **Policy Compiler Crash (`AIA-FND-006`)** | `E1` (`revalidation_results.json`) | `PolicyCompiler.normalizeRules` (`compiler.ts:64`) throws uncaught `TypeError` when a rule omits `.name` (`compilerCrashesOnMissingName: true`). |
| **Extension Background/Content Disconnect (`AIG-FND-010/013`)** | `E0` (`background.ts:130-199`, `content.ts:50-80`) | `background.ts:164` sets `egressDisabledInIncrement1: true` and buffers in `LocalStateStore`; `content.ts:50-80` invokes hardcoded `evaluateLocalPolicy()` ignoring `ExtensionPolicyStore`. |
| **PostgreSQL Multi-Tenancy (`AIG-FND-002`)** | `E0` (`sqlFiles` scan + `rlsTestRunner.ts:1-80`) | `003, 004, 005, 009, 016` enable RLS without `FORCE ROW LEVEL SECURITY`; `003:295` has `tenant_id IS NULL OR`; `013:374` has `SECURITY DEFINER SET search_path = public`; `rlsTestRunner.ts` only mocks (`E2`). |

---

## 4. Integration Evidence Audit (Directive §Step 6)

Many prior `SKANDA-AI-ASSURANCE-001` / `EXEC-001` / `EXEC-002` checks passed inside mocked wrappers or narrowly scoped configs. Phase 0 classifies every baseline test mechanism by true Evidence Level:

| Artefact / Test Suite | Prior Claim / Assumption | Actual Mechanism Observed in Phase 0 | True E-Level | Blocking Gap to Reach Required `E3`–`E5` |
|---|---|---|---|---|
| `npx vitest run` (`14/14` files, `29/29` tests) | Broad platform test pass | `vitest.config.ts` includes ONLY `tests/ui/**` & `tests/unit/**` (uses `:memory:` / mocks, excludes `security-architecture-v2.test.ts`) | **`E1`/`E2`** | Integration, security, DB, and RBAC suites excluded from default Vitest run |
| `npx tsx tests/rbac-authorization.test.ts` | Platform RBAC verified in `HEAD` | Fails in dirty WT (`46` pass / `1` fail at `rbacFrontend.ts:426`, `EXIT 1`) | **`E1`/`E2`** | Requires `WP-R1-09` fix + `DEC-001` branch/WT reconciliation |
| Express `app.handle` HTTP probes (`p2`/`p3`/`p4` assurance scripts & `repro_phase0_verify.ts`) | Live HTTP API verification | Runs routers via manual `app.handle` or isolated Express router — skips real `server.ts` bootstrap, global middleware order, cookie/CORS/body parsers | **`E2`** | **Blocked by `O-23` / `DEC-005`**: `server.ts:7439` unconditionally invokes `startServer()` and does **not** export `app` |
| `server/db/rlsTestRunner.ts` | PostgreSQL tenant isolation test | Uses `in-memory mockDatabase` (`rlsTestRunner.ts:1-80`); zero PG SQL parser/RLS execution | **`E2`** | **Blocked by `PRQ-01`**: `psql`, `postgres`, `docker` absent on host |
| Extension JSDOM / `ExtensionPolicyStore` checks | Extension write-back & redaction verification | Executed without Chromium/MV3 Service Worker/real DOM/network (`ReferenceError: InputEvent` on `chatgpt.ts:61`) | **`E1`/`E2`** | **Blocked by `PRQ-03`**: `playwright` absent from `node_modules` |
| Existing `validatePhase12*` / `validatePhase14*` | Legacy validation scripts | Mutate persistent repo JSON files (`data/continuous_compliance_db.json`, etc.) | **`E2` (`MUTATING`)** | **Deferred (`PRQ-06`)**: prohibited without human sign-off |

**[RECOMMENDATION | Confidence: High]:** Approving `DEC-005` (`export app` with `if (require.main === module)` guard on `startServer()` in `server.ts`) is mandatory at the start of remediation so all `WS-01`–`WS-05` API fixes can be verified at true **`E3`** rather than `E2`.
