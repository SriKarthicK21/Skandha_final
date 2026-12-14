# SKANDA AI GUARDIAN — BROWSER EXTENSION INCREMENT 1
# PERMISSION & HOST PATTERN MATRIX

**Document ID:** `SKANDA-AIG-EXT-PERM-001`  
**Parent Directive:** `SKANDA-AIG-EXT-INC1-001`  
**Classification:** Enterprise Security Architecture & Store Review Disclosure  
**Target:** Chrome Manifest V3  
**Status:** IMPLEMENTED AND VERIFIED  
**Date:** 2026-11-20  

---

## 1. Executive Summary & Policy Compliance

In accordance with Workstream 1 (WS-1) of Directive `SKANDA-AIG-EXT-INC1-001`, the extension manifest permissions have been strictly hardened according to the **Principle of Least Privilege**.

### Elimination of Universal & Insecure Patterns:
- **`https://*/*` (All-Sites Wildcard):** **PERMANENTLY REMOVED.** Replaced with scoped host patterns matching only registered, verified GenAI web chat applications.
- **`http://localhost:8000/*` (Development / Insecure Origin):** **PERMANENTLY REMOVED.** Production builds contain zero localhost, loopback, or cleartext HTTP patterns.

---

## 2. Chrome API Permissions Matrix

| Permission Name | Tier | Business & Security Justification | Consuming Source File & Symbol | Alternatives Evaluated | Risk Analysis | Store Review Justification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`storage`** | BASELINE | Required for persistent storage of local DLP policy version, event outbox queue, and deduplication cache in `chrome.storage.local`. | `lib/storage/db.ts` (`LocalStateStore`) | In-memory only (rejected: lost on MV3 service worker dormancy). | Low. Access is isolated to extension origin. Host page has zero access. | Essential for enterprise policy caching and offline event buffering. |
| **`alarms`** | BASELINE | Required to schedule periodic service worker wakeups (1-minute period) for health checks and outbox flushing without keep-alive hacks. | `entrypoints/background.ts` (`chrome.alarms.create`) | `setInterval` (rejected: silently killed by Chromium in MV3). | Negligible. Alarms cannot inspect web traffic or execute arbitrary scripts. | Essential for MV3 service worker lifecycle reliability without CPU spinning. |
| **`activeTab`** | REMOVED | Was declared in prototype but lacked active API consumption. | N/A (Removed from `wxt.config.ts`) | Retain for future use (rejected: violates least privilege). | None (removed). | Reduced attack surface and cleaner store approval. |

---

## 3. Host Patterns Matrix (Platform Registry Single Source of Truth)

All host patterns in `manifest.json` are generated dynamically from `extension/lib/registry/platforms.ts`:

| Platform ID | Display Name | Tier | Granted Host Patterns | Adapter Symbol | Justification & Scope |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `chatgpt` | ChatGPT | BASELINE | `https://chatgpt.com/*`<br>`https://chat.openai.com/*` | `ChatGPTAdapter` (`lib/adapters/chatgpt.ts`) | Intercepts prompt inputs and prevents credential/PII leaks on OpenAI web chat. |
| `claude` | Claude | BASELINE | `https://claude.ai/*` | `ClaudeAdapter` (`lib/adapters/claude.ts`) | Scoped to Anthropic Claude web chat interface. |
| `gemini` | Google Gemini | BASELINE | `https://gemini.google.com/*` | `GeminiAdapter` (`lib/adapters/gemini.ts`) | Scoped strictly to Google Gemini conversational interface. Parent `google.com` is NOT requested. |
| `copilot` | Microsoft Copilot | BASELINE | `https://copilot.microsoft.com/*` | `CopilotAdapter` (`lib/adapters/copilot.ts`) | Scoped to consumer web chat. Unreachable surfaces: M365 Copilot Office apps, Edge sidebar (DEC-EXT-11). |
| `perplexity` | Perplexity AI | BASELINE | `https://www.perplexity.ai/*`<br>`https://perplexity.ai/*` | `PerplexityAdapter` (`lib/adapters/perplexity.ts`) | Scoped to Perplexity conversational search engine. |
| `deepseek` | DeepSeek | OPTIONAL | `https://chat.deepseek.com/*` | `optional_host_permissions` | Optional tier. Interception requires explicit user/admin consent via `chrome.permissions.request`. |

---

## 4. Verification Evidence

- Built manifest verified: `extension/.output/chrome-mv3/manifest.json`.
- Automated test: `extension/tests/manifest.test.ts` (6 passing tests).
- Mutation check: `MUT-01` and `MUT-02` confirm instant failure if wildcards or localhost origins are reintroduced.
