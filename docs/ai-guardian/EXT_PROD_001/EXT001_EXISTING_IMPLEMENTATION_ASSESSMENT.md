# SKANDA AI GUARDIAN — BROWSER EXTENSION ENTERPRISE PRODUCTION COMPLETION
## PHASE 1: EXISTING IMPLEMENTATION ASSESSMENT, THREAT MODEL & STATIC FEASIBILITY

**Document Identifier:** `SKD-AIG-EXT-PROD001-DOC-002`  
**Directive:** `SKANDA-AIG-EXT-PROD-001 (v2)` (§0.3, §1, §4, §5, §8.4, §22–§23)  
**Operating Mode:** `MODE D` | **Gate 0 Path:** `PATH_B (BLOCKED_NO_AUTHORIZATION)`  
**Git Branch / HEAD:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)  
**Extension Source Fingerprint (46 files, sorted normalized paths):** `32F151A053F73DAEFE2ABB480BB3E19AB2DC9CA0D19C24B1B5616355758966C4`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Premises Register (`EXT-PR-01` to `EXT-PR-07`)

| Premise | Brief Subject (§0.3) | Verdict | Direct Verification Evidence |
| :--- | :--- | :---: | :--- |
| **`EXT-PR-01`** | Governance folders (`PROD_001/`, `SECURITY_CONTAINMENT_SC01_HR01/`, `P0_3_INDEPENDENT_ASSURANCE/`, `adr/`, `proposed-migrations/`) | **`VERIFIED`** | All 5 folders verified present; digests recorded in `PROD_001/EVIDENCE_MANIFEST.md`; `AIG-DEC-001..008` & `AIG-GATE-03` all `PENDING_HUMAN_DECISION`; all 9 ADRs (`ADR-001..009`) `Proposed`; proposed migrations `018..021` unapplied. |
| **`EXT-PR-02`** | Extension structure & WXT build system | **`VERIFIED`** | WXT v0.20.6 + TypeScript 5.8.3 in `extension/package.json`; `extension/wxt.config.ts` compiles entrypoints `background.ts`, `content.ts`, `options/index.html`, `options/main.ts`. There is **no** `popup/` or `offscreen/` entrypoint. Built artifact exists at `extension/.output/chrome-mv3/manifest.json`. |
| **`EXT-PR-03`** | "45/45 mocked extension tests" location, mocks, pass status | **`VERIFIED`** | All 9 files reside in `extension/tests/*.test.ts`. Copied `extension/` cleanly to scratch (`scratch/ext-test-copy/`) and ran `npx tsx --test` -> **45/45 PASS, 0 fail, 0 skipped**. `adapters.test.ts` mocks DOM via `MockElement`; `enrollmentClient.test.ts` uses mock endpoints; `manifest.test.ts` inspects `.output/chrome-mv3/manifest.json` only. |
| **`EXT-PR-04`** | Six platforms (ChatGPT, Claude, Gemini, Microsoft Copilot, Perplexity, DeepSeek) completeness & hosts | **`VERIFIED`** | `extension/lib/registry/platforms.ts` registers 6 IDs: 5 `BASELINE` (`chatgpt`: `chatgpt.com/*`, `chat.openai.com/*`; `claude`: `claude.ai/*`; `gemini`: `gemini.google.com/*`; `copilot`: `copilot.microsoft.com/*` consumer web chat only — **M365 Copilot / Edge sidebar explicitly unreachable**; `perplexity`: `www.perplexity.ai/*`, `perplexity.ai/*`) and 1 `OPTIONAL` (`deepseek`: `chat.deepseek.com/*`). Only the 5 `BASELINE` platforms have adapters in `extension/lib/adapters/index.ts`; **`deepseek` has no adapter (`getAdapterForPlatform('deepseek') === null`) and is `NOT_SUPPORTED`**. |
| **`EXT-PR-05`** | Backend contracts (enrollment, DPoP, policy distribution/signing, telemetry, revocation) | **`VERIFIED`** | Backend routers exist (`deviceRoutes.ts`, `policyRoutes.ts`, `telemetryRoutes.ts`) at **`IMPLEMENTED_DEV_ONLY` / `LOCKED`** (`ActivationLockGuard` returns HTTP `423`; `SchemaPresenceGuard` returns HTTP `503` until proposed `020`/`021` are deployed; `device/tokenService.ts` uses ephemeral process-local EC keys and fails closed in `PRODUCTION`; `KeyProvider.ts` AKV provider is mock-only). Device revocation (`POST /:id/revoke`) and policy `REVOKED` state exist in code. Local testing requires disposable SQLite + dev flags + applying proposed `018/020/021` (never on authoritative DB). |
| **`EXT-PR-06`** | Existing storage, crypto, worker/offscreen, messaging, CSP & permissions | **`VERIFIED`** | IndexedDB (`storage/db.ts`, `policy/store.ts`, `crypto/deviceKey.ts`); extractable=`false` WebCrypto ECDSA P-256 (`deviceKey.ts`); **no offscreen document or parser worker**; schema-validated Chrome messages (`messages/types.ts` + sender check `background.ts:106-119`); CSP `"script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"`; permissions `['storage', 'alarms']`; narrowed `host_permissions` + `https://api.skanda.io/*`. |
| **`EXT-PR-07`** | Pre-existing `docs/ai-guardian/EXT_PROD_001/` records | **`VERIFIED`** | Directory did not exist before execution (`EXT_PROD_001 exists: false`); zero prior files overwritten. |

---

## 2. Threat Model and Claim Scope (§4)

1. **Intended Security Role:** The browser extension acts solely as a **local guardrail** to reduce inadvertent or careless disclosure of sensitive patterns through supported generative AI web interfaces running inside a **managed enterprise browser**.
2. **Explicit Non-Guarantees / Out-of-Scope Threats:**
   - Does **not** stop a determined user from exfiltrating data via unmanaged browsers, alternate browser profiles, OS clipboard outside the browser, desktop apps, developer tools, screenshots, mobile devices, or manual retyping.
   - Does **not** protect against a local workstation administrator who can uninstall/tamper with unpacked/non-forced extensions, clear IndexedDB, or modify local files.
   - **Host page scripts and DOM environments are untrusted** (`window.postMessage`, page JS mutating DOM/styles, synthetic non-trusted DOM events). Even closed Shadow DOM (`noticeHost.ts:13-14`) is explicitly documented as UI isolation rather than a hard security boundary against pre-loaded hostile page scripts.
3. **Technical Boundary Limits:**
   - **Enforcement Boundary:** Chrome Manifest V3 cannot cleanly rewrite arbitrary outbound HTTP request bodies across third-party web apps; interception is strictly **DOM capture-phase** on verified interaction paths.
   - **Key Storage Boundary:** `WebCrypto` `extractable: false` private keys in `deviceKey.ts` prevent raw key extraction by JS (`software-bound`), **not** OS profile cloning or workstation compromise, and provide **no TPM / Secure Enclave hardware attestation**.
   - **Anti-Rollback Boundary:** Monotonic policy sequences (`signatureVerifier.ts`, `store.ts`) rely on local IndexedDB state that a local administrator could wipe; risk is partially mitigated only by browser forced-installation policies and server-side policy acknowledgment auditing (`policy/acknowledge`).
4. **Prohibited Product Claims (§4.3):** UI text, badges, and documentation **must NEVER** claim that the organization is `"protected"` globally, that `"data loss is prevented"`, or that `"all AI usage is controlled"`.

---

## 3. Existing Implementation Architecture & Generated Dependency Map (§5.1)

Generated by script (`scratch/audit_ext.cjs`) across all **46 files** in `extension/`:

### 3.1 Entrypoints & Runtime Graph
- `extension/entrypoints/background.ts` (200 lines) -> imports `../lib/crypto/deviceKey`, `../lib/storage/db`, `../lib/messages/types`, `../lib/privacy/dataClasses`, `../lib/registry/platforms`, `../lib/utils/logger`
  - **Observation:** Zero runtime import of `../lib/enrollment/client`, `../lib/policy/*`, or `../lib/telemetry/*`.
- `extension/entrypoints/content.ts` (377 lines) -> imports `../lib/registry/platforms`, `../lib/adapters`, `../lib/detectors`, `../lib/documents`, `../lib/ui/noticeHost`, `../lib/privacy/dataClasses`, `../lib/types`, `../lib/adapters/types`, `../lib/utils/logger`
- `extension/entrypoints/options/main.ts` (151 lines) + `index.html` (2 lines) -> imports `../../lib/registry/platforms`, `../../lib/messages/types`
- **Absent Entrypoints:** No `entrypoints/popup/` (browser action popup missing) and no `entrypoints/offscreen/` (isolated attachment worker missing).

### 3.2 Library & Test Graph
- **Adapters (`extension/lib/adapters/`):** `types.ts` (56L) <- `chatgpt.ts` (81L), `claude.ts` (72L), `copilot.ts` (75L), `gemini.ts` (71L), `perplexity.ts` (71L) <- `index.ts` (32L, also imports `../registry/platforms`).
- **DLP / Classification / Docs (`extension/lib/`):** `types.ts` (41L) <- `detectors.ts` (55L) <- `documents.ts` (87L). `destinations.ts` (34L) <- `./registry/platforms` (149L). `privacy/dataClasses.ts` (125L), `ui/noticeHost.ts` (324L), `utils/logger.ts` (80L).
- **Orphaned Backend Client / Policy / Outbox Modules (tested in `extension/tests/*`, unimported by entrypoints):**
  - `lib/enrollment/client.ts` (270L -> `../crypto/deviceKey`)
  - `lib/policy/`: `types.ts` (80L) <- `baselinePolicy.ts` (70L) <- `store.ts` (254L) <- `manifestManager.ts` (89L); `client.ts` (132L -> `../enrollment/client.js`); `signatureVerifier.ts` (202L); `lifecycle.ts` (192L -> `store.js`, `manifestManager.js`, `signatureVerifier.js`, `client.js`)
  - `lib/telemetry/`: `types.ts` (47L), `outbox.ts` (107L) <- `client.ts` (109L -> `../enrollment/client.js`, `./outbox.js`, `./types.js`)
- **Tests (`extension/tests/`, 9 files):** `adapters.test.ts`, `characterization.test.ts`, `cryptoIdentity.test.ts`, `domSecurity.test.ts`, `enrollmentClient.test.ts`, `manifest.test.ts`, `policyLifecycle.test.ts`, `privacy.test.ts`, `telemetryOutbox.test.ts`.
- **Built Manifest (`extension/.output/chrome-mv3/manifest.json`):** MV3, `permissions: ["storage", "alarms"]`, `host_permissions` (7 baseline patterns + `https://api.skanda.io/*`), `optional_host_permissions: ["https://chat.deepseek.com/*"]`, `content_scripts` matching 7 baseline URL patterns at `document_start`, `options_ui.open_in_tab: false` (note: diverges from `wxt.config.ts:15` `open_in_tab: true`).

---

## 4. Phase 1 Findings & Vulnerability Register (§1.4, §5.2)

| Finding ID | Severity | Area | File & Line Evidence | Verified Finding & Impact |
| :--- | :---: | :--- | :--- | :--- |
| **`EXT-F-01`** | **CRITICAL** | False Protected State | `background.ts:85-88`, `background.ts:157-166` | Sets badge `'ON'` and reports `status: 'ACTIVE'` whenever local key initialization succeeds — regardless of `egressDisabledInIncrement1: true`, zero backend enrollment, zero signed policy verification, and zero live platform validation. |
| **`EXT-F-02`** | **CRITICAL** | Trust Root & Unsigned Manifest | `manifestManager.ts:17-53` | `PINNED_ROOT_TRUST_KEY_JWK` contains literal placeholder coordinates (`x: '...a_bCdEfGhIjKlMnOpQrSt'`, `y: '...b_cDeFgHiJkLmNoPqRsTu'`), AND `processInboundManifest()` takes plain JSON `ExtensionTrustManifest` directly and persists it without verifying any JWS signature against the root key. |
| **`EXT-F-03`** | **CRITICAL** | Dev Endpoints in Client Libs | `policy/client.ts:11`, `telemetry/client.ts:13` | `POLICY_BASE_URL` and `TELEMETRY_BASE_URL` hardcode `'http://localhost:3000/api/v1/ai-guardian/...'` (cleartext dev localhost), mismatched with `enrollment/client.ts:22` (`https://api.skanda.io/...`) and absent from built `manifest.json` checks in `manifest.test.ts:45-57`. |
| **`EXT-F-04`** | **CRITICAL** | Dead Redact Path / Unverified State | `content.ts:50-94`, `content.ts:122`, `content.ts:200-237` | `evaluateLocalPolicy()` returns only `'block' \| 'approval' \| 'warn' \| 'allow'`, leaving the `'redact'` branch (`line 200`) dead/unreachable at runtime; `policyVersion` is hardcoded `'1.0.0'` (`line 122`). |
| **`EXT-F-05`** | **HIGH** | Silent Attachment & Paste File Leaks | `content.ts:253,287-288,329,366`, `documents.ts:79-85` | `submit` only checks `<input type="file">` inside `<form>`. Missing listeners on `input[type=file]` `change`, drag-and-drop `drop`, and clipboard `paste` `files` (critical when AI web UIs upload attachments immediately on selection). Non-form `Enter` (`line 329`) and button `click` (`line 366`) pass `files = []`. Binary formats (`pdf`, `docx`, `xlsx`) are stripped/uninspectable with no offscreen worker parser. |
| **`EXT-F-06`** | **HIGH** | Lifecycle & Bypass Fragility | `content.ts:144,314-318,334` | Single boolean `isEvaluating` drops overlapping interactions; `keydown` Enter inside a `<form>` skips interception (`if (form) return`), assuming React/SPA apps trigger native form `submit`; resume dispatches an untrusted synthetic `KeyboardEvent` (`line 334`) often ignored by web apps; zero `MutationObserver` or Shadow DOM handling for SPA composer swaps. |
| **`EXT-F-07`** | **HIGH** | Unwired Backend Integration | `background.ts:15-20,194-199` | Enrollment (`enrollment/client.ts`), policy lifecycle/signing (`policy/*`), and telemetry flush (`telemetry/*`) are completely unreferenced by `background.ts`; `onPeriodicAlarm` only logs buffered outbox count. |
| **`EXT-F-08`** | **HIGH** | Volatile Worker State & DPoP Gap | `enrollment/client.ts:36-38`, `telemetry/outbox.ts:18-20`, `policy/client.ts:38-40`, `telemetry/client.ts:47-49` | Enrollment `activeContext`, telemetry `queue`, and `sequenceCounter` exist only in JS memory and reset whenever Chrome terminates the MV3 service worker. `policy/client.ts` and `telemetry/client.ts` send `Authorization: Bearer` without the `DPoP` sender-constrained header required by `deviceAuthMiddleware.ts`. |
| **`EXT-F-09`** | **HIGH** | Platform Parity Gap (`DeepSeek`) | `platforms.ts:88-97`, `adapters/index.ts:21-27` | `deepseek` is declared `OPTIONAL` in `PLATFORM_REGISTRY` with `adapterId: 'deepseek-adapter'`, but `ADAPTER_MAP` implements only 5 platforms (`getAdapterForPlatform('deepseek') === null`). |
| **`EXT-F-10`** | **MEDIUM** | Duplicate Logic & Dual Outboxes | `adapters/*.ts`, `storage/db.ts` vs `telemetry/outbox.ts`, `privacy/dataClasses.ts` vs `telemetry/types.ts` | All 5 adapters duplicate identical `extractPromptText` / `writeBackText` methods. Two separate outbox queues (`LocalStateStore` 500-cap IndexedDB vs `ExtensionTelemetryOutbox` 1000-cap memory) and two telemetry payload schemas coexist without consolidation. |
| **`EXT-F-11`** | **MEDIUM** | Missing Popup UI & Notice Gaps | `entrypoints/`, `wxt.config.ts:15`, `options/main.ts` | No `popup` entrypoint exists; `open_in_tab` differs between `wxt.config.ts` (`true`) and `.output/chrome-mv3/manifest.json` (`false`). No WCAG 2.2 AA validation, light/dark parity, or owner-supplied privacy/notice strings exist. |
| **`EXT-F-12`** | **MEDIUM** | Mocked Test Blind Spots | `extension/tests/adapters.test.ts`, `enrollmentClient.test.ts`, `manifest.test.ts` | Tests pass 45/45 using `MockElement` DOM, mock HTTP transport, and static JSON checks only. Zero real Chromium browser tests, network request abort/canary tests, precision/recall corpus metrics, or live SPA tests exist. |
| **`EXT-F-13`** | **MEDIUM** | Host Matching & Wildcard Consistency | `platforms.ts:134-142` | `identifyPlatform()` strips `www.` and allows arbitrary subdomains via `.endsWith('.' + patternHost)`, which can mismatch exact host patterns declared in `manifest.json` (`host_permissions`). |
| **`EXT-F-14`** | **LOW** | Unused CSP Directives & Unbounded Storage | `wxt.config.ts:21`, `storage/db.ts:100-172` | CSP allows `'wasm-unsafe-eval'` while no WASM binary/worker is present. Dedupe cache expiration pruning and IndexedDB quota recovery under corruption need end-to-end verification in Chromium. |

---

## 5. Static Platform Feasibility Record (§8.4 & §1.2)

*(Per §8.4, this static baseline precedes any authorized Phase 3 live validation. Support status uses §1.2 strictly: no platform is `SUPPORTED` or `EXPERIMENTAL` without browser validation.)*

| Platform & ID | Hostnames in Registry | Current Support State (§1.2) | Static Adapter Completeness | Pre-Submit Network / Upload-on-Attach Risk (Static) | Composer Redaction & Interception Feasibility (Static) |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **ChatGPT** (`chatgpt`) | `https://chatgpt.com/*`, `https://chat.openai.com/*` | **`NOT_VERIFIED`** | Prompt, Submit button selectors coded (`chatgpt.ts`). No attachment-change, drop, or streaming-state hooks. | High risk of immediate attachment upload on file picker `change`/drag-drop and draft autosave requests outside DOM `submit`. | Native React value setter used for `<textarea>` (`chatgpt.ts:42-48`); ProseMirror `<div contenteditable="true">` writeback via `innerText` (`line 60`) risks desyncing framework state without real browser validation. |
| **Claude** (`claude`) | `https://claude.ai/*` | **`NOT_VERIFIED`** | ProseMirror selector, `Send Message` button coded (`claude.ts`). No attachment/project upload hooks. | High risk of immediate artifact/file upload on selection/paste before Send. Non-form SPA `keydown` / button handlers may bypass form `submit`. | `contenteditable` ProseMirror (`claude.ts:51-52`) mutated via `innerText`; requires live ProseMirror transaction/clipboard verification. |
| **Google Gemini** (`gemini`) | `https://gemini.google.com/*` | **`NOT_VERIFIED`** | `rich-textarea div[contenteditable="true"]`, Send button coded (`gemini.ts`). | Custom Angular/Web Components (`rich-textarea`) with Shadow DOM risk; file upload often triggered via upload picker before prompt submit. | Mutation of `innerText` may fail Angular form-control dirty/value propagation without live event validation. |
| **Microsoft Copilot (Consumer Web)** (`copilot`) | `https://copilot.microsoft.com/*` | **`NOT_VERIFIED`** | Consumer web selectors coded (`copilot.ts`). Explicitly excludes enterprise M365 surfaces (`platforms.ts:73`). | Separate consumer vs enterprise auth/hosts (`m365.cloud.microsoft`, `copilot.cloud.microsoft` **not** registered). Upload-on-attach unverified. | Consumer textarea/contenteditable writeback (`copilot.ts:45-56`) unverified against live web app. |
| **Microsoft 365 Copilot & Edge Sidebar** | *None registered* | **`NOT_SUPPORTED`** | Out of extension DOM reach (`platforms.ts:73`). | Office embedded add-ins and Edge native sidebar run outside third-party extension host DOM scope. | **Infeasible via browser extension content scripts.** |
| **Perplexity AI** (`perplexity`) | `https://www.perplexity.ai/*`, `https://perplexity.ai/*` | **`NOT_VERIFIED`** | Generic `textarea[placeholder*="Ask"]`, submit button coded (`perplexity.ts`). | File upload on selection and URL/focus telemetry unverified. | React textarea writeback in `perplexity.ts:41-44` omits prototype descriptor setter fallback (`line 42` sets `.value` directly), risking React state reversion. |
| **DeepSeek** (`deepseek`) | `https://chat.deepseek.com/*` (`OPTIONAL`) | **`NOT_SUPPORTED`** | Registered in `PLATFORM_REGISTRY` (`platforms.ts:88-97`), **zero adapter class** in `adapters/index.ts`. | Unassessed; `getAdapterForPlatform('deepseek')` returns `null`. | Requires adapter implementation + live/fixture validation before any support claim. |

---

## 6. Scratch Test Execution Record (§1.5, §20)

| Attempt | Environment | Command | Executed | Passed | Failed | Skipped | Not Run | Notes / Limits |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1 | Scratch copy (`scratch/ext-test-copy/`), Node.js v22 + `tsx --test` | `npx tsx --test` across all 9 `extension/tests/*.test.ts` files | 45 | 45 | 0 | 0 | 0 | Authoritative DB untouched (`BB650343...`). Tests rely on `MockElement`, mock enrollment HTTP responses, and Node WebCrypto; no live browser or backend process exercised. |

---

## 7. Extension Release Gates `EXT-01` to `EXT-21` (§22)

| Gate | Requirement | Evidence Class | Status | Blocking Cause |
| :---: | :--- | :--- | :---: | :--- |
| **`EXT-01`** | Programme & Extension Increment Authorization | `HUMAN_DECISION` | **`BLOCKED_BY_HUMAN_DECISION`** | Missing `AIG-DEC-008`, Owner designation, & Invocation authorization. |
| **`EXT-02`** | Threat Model, Scope & Claim Discipline | `EXECUTOR_ENGINEERING` | **`FAIL`** | `background.ts` shows `'ON'`/`ACTIVE` unconditionally (`EXT-F-01`); `content.ts` hardcodes policy version `'1.0.0'`. |
| **`EXT-03`** | Architecture & Dependency Boundary Enforcement | `EXECUTOR_ENGINEERING` | **`FAIL`** | Policy/enrollment/telemetry modules orphaned from `background.ts`; duplicate adapters/outboxes; no import-graph guard test. |
| **`EXT-04`** | Platform Adapter Completeness & Accuracy | `LIVE_PLATFORM` | **`NOT_VERIFIABLE`** | Live validation not authorized (`§7.3`); DeepSeek adapter missing (`EXT-F-09`). |
| **`EXT-05`** | Live Interception & Feasibility Verification | `LIVE_PLATFORM` | **`NOT_VERIFIABLE`** | No live browser run authorized; static gaps (`EXT-F-05`, `EXT-F-06`) open. |
| **`EXT-06`** | Shared Local DLP Engine & Corpus Metrics | `EXECUTOR_ENGINEERING` | **`FAIL`** | Synthetic corpus precision/recall metrics & checksum expansions unmeasured; `'redact'` dead (`EXT-F-04`). |
| **`EXT-07`** | Prompt Redaction & Composer Verification | `EXECUTOR_ENGINEERING` | **`FAIL`** | Dead `'redact'` path (`content.ts:200`) and no live composer state verification. |
| **`EXT-08`** | Attachment Inspection (Offscreen / Worker) | `EXECUTOR_ENGINEERING` | **`FAIL`** | Approved parsers & Chrome offscreen worker absent (`EXT-F-05`); binary attachments fail closed as uninspectable. |
| **`EXT-09`** | Clipboard Paste Privacy & Inspection | `EXECUTOR_ENGINEERING` | **`FAIL`** | Clipboard file paste (`clipboardData.files`) uninspected; owner notice text missing. |
| **`EXT-10`** | Device Identity & Enrollment Integration | `EXECUTOR_ENGINEERING` | **`FAIL`** | Client module orphaned from `background.ts` (`EXT-F-07`); memory-only state (`EXT-F-08`). |
| **`EXT-11`** | Signed Policy Verification & Anti-Rollback | `EXECUTOR_ENGINEERING` | **`FAIL`** | Dummy `PINNED_ROOT_TRUST_KEY_JWK` & unsigned manifest ingestion (`EXT-F-02`); depends on backend KMS (`AIG-GATE-03`). |
| **`EXT-12`** | Privacy-Safe Telemetry & Schema v2 Alignment | `EXECUTOR_ENGINEERING` | **`FAIL`** | Telemetry client orphaned, missing DPoP headers, dual schemas, & backend locked/unapplied (`PROD-001`). |
| **`EXT-13`** | Offline, Resilience & SW Restart Recovery | `EXECUTOR_ENGINEERING` | **`FAIL`** | Volatile memory context/queue (`EXT-F-08`); no SW restart/corruption tests. |
| **`EXT-14`** | Popup/Options UX, Accessibility & State Rule | `EXECUTOR_ENGINEERING` | **`FAIL`** | Missing popup entrypoint (`EXT-F-11`), invalid `'ACTIVE'` derivation (`EXT-F-01`), no WCAG audit. |
| **`EXT-15`** | Security Hardening & Boundary Verification | `EXECUTOR_ENGINEERING` | **`FAIL`** | Localhost endpoints in libs (`EXT-F-03`), dummy root JWK (`EXT-F-02`), missing DPoP/trust enforcement. |
| **`EXT-16`** | Real Browser Cross-Browser Compatibility | `ENVIRONMENT` | **`BLOCKED_BY_ENVIRONMENT`** | Real Chrome/Edge E2E framework not approved/executed (`EXT-F-12`). |
| **`EXT-17`** | Automated Real-Browser Security & Privacy Suite | `EXECUTOR_ENGINEERING` | **`FAIL`** | Real-browser request-interception canary suite & security regression absent. |
| **`EXT-18`** | Performance & Resource Threshold Approval + Bench | `HUMAN_DECISION` | **`BLOCKED_BY_HUMAN_DECISION`** | Owner targets & corpus thresholds not supplied in Invocation (`EXT-18` policy). |
| **`EXT-19`** | Production Build Cleanliness & Checksums | `EXECUTOR_ENGINEERING` | **`FAIL`** | `localhost:3000` endpoints (`EXT-F-03`), dummy JWK (`EXT-F-02`), and false `'ACTIVE'` status (`EXT-F-01`) present in source. |
| **`EXT-20`** | Security Assessment (Self-Review vs Independent) | `THIRD_PARTY_ASSURANCE` | **`NOT_VERIFIABLE`** | No independent assessor designated; current review is `AI_EXECUTOR_SELF_REVIEW` only. |
| **`EXT-21`** | Release Approval & Controlled Distribution | `HUMAN_DECISION` | **`BLOCKED_BY_HUMAN_DECISION`** | Blocked by all prerequisite human/engineering/environment gates and freeze. |
