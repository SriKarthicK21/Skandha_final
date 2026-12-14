# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 THREAT MODEL
## STRIDE Analysis, Hostile File Vectors, ReDoS Attacks, Side-Channel Leakage, and Mitigation Register

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`

---

## 1. Threat Modeling Methodology & Trust Boundaries

The threat model applies the STRIDE methodology across three core trust boundaries:
1. **Untrusted Host Web Page $\leftrightarrow$ Content Script (Isolated World):** The web page DOM is hostile; scripts running on the page may attempt to steal extension secrets, simulate clicks, or spoof banners.
2. **Content Script $\leftrightarrow$ Background / Offscreen Worker:** Internal message passing across Chromium IPC boundaries.
3. **Extension Endpoint $\leftrightarrow$ Skanda Backend Server:** HTTPS transport over untrusted corporate or public networks.

```
+----------------------------------------------------------------------------------------------------+
|                                    TRUST BOUNDARIES & STRIDE MATRIX                                |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|    [ Untrusted Web Page ]                                                                          |
|              |                                                                                     |
|   (Boundary 1: DOM / Events) ---> Spoofing (Synthetic Clicks), Tampering (DOM Race), DoS (ReDoS)   |
|              v                                                                                     |
|    [ Content Script ]                                                                              |
|              |                                                                                     |
|   (Boundary 2: Chrome IPC)  ---> Info Disclosure (Canary Leakage), DoS (Decompression Bombs)       |
|              v                                                                                     |
|    [ Background / Offscreen Worker ]                                                               |
|              |                                                                                     |
|   (Boundary 3: Network HTTPS) -> Info Disclosure (Class A Telemetry), Tampering (Policy Rollback)  |
|              v                                                                                     |
|    [ Skanda Backend Server ]                                                                       |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

---

## 2. STRIDE Threat Analysis & Mitigation Register

| Threat ID | STRIDE Category | Threat Vector & Attack Scenario | Impact Severity | Architectural Mitigation Control | Residual Risk Level |
|:---|:---|:---|:---|:---|:---|
| **THREAT-01** | **Spoofing** | Host page script dispatches synthetic click event to fake user override on a `WARN` decision | **HIGH (P1)** | W3C `event.isTrusted === true` assertion; synthetic events (`isTrusted: false`) are rejected | **LOW** |
| **THREAT-02** | **Spoofing** | Host page injects fake CSS/DOM elements resembling Skanda block banners to mislead users | **MEDIUM (P2)** | UI elements rendered inside Closed Shadow DOM with randomized root IDs; strict CSS isolation | **LOW** |
| **THREAT-03** | **Tampering** | Rogue actor modifies policy JSON in IndexedDB to disable DLP detection rules | **CRITICAL (P0)**| Signed JWS packages verified via WebCrypto public key; tampered packages rejected; fail-closed | **NEGLIGIBLE** |
| **THREAT-04** | **Tampering** | Host page DOM mutates input text during asynchronous inspection, desynchronizing offsets | **HIGH (P1)** | Mandatory Re-Inspection Pass: if DOM value post-redaction contains any violation, hard BLOCK | **LOW** |
| **THREAT-05** | **Repudiation** | User denies submitting restricted prompt after clicking override button | **MEDIUM (P2)** | Cryptographic Class B audit event enqueued with timestamp, device thumbprint, and sequence | **LOW** |
| **THREAT-06** | **Information Disclosure** | Class A prompt content or matched PII values leak into telemetry payloads or console logs | **CRITICAL (P0)**| Canonical `egressFilter()` choke point; Class A denylist scanner; automated canary verification | **NEGLIGIBLE** |
| **THREAT-07** | **Information Disclosure** | Full URL path and query parameters leak sensitive document names or tokens | **HIGH (P1)** | Mandatory domain extraction; `destination_domain_hash` computed over canonical hostname only | **LOW** |
| **THREAT-08** | **Information Disclosure** | Attacker infers presence of sensitive keywords via differential timing latency | **MEDIUM (P2)** | Linear-time Aho-Corasick matching; bounded regex execution; constant-time early exits | **LOW** |
| **THREAT-09** | **Denial of Service** | Catastrophic ReDoS: Attacker pastes hostile string triggering exponential backtracking | **HIGH (P1)** | Static AST validator rejects nested quantifiers; 20 ms worker execution timeout with abort | **LOW** |
| **THREAT-10** | **Denial of Service** | Decompression Bomb (e.g., 42.zip): Malicious archive expands to gigabytes in memory | **CRITICAL (P0)**| Streaming ratio monitoring (max 10:1); max 25 MB uncompressed stream limit; offscreen sandbox | **NEGLIGIBLE** |
| **THREAT-11** | **Denial of Service** | 1 MB+ plain text paste freezes browser main thread during typing | **MEDIUM (P2)** | Input length gating: fast-path budget capped at 10 ms; large inputs routed to background worker | **LOW** |
| **THREAT-12** | **Elevation of Privilege** | Malicious PDF exploits parser memory vulnerability to compromise browser process | **CRITICAL (P0)**| Parser execution isolated inside Offscreen Document; JavaScript execution stripped; no native code | **LOW** |
| **THREAT-13** | **Elevation of Privilege** | Administrator publishes policy with blocking rules while capability lock is active | **HIGH (P1)** | Server-side policy compiler enforces capability checks; refuses to sign locked capabilities | **NEGLIGIBLE** |

---

## 3. Deep Dive: Hostile File & Parser Attack Vectors

### 3.1 XML External Entity (`XXE`) & Entity Expansion Bombs
- **Attack Vector:** Uploading a malicious `.docx` or `.xlsx` document containing an XML payload with recursive entity definitions (`<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;">`).
- **Mitigation:** The SAX/XML parser configured in the Offscreen Document explicitly sets `noent: false`, `resolveEntities: false`, and `rejectExternalEntities: true`. All DOCTYPE and external entity definitions are stripped before XML parsing.

### 3.2 PDF Embedded JavaScript & Action Dictionaries
- **Attack Vector:** A PDF file containing `/Launch`, `/JavaScript`, or `/SubmitForm` actions attempting to bypass browser security or trigger unexpected network requests.
- **Mitigation:** The custom PDF stream extractor is a **pure text token parser**. It inspects only stream objects (`/Filter /FlateDecode`) for text layout operators (`Tj`, `TJ`). It completely discards catalog actions, annotation scripts, and interactive form dictionaries.

---

## 4. Residual Risks & Accepted Security Boundaries

In accordance with Section 6, the following residual risks cannot be eliminated client-side and are formally documented for executive awareness:
1. **Inspecting Encrypted / Password-Protected Files:** Client-side DLP cannot decrypt third-party encrypted archives without user credentials. Risk is contained by enforcing the `uninspectable_action` policy (`BLOCK` or `WARN`).
2. **Optical / Screen Exfiltration:** DLP operating on text inputs cannot detect employees taking physical photographs of screens or using OS-level screen capture tools.
3. **Out-of-Band Network Access:** DLP protects supported AI platforms within managed Chromium browsers. Employees using personal mobile devices or unmanaged browsers require corporate Zero Trust Network Access (ZTNA) controls.
