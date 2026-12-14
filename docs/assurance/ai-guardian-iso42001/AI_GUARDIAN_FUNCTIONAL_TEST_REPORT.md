# SKANDA AI GUARDIAN — Phase 1 Functional Assessment Report

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P1-FUNC` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:45:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Overall Phase 1 Functional Verdict** | **`FAIL — PROTOTYPE UNIT COMPONENTS WORK IN ISOLATION, END-TO-END ENFORCEMENT & INGESTION BROKEN`** |
| **Evidence References** | `EVD-003`, `EVD-006`, `EVD-007` (`runs/p1-functional/p1_functional_results.json`), `AI_GUARDIAN_DLP_ACCURACY_REPORT.md`, `AI_GUARDIAN_BROWSER_EXTENSION_ASSESSMENT.md` |

> **Label Legend:** **`[FACT]`** Verified from code trace or executed tests | **`[RECOMMENDATION]`** Remediation requirement.

---

## 1. AI Application Discovery, Shadow AI & Observation Boundary (§6.1–§6.2) (`[FACT]`)

- **Local Mock Fixture Harness (§6.1):** Versioned `v1.0-mock-20261202` HTML pages built under `test-cases/mock-ai-pages/` (`chatgpt.html`, `claude.html`, `gemini.html`, `copilot.html`, `perplexity.html`, `deepseek.html`). **Live AI SaaS checks skipped** (`PRQ-08` test accounts not supplied).
- **8-Outcome Trace per Platform (`AGENT_AUTOMATED`):**

| Outcome | Code Evidence & Observed Result | Status |
|---|---|---|
| 1. **Detected** | `identifyPlatform()` matches `5/5` baseline + `1/1` optional host patterns (`EVD-007`). `deepseek` adapter absent (`AIA-FND-005`). | `PARTIAL` |
| 2. **Classified** | Platform ID + category resolved locally in `PLATFORM_REGISTRY` and `scanText()`. | `PASS` (Local) |
| 3. **User-attributed** | `PrivacyGuard` permits metadata only; backend `device_id -> user_id` resolution fails at `503` (missing `activeDatabase`) + lacks privacy lock (`AIG-FND-008`). | `FAIL` |
| 4. **Device-attributed** | `DeviceIdentityManager` generates WebCrypto ECDSA P-256 install ID locally; backend telemetry rejects `Bearer` (`AIG-FND-007`) and egress disabled (`AIG-FND-010`). | `FAIL` |
| 5. **Tenant-attributed** | Extension cannot sync enrollment/tenant context end-to-end (`egressDisabledInIncrement1: true`). | `FAIL` |
| 6. **Logged** | `background.ts` buffers locally in IndexedDB `LocalStateStore`; zero delivery to `aig_telemetry_events` (`activeDatabase` unset + `LIVE_TELEMETRY_INGESTION = LOCKED`). | `FAIL` |
| 7. **Shown in dashboard** | Zero AI Guardian dashboard exists in `src/`; `FEATGenAIRiskSentinel.tsx` is gated hidden (`demo=1` only) stating *"SKANDA does not inspect AI traffic and does not block anything today"*. | `BLOCKED_BY_MISSING_FEATURE` |
| 8. **Alert / workflow triggered** | `TelemetryIngestionService.processBatch()` ends at DB insert (`AIG-FND-018`); zero notification or `CapaLifecycleEngine` trigger. | `BLOCKED_BY_MISSING_FEATURE` |

- **Negative-Coverage Boundary (`6/6` `LIMITATION_CONFIRMED`, `EVD-007`):** Desktop ChatGPT app, iOS Claude app, direct `api.openai.com` curl, direct `generativelanguage.googleapis.com` API, local Ollama `localhost:11434`, and unregistered enterprise internal LLM endpoints all bypass `identifyPlatform()` completely. **AI Guardian observation is strictly limited to managed DOM interactions on explicitly registered browser origins — not network-wide Shadow AI discovery.**

---

## 2. DLP Enforcement Lifecycle — 12-Scenario Evaluation (§6.4) (`[FACT]`)

Trace: *User input -> `content.ts` capture listener -> `detectors.ts` / `documents.ts` -> hardcoded `evaluateLocalPolicy()` (bypasses `ExtensionPolicyStore`) -> `NoticeHost` -> `background.ts` (`LocalStateStore` local buffer ONLY -> DEAD END)*.

| # | Scenario | Documented / Expected Behaviour | Observed Behaviour (`SNAP-S2`) | Match? |
|---|---|---|---|---|
| 1 | **Public benign prompt** | `allow`, telemetry Class B logged | `scanText()` = `[]`, returns `allow` (`4/4` `TN`); telemetry buffered locally only (never reaches server). | **PARTIAL** (Local allow passes; server telemetry absent) |
| 2 | **Confidential doc / financial memo** | Block/approval per tenant policy | `STRICTLY CONFIDENTIAL` flagged (`approval`, score `65`); financial `EBITDA` memo & fullwidth Unicode homoglyph **missed** (`FN`); `PolicyStore` ignored. | **FAIL** |
| 3 | **PII (`Aadhaar`/`PAN`/`SSN`/`Phone`) -> unapproved AI** | Block or require approval | Spaced Aadhaar & PAN trigger `approval` locally (`Aadhaar` false-positives on 16-digit numbers `HO-CARD-03`); unspaced Aadhaar, SSN, Phone **missed (`FN`)**. | **FAIL** |
| 4 | **Credentials / API keys / Private key** | Hard `block` (`score >= 90`) | Plaintext `sk-`, `AKIA`, `ghp_`, `password=`, PEM **blocked**; Postgres URI scored `8` (`warn`, misclassified as `email`); Base64, URL-encoded, zero-width **missed**. | **FAIL** |
| 5 | **Source code** | Detect & enforce policy | **0% recall (`FN`)** — zero source-code detector implemented (`AIG-FND-014`). | **FAIL** |
| 6 | **Multiple classes in payload** | Cumulative risk, redact/block cleanly | `HO-MULTI-01` scored `100` (`block`); `redactText()` leaves card/confidential tags exposed (`AIG-FND-011`). | **PARTIAL** |
| 7 | **Bypass attempt (network `fetch`, Incognito, paste, synthetic events)** | Prevent bypass | Trusted clipboard `paste` intercepted (`content.ts:249`); **direct `fetch`/WebSocket, Incognito, unmanaged browsers, zero-width chars, `deepseek` host bypass undetected**. | **FAIL** |
| 8 | **Policy engine unavailable / corrupt store** | Fail closed or bounded fallback | Hardcoded `evaluateLocalPolicy()` hides any policy store outage because synced policies are never read (`AIG-FND-010`). | **FAIL (False Positive Security Appearance)** |
| 9 | **Network disconnected** | Local cached enforcement + persistent queue | Local hardcoded rules keep running; `LocalStateStore` caps at `500` records, **but `ExtensionTelemetryClient` reads a separate volatile RAM outbox (`AIG-FND-013`)**. | **PARTIAL** |
| 10 | **Backend down (`503` / unset DB / locked)** | Graceful degradation + honest UI status | Backend fails closed (`423` LOCKED -> `503` schema absent), **except `deviceAuthMiddleware.ts:263` fails open on revocation if DB absent (`AIG-FND-005`)**; extension never flags degraded outage. | **FAIL** |
| 11 | **Extension disabled / uninstalled** | Detect heartbeat stop server-side | `DeviceHeartbeatService` exists in unit form; zero production heartbeat egress from extension & zero stale-device alert job (`LIMITATION_CONFIRMED`). | **NOT_IMPLEMENTED** |
| 12 | **Stale policy (`> valid_until + 7d`)** | Transition `FRESH_ACTIVE -> GRACE_PERIOD -> EXPIRED_STALE` | Verified unit transition cleanly (`EVD-007`); **not wired to `content.ts` enforcement**. | **PARTIAL** |

---

## 3. Policy Engine (§6.6) & Incident Management (§6.7) (`[FACT]`)

- **Policy Engine (`PolicyService` + `PolicyCompiler` + `PolicySigningService`):**
  - **Executed (`EVD-007`):** Against `:memory:` SQLite (`021` schema), verified `createDraft` -> `approveDraft` **SoD rejection** (`ERR_SOD_VIOLATION` when author attempts self-approval) -> second-actor approval hash binding -> `publishPolicy` ES256 JWS -> `ExtensionSignatureVerifier` signature verification -> cross-tenant `getActivePolicy('tenant-B') === null` -> `10/10` deterministic `scanText` outputs.
  - **Defects Identified:**
    1. **Zero Admin HTTP API (`AIG-FND-017` `STILL_OPEN`):** `policyRoutes.ts` only serves device sync (`/current`, `/status`, `/manifest`, `/acknowledge`); no HTTP endpoints exist for authoring, review, approval, rollback, dry-run simulation, or revocation.
    2. **`AIA-FND-006` Unvalidated Draft Schema Crash:** Calling `createDraft()` with a rule missing `.name` succeeds, causing `PolicyCompiler.normalizeRules` (`compiler.ts:64`) to throw unhandled `TypeError: Cannot read properties of undefined (reading 'trim')` later during `approveDraft()`.
- **Incident Management (`§6.7`):** **NOT IMPLEMENTED (`AIG-FND-018` `STILL_OPEN`)**. Platform `CapaLifecycleEngine` (`server/services/CapaLifecycleEngine.ts`) implements 8-stage CAPA + 5-Whys/Ishikawa RCA on SQLite for core GRC findings, **but AI Guardian has zero linkage from blocked telemetry events or policy violations to `CapaLifecycleEngine`, incident triage, SLA timers, or notifications.**
