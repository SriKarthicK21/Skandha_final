# SKANDA AI GUARDIAN — D1: Browser Extension Security Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D05` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D1 — Browser Extension Security` (Deliverable #5) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope
Security, manifest, DOM injection, transport, platform coverage, enforcement resilience, and key custody evaluation of the AI Guardian Chrome/Edge MV3 browser extension (`extension/**`). Note: **FACT (`EVD-001`, `EVD-003`)**: `extension/**` is **absent from committed `HEAD eaa2b34d`** and exists strictly as uncommitted working-tree (`WT_ONLY`) files.

---

## 2. Current State (`FACT` Inventory)

### 2.1 Manifest V3, Permissions & Packaging (`EVD-015`)
- **Framework & Build:** Built using `wxt@^0.20.6` (`extension/wxt.config.ts`) compiling to `extension/.output/chrome-mv3/` (`manifest_version: 3`, version `1.0.0` in manifest vs `0.1.0` in `extension/package.json`).
- **Permissions (`extension/wxt.config.ts:10-22`, `.output/chrome-mv3/manifest.json`):**
  - `permissions`: `['storage', 'alarms']` (minimal; omits `tabs`, `cookies`, `webRequest`, `declarativeNetRequest`).
  - `host_permissions`: 7 baseline web AI origins (`chatgpt.com`, `chat.openai.com`, `claude.ai`, `gemini.google.com`, `copilot.microsoft.com`, `www.perplexity.ai`, `perplexity.ai`) plus `https://api.skanda.io/*`. Does **not** include `http://localhost:3000/*`.
  - `optional_host_permissions`: `['https://chat.deepseek.com/*']`.
  - `externally_connectable` / `web_accessible_resources`: Not declared (blocks page-script probing of extension internals).
  - CSP (`extension_pages`): `"script-src 'self' 'wasm-unsafe-eval'; object-src 'self'"`.
  - Bundle third-party dependencies: `extension/package.json` depends only on `wxt` runtime wrapper (`pdfjs-dist`, `mammoth`, `xlsx` stripped per `documents.ts:6`).

### 2.2 Message Passing, Storage & DOM Safety (`EVD-015`)
- **Message Validation (`extension/entrypoints/background.ts:101-129`):** Verifies `sender.id === chrome.runtime.id`, checks `sender.url` against `chrome.runtime.getURL('')` or `identifyPlatform(senderUrl)`, and parses messages via discriminated schema (`validateMessage`). Content script never imports `lib/crypto/deviceKey.ts`.
- **DOM Safety (`extension/entrypoints/content.ts`, `extension/lib/ui/noticeHost.ts:1-20`):** Uses Closed Shadow DOM (`#shadow-root (closed)`) with zero `innerHTML` / `outerHTML` / `insertAdjacentHTML`; all text uses `textContent`.
- **Key & Data Custody (`extension/lib/crypto/deviceKey.ts:118-249`):** Generates ECDSA P-256 non-exportable `CryptoKey` (`extractable: false`) in extension IndexedDB (`skanda_guardian_identity_db`), isolating private keys from host pages, though software WebCrypto keys lack hardware TPM binding (`deviceKey.ts:14`) and fall back to RAM `memoryKeyStore` when `indexedDB` is undefined. Class A prompts remain in memory only (`privacy/dataClasses.ts:9-10`), while Class B decision metadata persists locally in `LocalStateStore` (`IndexedDB`).

### 2.3 Platform Adapters & Enforcement Surfaces (`EVD-013`, `EVD-015`)

| Platform | URL Patterns (`platforms.ts`) | Covered Interactions (`content.ts`) | Selector Strategy & Robustness | Status | Unreachable Surfaces |
|---|---|---|---|---|---|
| ChatGPT | `chatgpt.com/*`, `chat.openai.com/*` | `paste`, `form submit`, `Enter key`, submit button click, `input[type="file"]` on `<form>` | `#prompt-textarea`, `div[contenteditable][data-placeholder*="Message"]` (`MockElement` test only) | `CODED_UNTESTED` (in real Chrome) | ChatGPT macOS/Windows/mobile apps; direct OpenAI API calls |
| Claude | `claude.ai/*` | Paste, submit, Enter, button click | `div.ProseMirror[contenteditable="true"]`, `button[aria-label*="Send Message"]` | `CODED_UNTESTED` | Claude desktop/mobile apps; Claude Code CLI; direct API |
| Google Gemini | `gemini.google.com/*` | Paste, submit, Enter, button click | `rich-textarea div[contenteditable="true"]`, `button.send-button` | `CODED_UNTESTED` | Vertex AI Studio console, mobile app, Gemini API |
| Microsoft Copilot | `copilot.microsoft.com/*` | Paste, submit, Enter, button click | `textarea#userInput`, `button[aria-label="Submit"]` | `CODED_UNTESTED` | M365 Copilot embedded in Word/Excel/Teams, Edge sidebar (`platforms.ts:73`) |
| Perplexity AI | `www.perplexity.ai/*`, `perplexity.ai/*` | Paste, submit, Enter, button click | `perplexity.ts` CSS selectors | `CODED_UNTESTED` | Mobile/desktop apps, Perplexity API |
| DeepSeek (Optional) | `chat.deepseek.com/*` | Prompt patterns matched via `options/main.ts`, **ZERO entry in `ADAPTER_MAP` (`adapters/index.ts:21-27`)!** | Falls back to generic `textarea` only | `PARTIAL` / broken adapter map | Desktop/API use |

---

## 3. Assessment Against Requirements

### 3.1 Enforcement Realism & Bypass Vectors
- **Reality of `warn` / `block` / `redact`:** Under current code, all three actions are **best-effort client-side DOM interception only** (even without enterprise policy deployment). Under Chrome MV3, network request blocking (`declarativeNetRequest` / managed `webRequest`) requires enterprise policy installation and is **not implemented** (`permissions: ['storage', 'alarms']`).
- **Bypass Vectors:** Incognito/private tabs (unless enterprise-blocked), alternative browsers (Firefox/Safari/Brave/unmanaged Edge), unmanaged Chrome profiles, manual removal/disabling of unpacked extensions, Chrome DevTools JS execution / disabling event listeners, typing/screenshotting fragments across turns, drag-and-drop uploads outside `<form>` elements, and direct REST/curl/SDK LLM calls.
- **Enterprise Prerequisites (`ASM-02`):** Mandatory Chrome/Edge MDM policy (`ExtensionInstallForcelist`), `IncognitoModeAvailability = 1`, `DeveloperToolsAvailability = 2`, removal lock, and browser update pinning.

### 3.2 Extension 12 Core Functions Assessment (`AIG-EXT-F01`–`F12`)

| Function # | Extension Security / Operational Function | Verdict | Evidence |
|---|---|---|---|
| `F01` | Least-privilege MV3 manifest & strict CSP | `WORKS` (at `WT_ONLY`; `PARTIAL` due to `localhost` URL drift in clients) | `extension/wxt.config.ts`, `manifest.test.ts` (`EVD-013`, `EVD-015`) |
| `F02` | Origin-gated content-script initialisation (`identifyPlatform`) | `WORKS` (`WT_ONLY`) | `content.ts:32-36`, `background.ts:112-119` (`EVD-015`) |
| `F03` | Non-exportable WebCrypto device identity & isolated storage | `WORKS` (with RAM fallback & software key caveat) | `deviceKey.ts:118-249`, `cryptoIdentity.test.ts` (`EVD-013`) |
| `F04` | XSS-safe Closed Shadow DOM alerts (`noticeHost`) | `WORKS` | `noticeHost.ts`, `domSecurity.test.ts` (`EVD-013`) |
| `F05` | Multi-platform DOM interception (`paste`, `submit`, `Enter`, `click`) | `PARTIAL` (tested with `MockElement`; drag-drop & streaming unverified; DeepSeek adapter missing) | `adapters.test.ts`, `adapters/index.ts:21-27` (`EVD-013`, `EVD-015`) |
| `F06` | Local DLP regex/checksum classification & complete redaction | `PARTIAL` (missing Verhoeff & skips card/bank/conf/unspaced Aadhaar redaction) | `detectors.ts`, `EVD-012` (`28.57%` FPR) |
| `F07` | File attachment inspection (`inspectFile`) | `PARTIAL` (`<=2MB` UTF-8 only; binary PDF/DOCX/XLSX disabled locally) | `documents.ts:50-85` |
| `F08` | Policy-driven local enforcement (`ExtensionPolicyStore` -> `content.ts`) | `NOT_IMPLEMENTED` (`content.ts` executes hardcoded `evaluateLocalPolicy`) | `content.ts:50-94`, `EVD-011` |
| `F09` | Tamper resistance & periodic server heartbeat attestation | `PARTIAL` (local `chrome.alarms` only; never transmits `/heartbeat` or `AIG_TAMPER_ALERT` to server) | `background.ts:182-199`, `EVD-011` |
| `F10` | Durable telemetry queue & outbox (`IndexedDB`) | `PARTIAL` (dual disconnected queues: `LocalStateStore` vs volatile `ExtensionTelemetryOutbox`) | `background.ts:135` vs `outbox.ts:18` |
| `F11` | Background HTTPS telemetry upload with DPoP proof | `NOT_IMPLEMENTED` (`egressDisabledInIncrement1=true`, client sends `Bearer` to `localhost:3000`) | `background.ts:10,164`, `telemetry/client.ts:13,48` |
| `F12` | Automated enrolment client & key rotation protocol | `PARTIAL` (`enrollment/client.ts` tested only against mocked `fetch`; never wired in `background.ts`) | `enrollmentClient.test.ts`, `EVD-011` |

---

## 4. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-010` (Critical / P0, `ESC-P0-05`):** Background egress disabled (`egressDisabledInIncrement1: true`) & content script ignores signed synced policy packages (`evaluateLocalPolicy` hardcoded). -> Gap **`AIG-GAP-013`**.
- **`AIG-FND-012` (High / P1):** Zero MV3 network-layer interception (`declarativeNetRequest`/`webRequest`) & unmitigated bypass vectors (no MDM policy templates). -> Gap **`AIG-GAP-001`**.
- **`AIG-FND-013` (High / P1):** Split outboxes (`LocalStateStore` IndexedDB vs in-memory `ExtensionTelemetryOutbox`) causing queue loss on Service Worker suspension. -> Gap **`AIG-GAP-002`**.
- **`AIG-FND-021` (Medium / P2):** Fragile DOM selectors verified only on `MockElement`; DeepSeek adapter missing from `ADAPTER_MAP`; `options_ui.open_in_tab` config (`true` in `wxt.config.ts`) compiled as `false` in `.output/manifest.json`. -> Gap **`AIG-GAP-003`**.

---

## 5. Target Design (`RECOMMENDATION`), Tests & Domain Maturity
- **Target Design:** Remove `egressDisabledInIncrement1` feature lock behind `ActivationLockGuard`; wire `background.ts` directly to `ExtensionEnrollmentClient`, unified IndexedDB priority outbox, and DPoP-signed `ExtensionTelemetryClient`/`ExtensionPolicyClient`; inject compiled policy rules from `ExtensionPolicyStore` into `content.ts`; add `declarativeNetRequest` baseline blocking on policy-prohibited origins under enterprise force-install MDM profiles.
- **Required Tests:** Live Chrome & Edge Playwright suite across real/staged ChatGPT, Claude, Gemini, Copilot, and Perplexity DOM fixtures; Service Worker termination/restart durability test; drag-and-drop file upload interception; WCAG 2.2 AA `axe-core` audit of Closed Shadow DOM banners.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (uncommitted prototype with broken egress/policy sync and no real browser verification). P0 override check (`AIG-FND-010`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-02` (supported browsers/desktop scope in GA v1.0).
