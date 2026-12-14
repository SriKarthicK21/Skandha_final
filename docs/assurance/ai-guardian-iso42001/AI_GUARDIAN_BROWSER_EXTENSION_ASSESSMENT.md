# SKANDA AI GUARDIAN — Browser Extension Technical & Security Assessment

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P1-EXT` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:45:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Status** | `FAIL — DISCONNECTED FROM BACKEND, POLICIES IGNORED` |
| **Evidence References** | `EVD-003` (`9/9` unit pass; `tsc-extension exit 0`), `EVD-007` (`runs/p1-functional/p1_functional_results.json`), `extension/wxt.config.ts`, `extension/entrypoints/{background,content}.ts`, `extension/lib/**` |

> **Label Legend:** **`[FACT]`** Verified from static code review & automated execution | **`[RECOMMENDATION]`** Remediation proposal.

---

## 1. Static Manifest, Architecture & Permission Review (`[FACT]`)

| Component / Control | Verified State in `SNAP-S2-20261202-1629` | Verdict |
|---|---|---|
| **Manifest & Host Scoping (`wxt.config.ts:10-22`, `platforms.ts`)** | `manifest_version: 3`; `permissions: ['storage', 'alarms']` only (`0` `<all_urls>`, `0` `tabs`, `0` `cookies`); CSP restricts `extension_pages`; baseline hosts restricted to 5 domains + `https://api.skanda.io/*`; `deepseek` under `optional_host_permissions`. | **PASS (Static Hygiene)** |
| **DOM Injection Safety (`noticeHost.ts:6-14`)** | Closed Shadow DOM (`#shadow-root (closed)`) using `document.createElement` + `textContent` (`0` `innerHTML`/`outerHTML`/`eval`). Documented limit: informational against pre-existing page scripts. | **PASS (Static)** |
| **Content Script Origin Guard (`content.ts:32-36`)** | Calls `identifyPlatform(location.href)`; immediately exits on unregistered origins before attaching paste/submit/keydown/click capture listeners. | **PASS** |
| **Service Worker Lifecycle & Sender Guard (`background.ts:27-119`)** | Synchronous top-level listeners using `chrome.alarms`; validates `sender.id === chrome.runtime.id` and `sender.url` against `chrome.runtime.getURL('')` or `identifyPlatform()`. | **PASS (Static)** |
| **Device Key Custody (`deviceKey.ts:126-130`)** | Generates WebCrypto ECDSA P-256 non-exportable keys (`extractable: false`) in background IndexedDB (`skanda_guardian_identity_db`); content scripts never import it. Documented limit: software WebCrypto, non-TPM. | **PASS (With Limit Documented)** |
| **Honest Degraded State (`background.ts:91-94`, `noticeHost.ts`)** | Startup key failure sets red badge `'!'`; `NoticeHost` supports `DEGRADED` / `POLICY_UNAVAILABLE` states, **however `background.ts:162-165` returns `status: 'ACTIVE'` while hardcoding `egressDisabledInIncrement1: true` — telemetry/sync outage is NOT surfaced to users as degraded enterprise protection**. | **PARTIAL** |
| **Background Egress & Outbox Split (`background.ts:135,194-198`, `AIG-FND-010`/`013`)** | **`FAIL`**: `background.ts` enqueues events into IndexedDB `LocalStateStore` and never imports `ExtensionTelemetryClient`, `ExtensionPolicyClient`, or `ExtensionEnrollmentClient`; `ExtensionTelemetryClient` drains a separate in-RAM array (`ExtensionTelemetryOutbox`) that wipes on MV3 SW idle suspension; `client.ts` hardcodes `http://localhost:3000` (blocked by MV3 `host_permissions` allowing only `https://api.skanda.io/*`) and sends `Bearer` without `DPoP` (`AIG-FND-007`). | **`FAIL (P0)`** |
| **Signed Policy Sync vs Enforcement (`content.ts:50-94`, `AIG-FND-010`)** | **`FAIL`**: `ExtensionPolicyStore` + `ExtensionSignatureVerifier` verify ES256 JWS signatures cleanly in unit tests (`EVD-007`), **but `content.ts` never reads `ExtensionPolicyStore` and runs hardcoded `evaluateLocalPolicy()`**; customer-published policies never reach enforcement. | **`FAIL (P0)`** |
| **Attachment Content Inspection (`documents.ts:18-85`, `AIG-FND-014`)** | Inspects text files `<= 2 MB`; **binary PDF/DOCX/XLSX fail inspection (`inspectable: false`) -> hardcoded local rule blocks all uninspectable attachments**, with zero sandboxed/backend extraction pipeline. | **PARTIAL (`LIMITATION_CONFIRMED`)** |
| **Browser Profile / App / Network Boundary (`AIG-FND-012`)** | Zero `declarativeNetRequest`/`webRequest`; Incognito, desktop/mobile AI apps, `fetch`/`WebSocket` bypassing DOM selectors, and unmanaged browsers have zero observation (`6/6` negative tests `LIMITATION_CONFIRMED`, `EVD-007`). | **`LIMITATION_CONFIRMED`** |

---

## 2. Dynamic Mock-DOM Adapter & Lifecycle Findings (`EVD-007`) (`[FACT]`)

Testing all `6` registry platforms against versioned local HTML fixtures (`test-cases/mock-ai-pages/*.html`, `v1.0-mock-20261202`) in `jsdom` (`AGENT_AUTOMATED`) revealed **two new functional/contract defects**:

1. **`AIA-FND-004` — Rich-Editor (`contenteditable`) `writeBackText()` Depends on Ambient Global `InputEvent` (`chatgpt.ts:61`, `claude.ts:52`, `gemini.ts:51`):**
   - When `globalThis.InputEvent` is undefined or throws (as observed in `jsdom`), `writeBackText()` mutates `input.innerText = text` first, then throws inside `new InputEvent(...)` inside `try { ... } catch { return false; }`! As a result, `writeBackText()` returns `false` on `chatgpt`, `claude`, and `gemini` despite mutating DOM text (`2/6` adapters passed `writeBackPass`, only `copilot` and `perplexity` `<textarea>` adapters passed), risking inconsistent `redact` action outcomes.
2. **`AIA-FND-005` — Optional `deepseek` Platform Registered Without Adapter Implementation (`platforms.ts:88-97` vs `adapters/index.ts:21-27`):**
   - `PLATFORM_REGISTRY` exposes `deepseek` (`chat.deepseek.com/*`) in `optional_host_permissions` referencing `adapterId: 'deepseek-adapter'`, yet `ADAPTER_MAP` in `extension/lib/adapters/index.ts` contains only 5 entries (`chatgpt`, `claude`, `gemini`, `copilot`, `perplexity`). `getAdapterForPlatform('deepseek')` returns `null`.
3. **Policy Action Vocab Mismatch:** Backend `PolicyService` uses uppercase actions (`ALLOW`, `BLOCK`, `WARN`, `CONFIRM`, `REDACT`, `AUDIT`), whereas `extension/entrypoints/content.ts` expects lowercase (`allow`, `block`, `warn`, `approval`, `redact`).
4. **Live Chrome / Edge E2E Status:** **`BLOCKED_BY_ENVIRONMENT` / `NOT_TESTED`** (`PRQ-07` Playwright & real Chromium MV3 service worker harness unavailable; all live web provider DOM selectors from `2026-11-20` remain unverified against current live vendor pages).
