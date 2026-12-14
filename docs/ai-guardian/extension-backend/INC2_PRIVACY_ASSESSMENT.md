# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# PRIVACY IMPACT ASSESSMENT & DATA MINIMIZATION REPORT

**Document ID:** `SKANDA-AIG-EXT-PRIVACY-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Classification:** `PRIVACY & DATA PROTECTION IMPACT ASSESSMENT`  
**Governing Standard:** `docs/ai-guardian/EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Privacy Engineering & Compliance Governance Working Group  
**Date:** 2026-11-20  

---

## 1. EXECUTIVE PRIVACY CHARTER & PRINCIPLES

Directive `SKANDA-AIG-EXT-INC2-001` and Skanda's Employee Monitoring Privacy Standard establish a non-negotiable boundary: **Skanda AI Guardian is an Enterprise AI Security and Governance system, NOT employee surveillance software.**

Increment 2 implements backend integration and device enrollment. In strict adherence to GDPR Article 5(1)(c) (Data Minimization), Article 25 (Data Protection by Design and by Default), and global workplace privacy standards, Increment 2 enforces structural data minimization across all network transmissions, local storage objects, and database records.

---

## 2. DATA CLASSIFICATION & TELEMETRY BOUNDARY IN INCREMENT 2

The AI Guardian Data Classification Standard divides data into four distinct classes:

| Data Class | Description | Scope in Increment 2 | Allowed Transmission in Increment 2 |
| :--- | :--- | :--- | :--- |
| **Class A: Raw User Content** | Full prompt text, user inputs, uploaded files, LLM responses, keystroke logs. | **STRICTLY EXCLUDED** | **ZERO.** Outbound gates reject any payload containing Class A fields. Content script never sends prompt text to device routes. |
| **Class B: Governed AI Metadata** | Token counts, risk scores, rule match flags, platform identifier (e.g. `openai.com`). | **RESERVED FOR INCREMENT 3** | **ZERO.** Increment 2 does NOT authorize telemetry ingestion. Choke point `LIVE_TELEMETRY_INGESTION` remains `LOCKED`. |
| **Class C: Device & Extension Health** | Extension version, browser family, installation identifier, policy version acknowledgment. | **AUTHORIZED (TIER 1)** | **PERMITTED.** Transmitted exclusively in authenticated `POST /heartbeat` and `POST /enroll/begin`. |
| **Class D: Cryptographic Control Signals** | ECDSA P-256 public keys (SPKI), challenge nonces, digital signatures, DPoP proofs. | **AUTHORIZED (TIER 1)** | **PERMITTED.** Required for cryptographic device authentication. Carries zero human user telemetry. |

---

## 3. STRICT BOUNDARY: DEVICE HEALTH VS. EMPLOYEE SURVEILLANCE

To prevent "scope creep" where a browser extension morphs into intrusive employee monitoring, Increment 2 establishes architectural and cryptographic guarantees:

```
+---------------------------------------------------------------------------------------+
|                               WHAT INCREMENT 2 COLLECTS                               |
|                                (Device & Health Only)                                 |
+---------------------------------------------------------------------------------------+
|  [x] Extension SemVer (e.g. "0.1.0")                                                  |
|  [x] Browser Engine Family (e.g. "CHROMIUM")                                          |
|  [x] Extension Installation Identifier (random UUID v4, not hardware MAC/serial)      |
|  [x] ECDSA P-256 SPKI Public Key (for asymmetric digital signatures)                  |
|  [x] Acknowledged Policy Version hash (e.g. "pol_v1_hash")                             |
+---------------------------------------------------------------------------------------+
|                             WHAT INCREMENT 2 NEVER COLLECTS                           |
|                         (Surveillance Material Strictly Banned)                       |
+---------------------------------------------------------------------------------------+
|  [ ] ZERO keystroke logging or typing speed metrics                                   |
|  [ ] ZERO non-GenAI browsing history, URLs, or tab titles                             |
|  [ ] ZERO screen capture, webcam, or microphone access                                |
|  [ ] ZERO personal employee files or local directory inspection                       |
|  [ ] ZERO prompt text, LLM responses, or conversation history                         |
|  [ ] ZERO hardware identifiers (MAC address, motherboard UUID, CPU serials)           |
+---------------------------------------------------------------------------------------+
```

---

## 4. PSEUDONYMIZATION & IDENTITY DECOUPLING

### 4.1 Device Identity Decoupling
* **Installation ID:** The extension generates a random UUID v4 upon initial launch (`crypto.randomUUID()`). It does NOT query or construct fingerprints from hardware serials, MAC addresses, or canvas rendering quirks.
* **Device Identity ID:** Server assigns a synthetic opaque identifier (`aig_dev_<uuid>`).
* **Cryptographic Keys:** The ECDSA P-256 public key is mathematically independent of the user's name, email, or device hostname.

### 4.2 User Association Controls
* In `ADMIN_BOUND` mode, user binding (`pre_bound_user_id`) is established server-side by an authorized administrator through enterprise directory synchronization. The client never asserts or transmits a user ID.
* In `USER_CLAIMED` mode, claiming occurs inside an authenticated enterprise portal session via SSO. The extension client NEVER receives, stores, or transmits the user's corporate password, personal tokens, or session cookies.
* Rejection of Client Identity Assertions: Any incoming request containing `userId`, `user_id`, `tenantId`, or `tenant_id` in headers, query parameters, or body payloads is rejected immediately with HTTP 400 `CLIENT_ASSERTED_IDENTITY_REJECTED`.

---

## 5. LOCAL STORAGE PRIVACY (CLIENT RUNTIME)

The extension background service worker stores data in an extension-origin IndexedDB (`skanda_guardian_identity_db`).
* **Data Stored Locally:**
  1. `installId` (UUID v4).
  2. `keyThumbprint` (SHA-256 hex).
  3. `publicKeySpkiBase64` (Base64 string).
  4. Non-exportable `CryptoKey` private key object.
  5. Short-lived access token (`at+jwt`, 15-minute lifetime).
* **Storage Isolation:** IndexedDB in the extension's background context is strictly partitioned from web pages by Chromium's origin sandbox. Web pages visited by the user cannot read, query, or enumerate extension storage.
* **Zero History Retention:** Prompt text or DLP inspection outcomes are never written to IndexedDB, `chrome.storage.local`, or the transition journal.

---

## 6. WORKPLACE PRIVACY LAW COMPLIANCE MATRIX

| Legal Framework / Article | Legal Requirement | Technical Safeguard in Increment 2 | Compliance Status |
| :--- | :--- | :--- | :--- |
| **GDPR Art. 5(1)(c)** | Data Minimization | Heartbeat and enrollment payloads restricted to Tier 1 operational metadata only. | **COMPLIANT** |
| **GDPR Art. 6(1)(f) & 88** | Legitimate Interest & Workplace Processing | System governs corporate AI usage without processing private communications or non-AI activity. | **COMPLIANT** |
| **GDPR Art. 25** | Privacy by Design and by Default | Extension private keys non-exportable; activation locks default to LOCKED; zero surveillance sinks. | **COMPLIANT** |
| **German Works Council (BetrVG §87)** | Protection against behavioral surveillance | Heartbeat does not capture user activity timestamps, idle time, or productivity metrics; write coalescing limits timestamps. | **COMPLIANT** |
| **California CPRA / CCPA** | Notice & Purpose Limitation | Collection purpose strictly limited to device cryptographic authorization and policy delivery. | **COMPLIANT** |

---

## 7. PRIVACY VERIFICATION & CONCLUSION

Automated test suites (`extension/tests/privacy.test.ts` and `tests/ai-guardian/device-enrollment-integration.test.ts`) verify that canary strings and sensitive user identifiers are strictly absent from outbound payloads and database storage.

**Privacy Verdict:** **PASSED ALL PRIVACY & DATA MINIMIZATION ASSESSMENTS.**
