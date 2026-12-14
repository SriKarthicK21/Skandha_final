# SKANDA AI GUARDIAN — BROWSER EXTENSION INCREMENT 1
# COMPREHENSIVE STRIDE THREAT MODEL & RESIDUAL RISK REGISTER

**Document ID:** `SKANDA-AIG-EXT-TRT-001`  
**Parent Directive:** `SKANDA-AIG-EXT-INC1-001`  
**Classification:** Enterprise Threat Model & Boundary Analysis  
**Methodology:** STRIDE (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege)  
**Status:** IMPLEMENTED AND VERIFIED  
**Date:** 2026-11-20  

---

## 1. Architectural Boundaries & Trust Zones

```
+---------------------------------------------------------------------------------+
| UNTRUSTED ZONE 0: HOSTILE HOST PAGE RUNTIME (chatgpt.com, claude.ai, etc.)       |
| - Third-party page scripts, tracker SDKs, prototype modifications, user input   |
+---------------------------------------------------------------------------------+
                                      |
                      DOM Events / Capture Listeners
                                      v
+---------------------------------------------------------------------------------+
| BOUNDARY 1: BROWSER CONTENT SCRIPT RUNTIME (Isolated World)                      |
| - Content Script Sensor (`entrypoints/content.ts`)                              |
| - Platform Adapters (`lib/adapters/`)                                            |
| - Closed Shadow DOM Notification Host (`lib/ui/noticeHost.ts`)                  |
| - In-Memory Local DLP Scanning (`lib/detectors.ts`)                             |
+---------------------------------------------------------------------------------+
                                      |
                      chrome.runtime.sendMessage (Internal Channel)
                      Strict Origin & Sender ID Validation
                                      v
+---------------------------------------------------------------------------------+
| BOUNDARY 2: BACKGROUND SERVICE WORKER RUNTIME (Extension Origin)                 |
| - Background Service Worker (`entrypoints/background.ts`)                       |
| - WebCrypto Non-Exportable Device Keypair (`lib/crypto/deviceKey.ts`)            |
| - Local Event Outbox & Deduplication Store (`lib/storage/db.ts`)                |
| - chrome.alarms Lifecycle Engine                                                |
+---------------------------------------------------------------------------------+
                                      |
                       DISABLED IN INCREMENT 1 (Local Retention Only)
                                      v
+---------------------------------------------------------------------------------+
| BOUNDARY 3: SKANDA BACKEND INGESTION PLANE (Future Increment 2)                 |
+---------------------------------------------------------------------------------+
```

---

## 2. STRIDE Threat Analysis by Boundary

### 2.1 Boundary 1: Host Page & Content Script Interaction

| Threat Class | Threat Scenario | Implemented Mitigation in Increment 1 | Residual Risk & Limitations |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Host page synthesizes fake submit or paste events (`isTrusted: false`) to trigger denial-of-service or fake blocks. | All listeners explicitly check `if (!event.isTrusted) return;`. Untrusted synthetic events are ignored. | LOW. Modern Chromium guarantees `isTrusted` cannot be forged by unprivileged page scripts. |
| **Tampering** | Host page CSS or JavaScript alters, dismisses, or clickjacks DLP warning/block notices. | UI rendered inside `#shadow-root (closed)` using constructable styles. MutationObserver re-attaches host if removed up to 3 times. | **ACCEPTED LIMITATION:** Closed Shadow DOM is an encapsulation boundary, not a hard security boundary. A hostile script that runs prior to extension injection can monkey-patch `Element.prototype.attachShadow`. Therefore, enforcement runs independently of UI presentation. |
| **Repudiation** | User disables extension in developer mode or opens incognito tab to bypass policy. | Increment 1 operates under enterprise GPO management (`ExtensionInstallForcelist`). | MEDIUM. Unmanaged personal devices can disable extensions; enterprise managed deployment is required for non-repudiation. |
| **Information Disclosure** | Host page scripts inspect extension memory to steal DLP rules or sensitive findings. | Content script executes in Chromium's "Isolated World", giving it separate global scope (`window`) from host scripts. | LOW. Chromium isolated worlds prevent host scripts from accessing content script closures or variables. |
| **Denial of Service** | Host page feeds a 50MB paste to freeze the browser tab via regex execution. | Text inspection is bounded to 64KB per interaction; file inspection is capped at 2MB. | LOW. Length boundaries prevent main-thread freezing. |
| **Elevation of Privilege** | Page exploits prototype pollution in heavy document parsers (`pdfjs`, `xlsx`) to escape sandbox. | **Vulnerability Eliminated:** All heavy third-party parsers removed from content scripts per WS-7. | NEGLIGIBLE. Content script bundle size reduced to 27KB. |

---

### 2.2 Boundary 2: Internal Extension Messaging & Background Worker

| Threat Class | Threat Scenario | Implemented Mitigation in Increment 1 | Residual Risk & Limitations |
| :--- | :--- | :--- | :--- |
| **Spoofing** | Compromised webpage or rogue extension sends forged `AIG_LOG_DECISION` messages. | Background message listener strictly validates `sender.id === chrome.runtime.id` and validates `sender.url` against `identifyPlatform()`. | NEGLIGIBLE. Messages from unregistered origins or external extensions are dropped immediately. |
| **Tampering** | Malformed message payload crashes the background service worker. | Incoming messages validated through strict discriminated-union schema (`validateMessage()`). | NEGLIGIBLE. Schema validation rejects malformed objects with structured error codes. |
| **Repudiation** | Service worker is terminated by Chromium while events are pending. | State and outbox are persisted in extension-origin IndexedDB before acknowledging actions. Resumed via `chrome.alarms`. | LOW. Outbox persists across service worker dormancy. |
| **Information Disclosure** | Extracted device private key used to forge signatures. | Private key generated via WebCrypto with `extractable: false`. Stored in extension-origin IndexedDB. | **ACCEPTED LIMITATION:** While JavaScript cannot export the private key, it is a software key (not hardware-bound TPM). An attacker with physical OS file-system access to the browser profile could theoretically read the raw IndexedDB leveldb file. |
| **Denial of Service** | Rapid event loop floods IndexedDB storage until quota exhausted. | Outbox enforces hard FIFO cap of 500 records. Deduplication cache drops duplicate events within 1-hour sliding window. | LOW. Quota exhaustion is prevented by FIFO bounding. |
| **Elevation of Privilege** | Content script calls signing function to sign unauthorized data. | The `sign()` method lives in `DeviceIdentityManager` in the background worker and is NOT exposed to any message handler. | NEGLIGIBLE. Content scripts have zero route to invoke key signing. |

---

## 3. Explicit Residual Risk Register

1. **Host-Script Race Condition (DOM Monkey-Patching):** If a target web page injects a script before extension content scripts execute (e.g. inline head scripts), it could theoretically override `EventTarget.prototype.addEventListener`. Mitigation: `runAt: 'document_start'` registers extension listeners at the earliest possible lifecycle hook.
2. **Unsupported Surfaces:** Increment 1 monitors web browsers (Chrome/Edge). It does NOT cover Microsoft 365 desktop Office apps, standalone desktop LLM clients (e.g. Claude Desktop), or mobile browsers.
3. **Software Key Boundary:** The WebCrypto P-256 keypair provides cryptographic proof of device continuity and prevents script-based exfiltration. It does NOT constitute cryptographic hardware attestation (no Secure Enclave / TPM binding in standard WebExtensions).
