# SKANDA ENTERPRISE AI GUARDIAN – BROWSER EXTENSION INCREMENT 3
# TELEMETRY PRIVACY MODEL & ANTI-SURVEILLANCE STANDARD

**Document ID:** `SKANDA-AIG-EXT-INC3-PRIVACY-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC3-001`  
**Classification:** `PRIVACY ENGINEERING STANDARD & COMPLIANCE FRAMEWORK`  
**Status:** `VERIFIED ENGINEERING BASELINE`  
**Target Branch:** `ai-guardian/gate-3b`  
**Author:** AI Guardian Privacy Engineering & Legal Compliance Working Group  
**Date:** 2026-11-20  

---

## 1. THE UNTRUSTED OBSERVATION PRINCIPLE

A foundational tenet of the Skanda AI Guardian architecture is the **Untrusted Observation Principle**:

> **Principle Statement:** Every piece of telemetry received by the Skanda platform from a browser extension is an unverified, client-reported observation emitted by software running in a hostile or employee-controlled environment. It carries the attestation level `SOFTWARE_KEY`. It does NOT constitute legal, forensic, or audit proof of what occurred on the device, and under no circumstances may it be used as definitive evidence of employee conduct, compliance breach, or disciplinary fault.

A malicious user, compromised browser environment, or local proxy can tamper with, fabricate, or suppress extension telemetry. Consequently, Skanda treats telemetry strictly as operational risk intelligence, requiring corroborating evidence before any compliance or incident action is taken.

---

## 2. DATA CLASSIFICATION TAXONOMY & CROSSWALK

The four-tier data classification model established in Increment 1 governs all telemetry operations without modification:

```
+--------------------------------------------------------------------------------------------------+
|                                    DATA CLASSIFICATION TAXONOMY                                  |
+---------------------+-------------------------------+--------------------+-----------------------+
| Data Class          | Description                   | Wire Status        | Server Storage        |
+---------------------+-------------------------------+--------------------+-----------------------+
| Class A             | Raw User Content              | STRICTLY BANNED    | ZERO (Never Stored)   |
| (Local Inspection)  | Prompts, files, chat history  | Rejection on sight | Zero in logs or DB    |
+---------------------+-------------------------------+--------------------+-----------------------+
| Class B             | Policy Decision Metadata      | PERMITTED          | Persistent Storage    |
| (Governance Meta)   | Platform ID, rules, decisions | Bounded schemas    | aig_telemetry_events  |
+---------------------+-------------------------------+--------------------+-----------------------+
| Class C             | Diagnostic Telemetry          | PERMITTED          | Persistent Storage    |
| (Health & Diagnostics) Extension version, clock skew| Bounded schemas    | aig_telemetry_events  |
+---------------------+-------------------------------+--------------------+-----------------------+
| Class D             | Forensic Security Evidence    | STRICTLY GATED     | ZERO (Future Gated)   |
| (Content Evidence)  | Encrypted file payload hashes | Not authorized     | Blocked by Lock       |
+---------------------+-------------------------------+--------------------+-----------------------+
```

### 2.1 Derived Analytics View vs. Wire Classes
Aggregated analytics (e.g. daily prompt volume per department, top triggered rule categories, platform adoption trends) are **server-side derived analytical projections** computed from Class B and C events. They are NOT a distinct wire format and do not introduce new data collection vectors.

---

## 3. BACKEND PRIVACY ENFORCEMENT ENGINE

The backend does NOT rely on the browser extension to filter content. In accordance with zero-trust engineering, the backend executes strict independent validation on every incoming batch:

### 3.1 Strict Recursive Allowlist Validation
* Every event object is validated against the explicit property allowlist defined in `TELEMETRY_EVENT_SPECIFICATION.md`.
* **Zero Additional Properties:** Any property not explicitly declared in the schema triggers immediate rejection of the event with error code `UNKNOWN_PROPERTY_REJECTED`.
* **No Dynamic Object Nesting:** Nested objects or associative maps are strictly forbidden. All payload fields must be flat primitives (strings, bounded integers, booleans).
* **Length and Value Bounds:** Every string is bounded ($\le 64$ characters for identifiers; $\le 36$ for UUIDs). Numbers are strictly bounded ($1 \le \text{matchCount} \le 1000$).

### 3.2 Secondary Denylist & Smuggling Defense
As defense-in-depth, every incoming payload string is scanned for prohibited surveillance and content tokens:
* Property Denylist: Rejects any field containing `prompt`, `text`, `input`, `content`, `query`, `chat`, `message`, `completion`, `body`, `token`, `password`, `key`, `secret`, `ssn`, `pan`, `aadhaar`.
* Pattern Matching: Strings matching base64-encoded blocks $> 100$ characters or hexadecimal strings $> 64$ characters are rejected as suspected encoded content smuggling.

### 3.3 Zero Content in Error Responses & Logs
* In the event of a validation rejection, the server returns a structured error carrying the specific rejection code and the field path (e.g. `{"code": "FIELD_BOUND_EXCEEDED", "path": "events[2].ruleId"}`).
* The server NEVER echoes the rejected value back to the client.
* Application logs record the rejection code, client IP, device ID, and byte size only. Rejected payload contents are never written to disk, console, or write-ahead logs.

---

## 4. ANTI-SURVEILLANCE BOUNDARIES & EMPLOYEE PROTECTIONS

Skanda AI Guardian incorporates concrete architectural barriers preventing it from functioning as workplace surveillance software:

| Surveillance Vector | Architectural Safeguard in Increment 3 | Verification Mechanism |
| :--- | :--- | :--- |
| **Non-AI Web Tracking** | Extension content scripts run ONLY on GenAI platform URLs defined in `PLATFORM_REGISTRY`. It has zero permissions and zero execution hooks on intranet portals, webmail, search engines, or personal sites. | Manifest audit; content script matches strictly scoped to 7 platforms. |
| **Keystroke / Typing Monitoring** | Zero keylogger hooks. Inspection triggers exclusively on user-initiated prompt submission events (submit button click or form submit). | AST analysis of extension code confirms absence of `keydown`/`keypress` listeners outside submit triggers. |
| **User Activity / Workday Tracking** | Session events (`AI_SESSION_STARTED`, `AI_SESSION_ENDED`) are disabled by default. When enabled by policy, they record timestamps only, with zero activity metrics. | Automated unit test verifies default policy disables session events. |
| **User Identity Obfuscation** | Ingestion pipeline operates on pseudonymous `deviceId` handles (`aig_dev_<uuid>`). The `EMPLOYEE_MONITORING` capability that links device IDs to human employee accounts is strictly LOCKED. | Activation lock test confirms employee linkage queries fail closed. |
| **Local Inspection Guarantee** | Raw prompts never leave the device. When DLP rules block or warn on a prompt, the inspection decision is rendered entirely by local regex and token algorithms. | Network capture tests confirm zero Class A text in HTTP request bodies. |

---

## 5. WORKPLACE PRIVACY LAW COMPLIANCE MATRIX

* **GDPR Article 5(1)(c) (Data Minimization):** Strictly limited to operational metadata necessary to govern enterprise AI usage.
* **GDPR Article 25 (Privacy by Design and by Default):** Intrusive event types disabled by default; allowlist validation rejects unneeded fields; device keys non-exportable.
* **German Works Council Act (BetrVG §87(1) Nr. 6):** Technical systems designed to monitor employee behavior require works council co-determination. Skanda guarantees absence of behavioral metrics, idle time detection, and performance rating inputs, ensuring compatibility with works council agreements.
* **California Workplace Privacy (CPRA / CCPA):** Clear notice of telemetry purpose (AI security governance); absence of automated individual decision-making with legal effects.

---

## 6. PRIVACY CONCLUSION

The privacy architecture of Increment 3 provides mathematical and architectural separation between corporate security governance and individual employee surveillance. Sensitive content is contained locally on the endpoint, wire protocols are structurally constrained, and backend ingestion fails closed on unauthorized data.
