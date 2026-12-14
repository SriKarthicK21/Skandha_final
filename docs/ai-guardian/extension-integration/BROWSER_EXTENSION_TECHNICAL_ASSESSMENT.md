# SKANDA AI GUARDIAN — BROWSER EXTENSION INTEGRATION
## BROWSER EXTENSION TECHNICAL ASSESSMENT & CODE AUDIT

**Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Document ID:** `AIG-EXT-TECH-ASSESS-001`  
**Phase:** `Architecture Discovery & Technical Assessment (Read-Only)`  
**Target Package:** `ai-guard-phase1/extension` (`c:\Users\karthikeyan.j\Downloads\ai-guard-phase1`)  
**Analyzed Copy:** `<artifact_dir>/scratch/extension_source/extension`  
**Status:** `AUDITED & VERIFIED`  
**Execution Date:** 2026-11-19  

---

### 1. Executive Summary & Package Provenance

This technical assessment presents an in-depth source code audit of the browser extension prototype supplied in the `ai-guard-phase1` package. The prototype is authored as a Manifest V3 WebExtension utilizing the modern **WXT framework** (`wxt: ^0.20.6`) and TypeScript 5.8.

* **Package Identifier:** `ai-guard-browser-extension` v0.1.0 (`package.json`)
* **Framework:** WXT (Next-Gen WebExtension Framework)
* **Declared Manifest Version:** Manifest V3 (`wxt.config.ts`)
* **Primary Provenance:** `DEV_FIXTURE` / `DEMONSTRATION` (Proof-of-concept local-first browser DLP starter).
* **Static Secret Scan Result:** **CLEAN.** Zero hardcoded API keys, private keys, live tokens, or customer data identified.

---

### 2. Detailed Technical Assessment Across 16 Audit Dimensions

#### 2.1 Browser Compatibility & Ecosystem Fit
* **Manifest Version:** Manifest V3 (`wxt.config.ts`).
* **Background Architecture:** Event-driven Background Service Worker (`extension/entrypoints/background.ts`). Uses standard `chrome.runtime.onInstalled` and `chrome.runtime.onMessage`.
* **Cross-Browser Analysis:**
  - **Google Chrome & Microsoft Edge (Chromium):** 100% compatible with current Manifest V3 implementation.
  - **Mozilla Firefox:** Requires Manifest V3 background script compatibility adjustments or Gecko-specific manifest keys (`browser_specific_settings.gecko.id`).
  - **Apple Safari:** Requires conversion via Xcode Safari Web Extension converter (`xcrun safari-web-extension-converter`); Safari's strict Content Security Policy and declarativeNetRequest rules require tailored adaptation.
* **Store Policy & Managed Deployment:**
  - Deployment via Chrome Web Store or Edge Add-ons requires extensive justification for broad host permissions.
  - Recommended enterprise deployment: Managed Chrome/Edge Enterprise Policy (`ExtensionInstallForcelist`) utilizing self-hosted enterprise update XML manifests.
* **Status:** `PARTIALLY_IMPLEMENTED` (Chromium tested; Firefox/Safari unverified). Evidence ID: `EVD-EXT-024`.

#### 2.2 Permissions & Content Security Policy (CSP)
* **Declared API Permissions:** `['storage', 'activeTab']` in `wxt.config.ts`.
* **Declared Host Permissions:** `['http://localhost:8000/*', 'https://*/*']`.
* **Security Gap — Over-Broad Host Permissions:** The wildcard `https://*/*` grants the extension permission to inject content scripts into *every single HTTPS webpage* the user visits, including online banking, personal webmail, healthcare portals, and internal enterprise intranets.
* **Remediation Recommendation:** Restrict match patterns exclusively to recognized AI destinations or inject dynamically via `chrome.scripting.registerContentScripts` based on tenant-configured destination registries.
* **Extension Page CSP:** Inherits default MV3 CSP (`script-src 'self'; object-src 'self'`). Zero remote code evaluation (`eval` or dynamic remote script tags) detected in source.
* **Status:** `IMPLEMENTED` with **CRITICAL SECURITY FINDING** on over-broad host permissions. Evidence ID: `EVD-EXT-025`.

#### 2.3 Content Scripts & DOM Injection Architecture
* **Entry Point:** [`extension/entrypoints/content.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/entrypoints/content.ts).
* **Execution Timing:** `runAt: 'document_idle'` in the Isolated World (`chrome.scripting.ExecutionWorld.ISOLATED`).
* **Interception Surfaces:**
  - Clipboard `paste` event on `document` (capturing phase).
  - Form `submit` event on `document` (capturing phase).
  - Keyboard `keydown` on `Enter` (without Shift).
  - Submit button `click` interception via heuristic button queries.
* **Security Gap — Hostile Page Tampering & CSS Bleed:** Notice dialogs (`showNotice`) are injected directly into `document.documentElement` without using a **Closed Shadow DOM** (`attachShadow({ mode: 'closed' })`). Hostile or malicious web page scripts can inspect, dismiss, clickjack, or alter the warning modals, or page CSS can break modal visibility.
* **Status:** `IMPLEMENTED` (`DEV_FIXTURE`). Evidence ID: `EVD-EXT-026`.

#### 2.4 Background Service Worker Lifecycle & Messaging
* **Entry Point:** [`extension/entrypoints/background.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/entrypoints/background.ts).
* **Lifecycle Assumptions:** Service worker acts as a stateless message router handling `AI_GUARD_GET_SETTINGS`, `AI_GUARD_BACKEND_EVALUATE`, `AI_GUARD_APPROVAL`, `AI_GUARD_DISCOVER`, and `AI_GUARD_EVENT`.
* **Shortcoming:** Relies on in-memory async execution inside message handlers. In Manifest V3, if the service worker is terminated by the browser during an in-flight fetch or pending evaluation, the message port drops silently without retry.
* **Status:** `PARTIALLY_IMPLEMENTED`. Evidence ID: `EVD-EXT-027`.

#### 2.5 Popup, Options & Administrative Settings
* **Entry Point:** [`extension/entrypoints/options/main.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/entrypoints/options/main.ts) & `index.html`.
* **Configurable Attributes:** `apiBaseUrl`, `apiKey`, `organizationId`, `deviceId`, `employeeRef`, `backendEnabled`.
* **Storage Location:** `chrome.storage.local`.
* **Critical Flaw:** Settings are completely unlocked and user-editable. An employee can open options, uncheck `backendEnabled`, change `organizationId`, or clear the `apiKey`, entirely bypassing enterprise governance. In enterprise deployment, configuration must be managed via `chrome.storage.managed` (MDM/GPO policy).
* **Status:** `PARTIALLY_IMPLEMENTED` (`DEV_FIXTURE`). Evidence ID: `EVD-EXT-028`.

#### 2.6 AI Platform Identification & Surface Coverage
* **Hardcoded Destinations:** [`extension/lib/destinations.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/lib/destinations.ts) registers 10 domains:
  1. `chatgpt.com` & `chat.openai.com` (OpenAI ChatGPT)
  2. `claude.ai` (Anthropic Claude)
  3. `gemini.google.com` (Google Gemini)
  4. `copilot.microsoft.com` & `m365.cloud.microsoft` (Microsoft Copilot)
  5. `cursor.com` (Cursor Web)
  6. `perplexity.ai` (Perplexity AI)
  7. `chat.deepseek.com` & `deepseek.com` (DeepSeek)
* **Heuristic Unknown AI Detection:** Analyzes `document.title`, `<meta name="description">`, and host string against regex `/\b(ai|assistant|copilot|chat|llm|prompt|generative)\b/` combined with presence of textarea or contenteditable elements.
* **Coverage Limits:**
  - **Web Applications:** Supported for documented web forms.
  - **API Requests / Direct cURL / Python SDKs:** Completely out of reach.
  - **Desktop Native Clients (Cursor Desktop, Copilot Desktop, ChatGPT macOS):** Out of reach.
  - **Mobile Apps & Browser Extensions:** Out of reach.
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-029`.

#### 2.7 Prompt Capture & Pre-Submit Inspection
* **Extraction Function:** `readPrompt()` in `content.ts` extracts text from `textarea`, `[contenteditable="true"]`, and `[role="textbox"]`.
* **Inspection Timing:** Pre-submit inspection occurs synchronously before browser submission; if decision is `allow`, execution resumes.
* **Privacy Assurance:** Text is held exclusively in browser memory during scan; prompt text is **never** sent to the prototype backend.
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-030`.

#### 2.8 Document & Attachment File Inspection
* **Module:** [`extension/lib/documents.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/lib/documents.ts).
* **File Size Cap:** Enforces `MAX_FILE_BYTES = 15 * 1024 * 1024` (15 MB).
* **Supported Formats:**
  - Plaintext & Source Code: `txt`, `csv`, `json`, `xml`, `log`, `md`, `yaml`, `js`, `ts`, `py`, `sql`, `env`, etc.
  - PDF: In-browser extraction via `pdfjs-dist: ^4.10.38`.
  - Word: In-browser extraction via `mammoth: ^1.9.0`.
  - Excel: In-browser extraction via `xlsx: ^0.18.5`.
* **Gaps & Risks:**
  - High memory consumption: Bundling `pdfjs-dist` and `xlsx` into client web pages can consume 50–100MB RAM during heavy spreadsheets.
  - Uninspectable files (password-protected PDFs, corrupt files, unsupported binary types) default to fail-closed (`uninspectable > 0` $\rightarrow$ `decision = 'block'`).
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-031`.

#### 2.9 DLP Detection Algorithms & Quality
* **Module:** [`extension/lib/detectors.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/extension_source/extension/lib/detectors.ts).
* **9 Built-in Detector Patterns:**
  1. `private_key` (Regex, confidence 0.99)
  2. `api_key` (AWS, Slack, GitHub, OpenAI tokens, confidence 0.96)
  3. `credential` (Password / client secret assignment, confidence 0.93)
  4. `payment_card` (13-19 digit pattern + **Luhn algorithm check**, confidence 0.70)
  5. `aadhaar` (Indian Aadhaar 12-digit pattern, confidence 0.70 — *lacks Verhoeff checksum*)
  6. `pan` (Indian Permanent Account Number regex, confidence 0.80)
  7. `email` (RFC5322-like pattern, confidence 0.99)
  8. `internal_confidential` (Classification markings, confidence 0.95)
  9. `bank_account` (Bank account & UPI handles, confidence 0.90)
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-032`.

#### 2.10 Policy Enforcement & Decision Hierarchy
* **Action Types:** `allow`, `warn`, `redact`, `approval`, `block`.
* **Resolution Hierarchy:** `allow` $<$ `warn` $<$ `redact` $<$ `approval` $<$ `block`. Most restrictive decision prevails.
* **Fail-Closed Behavior:** If the backend policy service is unreachable or unconfigured, the extension defaults to `block` with reason: *"Central policy service is unavailable or not configured; fail-closed protection is active"*.
* **Bypass Vulnerabilities:** Unmanaged users can disable extension, open Incognito windows, or use alternate browsers.
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-033`.

#### 2.11 Authentication & Credential Storage
* **Mechanism:** Single shared static API key transmitted via HTTP header `X-AI-GUARD-Key: apiKey`.
* **Storage:** Plaintext in `chrome.storage.local`.
* **Security Flaw:** Lacks asymmetric device identity, mTLS, OAuth 2.0 PKCE, or rotated session tokens. Anyone with read access to extension storage can extract the key.
* **Status:** `PARTIALLY_IMPLEMENTED` (**HIGH RISK** — requires enterprise token upgrade). Evidence ID: `EVD-EXT-034`.

#### 2.12 Backend API Contracts & Skanda Compatibility
* **Endpoints Contacted by Extension:**
  1. `POST /v1/devices/register`
  2. `POST /v1/decisions/evaluate`
  3. `POST /v1/events`
  4. `POST /v1/approvals`
  5. `POST /v1/ai-applications`
* **Compatibility Reality:** **ZERO of these endpoints currently exist in Skanda.** They are implemented in the Python/FastAPI prototype backend (`backend/app/main.py`), not in Skanda Express (`server.ts`).
* **Status:** `MISSING` in Skanda (Search: `grep '/v1/decisions/evaluate' server.ts` returned 0 matches). Evidence ID: `EVD-EXT-035`.

#### 2.13 Event Generation, Schema & Minimization
* **Telemetry Payload:** `{ destination, action, risk_score, categories, finding_count, policy_version, organization_id, device_id }`.
* **Privacy Verification:** Confirmed metadata-only. Prompts, raw document content, and full URLs (query strings) are excluded.
* **Shortcoming:** Prototype lacks an offline event queue; if a device is offline when an event occurs, the event is permanently lost (`catch(() => null)`).
* **Status:** `IMPLEMENTED` with offline queuing gap. Evidence ID: `EVD-EXT-036`.

#### 2.14 Error Handling, Logging & Debug Modes
* **Resilience:** Extensively wrapped in `try/catch` with fail-safe defaults.
* **Logging:** Silent in production; minimal `console.log` statements.
* **Status:** `IMPLEMENTED`. Evidence ID: `EVD-EXT-037`.

#### 2.15 Update Distribution & Dynamic Policy Deployment
* **Distribution Assumption:** Unpacked developer mode or Chrome Web Store manual packaging.
* **Shortcoming:** Detection rules (`detectors.ts`) and AI destinations (`destinations.ts`) are hardcoded into TypeScript binary bundles; updating a regex or adding an AI site requires a full extension re-release.
* **Status:** `PARTIALLY_IMPLEMENTED`. Evidence ID: `EVD-EXT-038`.

#### 2.16 Build, Test & Lint Quality
* **Build System:** WXT v0.20.6 + TypeScript 5.8.
* **Automated Tests in Extension:** **MISSING.** Zero unit tests or end-to-end browser tests exist inside `extension/` (unlike Skanda, which has 17 automated suites).
* **Status:** `PARTIALLY_IMPLEMENTED` (Build scripts defined; tests missing). Evidence ID: `EVD-EXT-039`.

---

### 3. Summary Scorecard & Risk Profile

$$\begin{array}{|l|c|r|}
\hline
\textbf{Technical Dimension} & \textbf{Audit Status} & \textbf{Enterprise Risk Rating} \\
\hline
\text{Browser Engine Compatibility} & \text{PARTIALLY\_IMPLEMENTED} & \text{Medium (Edge/Chrome OK; Safari missing)} \\
\text{Extension Permissions} & \text{IMPLEMENTED} & \textbf{High (Over-broad \texttt{https://*/*})} \\
\text{Content Script Isolation} & \text{IMPLEMENTED} & \textbf{High (No Shadow DOM; CSS/JS leakage)} \\
\text{Background Service Worker} & \text{PARTIALLY\_IMPLEMENTED} & \text{Medium (MV3 lifecycle drops)} \\
\text{Settings & Admin Controls} & \text{PARTIALLY\_IMPLEMENTED} & \textbf{High (Unprotected client options)} \\
\text{AI Destination Detection} & \text{IMPLEMENTED} & \text{Medium (Hardcoded domains)} \\
\text{Prompt Capture & Interception} & \text{IMPLEMENTED} & \text{Low (Safe in-memory model)} \\
\text{Document Extraction} & \text{IMPLEMENTED} & \text{Medium (Heavy bundle weight)} \\
\text{Local DLP Detectors} & \text{IMPLEMENTED} & \text{Medium (Static regex; no checksums)} \\
\text{Enforcement & Fail-Closed} & \text{IMPLEMENTED} & \text{Low (Fail-closed design verified)} \\
\text{Client Authentication} & \text{PARTIALLY\_IMPLEMENTED} & \textbf{Critical (Plaintext static API key)} \\
\text{Skanda Backend Integration} & \textbf{MISSING} & \textbf{Critical (Endpoints not in Skanda)} \\
\text{Event Telemetry & Privacy} & \text{IMPLEMENTED} & \text{Low (Strict metadata-only)} \\
\text{Offline Event Buffering} & \textbf{MISSING} & \text{Medium (Silent event loss)} \\
\text{Dynamic Policy Updates} & \textbf{MISSING} & \text{High (Requires binary rebuild)} \\
\text{Test Automation in Extension} & \textbf{MISSING} & \text{High (Zero extension unit tests)} \\
\hline
\end{array}$$
