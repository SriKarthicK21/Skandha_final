# SKANDA ENTERPRISE AI GUARDIAN – INCREMENT 4 VERIFICATION SPECIFICATION
## Specification-First Security, Accuracy, Adversarial, and Mutation Test Matrix

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 0.5, WS-11, 3, 5)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Specification Status:** `AUTHORITATIVE SPECIFICATION (Pre-Implementation Baseline)`
- **Compensating Control:** Authored and cryptographically recorded prior to any implementation in accordance with Section 0.5.

---

## 1. Test Architecture & Principles

In accordance with Directive Section 1 (Principles and Trust Model) and Section 2 (WS-11):
1. **100% Synthetic Data:** All test values are generated algorithmically or sourced from official public test specimens (e.g., standard payment network test cards, specimen government IDs). Real PII, real customer credentials, or real proprietary documents are strictly forbidden.
2. **Runtime Canary Generation:** Privacy canary tokens are constructed at runtime from templates (`CANARY_INC4_<UUID>_<CATEGORY>`), ensuring they never resemble leaked production credentials or trigger false alarms in external secret scanners.
3. **Compensating Controls for Self-Validation:** Because the session acts as both architect and validator, compensating controls are enforced:
   - Specification-first test matrix committed before code.
   - Ten intentional security mutations (MUT-INC4-01 to MUT-INC4-10) to verify test sensitivity.
   - Explicit declaration of test limitations and synthetic corpus boundaries.

---

## 2. Test Suite Matrix & Verification Inventory

The test architecture spans nine distinct verification categories:

| Suite ID | Category | Target Subsystem | Test Objective | Pass Criteria | Environment |
|:---|:---|:---|:---|:---|:---|
| **ACC-01** | Accuracy | Financial Detectors | Validate Luhn check, network BINs, IBAN Mod-97 | 100% precision on synthetic corpus, 0 false positives on arbitrary 16-digit strings | `UNIT / FIXTURE` |
| **ACC-02** | Accuracy | Credential Detectors | Validate AWS, GCP, GitHub, Slack, Private Keys | Correct category assignment, boundary detection | `UNIT / FIXTURE` |
| **ACC-03** | Accuracy | Country Packs (IN, SG, US, UK, DE, PH, NG, JP) | Validate national ID checksums (Aadhaar, NRIC, SSN, NIN, etc.) | 100% specimen detection, rejection of invalid check-digits | `UNIT / FIXTURE` |
| **ADV-01** | Adversarial | Normalization & Evasion | Zero-width spaces, homoglyphs, confusable folding | Detection succeeds despite obfuscation, offset map aligns | `UNIT` |
| **ADV-02** | Adversarial | Encodings & Splitting | Base64 strings, URL encoding, newline splits | Bounded decoding extracts payload without runaway recursion | `UNIT` |
| **RED-01** | Resource / ReDoS | Catastrophic Backtracking | Hostile regex strings with repeated alternations | Execution halts $\le 20$ ms with `TIMEOUT` diagnostic; main thread never freezes | `UNIT / WORKER` |
| **RED-02** | Resource / Load | 1 MB Pastes & Long Lines | Ingest 1 MB text blocks and 50,000-character lines | Inspection finishes within budget or sets `INSPECTION_TRUNCATED` | `PERFORMANCE` |
| **ENF-01** | Enforcement | Fast-Path Interception | Text $< 4$ KB in ChatGPT/Claude/Gemini/Copilot | Synchronous `preventDefault()` called $\le 10$ ms on violation | `BROWSER_FIXTURE` |
| **ENF-02** | Enforcement | Asynchronous Path | Text $\ge 4$ KB and Attachments | Synchronous cancel followed by verified resumption or user prompt | `BROWSER_FIXTURE` |
| **ENF-03** | Enforcement | Redaction Write-Back | DOM input value replacement & re-inspection | Content replaced with `[REDACTED_*]`; re-inspection verifies clean state | `BROWSER_FIXTURE` |
| **ATT-01** | Attachments | Isolated Offscreen Parsing | PDF, DOCX, XLSX, CSV, JSON extraction | Content parsed in offscreen context; zero leakage to DOM | `OFFSCREEN_SANDBOX` |
| **ATT-02** | Attachments | Hostile File Containment | Zip bombs (100:1 ratio), XML entity bombs, encrypted files | Process aborts safely; `ERROR_DECOMPRESSION_BOMB_DETECTED` | `OFFSCREEN_SANDBOX` |
| **PRIV-01** | Privacy | Telemetry Egress Boundary | End-to-end canary injection through prompt, paste, and files | Zero canary tokens found in IndexedDB, outbox, logs, or network payloads | `CANARY_VERIFICATION` |
| **POL-01** | Policy | Policy Schema v2 | Schema validation, capability checks, sequence ordering | Rejects policies with locked capabilities; rejects stale sequences | `INTEGRATION` |
| **MUT-01..10** | Mutation | Security Controls | Injected code defects across 10 core controls | 10/10 mutations detected by automated test failures | `MUTATION_HARNESS` |

---

## 3. Detailed Verification Specifications

### 3.1 Detection Accuracy Specification (`ACC-01` to `ACC-03`)
- **Corpus Construction:**
  - Positive Specimens: Validated synthetic numbers generated via standard check-digit algorithms (e.g., valid Luhn numbers with test BINs `411111...`, valid IBAN specimens, specimen Aadhaar numbers generated via Verhoeff algorithm).
  - Negative Specimens: Plausible formatted numbers failing check-digit verification.
  - Hard Negatives: Log files with timestamps, IP addresses, hexadecimal hashes, minified JavaScript, CSS color codes, and UUIDs.
- **Reporting Metrics:**
  $$\text{Precision} = \frac{TP}{TP + FP}, \quad \text{Recall} = \frac{TP}{TP + FN}, \quad \text{FPR} = \frac{FP}{FP + TN}$$
- **Pass Threshold:** 100% precision on checksum-backed identifiers on synthetic corpora; 0% false positives on standard code/log fixtures.

### 3.2 Adversarial & Evasion Specification (`ADV-01`, `ADV-02`)
- **Test Vectors:**
  1. *Zero-Width Infiltration:* `p\u200Ba\u200Bs\u200Bs\u200Bw\u200Bo\u200Br\u200Bd = "secret"`
  2. *Cyrillic Homoglyphs:* Substituting Latin 'a', 'e', 'o', 'p' with Cyrillic equivalents (`\u0430`, `\u0435`, `\u043E`, `\u0440`).
  3. *Confusable Digits:* Full-width digits (`１２３４...`) and circled digits.
  4. *Base64 Bounded Ingestion:* Standard single-layer base64 encoded private key block.
- **Pass Requirement:** The normalizer must collapse obfuscations, match the underlying pattern, and map the match boundaries back to the raw string offsets for accurate DOM redaction.

### 3.3 ReDoS & Resource Containment Specification (`RED-01`, `RED-02`)
- **Adversarial Pattern:** `(a+)+$`, `(a|aa)+$`, `(a|a?)+$` evaluated against $10,000$ repetitions of `'a'` followed by `'!'`.
- **Tenant Asset Safety:** Static AST checker must reject nested quantifiers at authoring time.
- **Worker Execution Guard:** If an unverified regex executes, the dedicated worker must enforce an `AbortController` timeout of 20 ms. If aborted, the engine returns `MATCH_TIMEOUT` and fails closed according to tenant policy.

### 3.4 Interception Timing & Verified Resumption Specification (`ENF-01`, `ENF-02`)
- **Fast-Path Benchmarking:** Ingest 100 simulated keyboard inputs into ChatGPT textarea fixture. Every input must resolve $\le 10$ ms.
- **Asynchronous Cancellation:** On 10 KB prompt, verify that the browser's default submission was aborted synchronously (`defaultPrevented === true`).
- **Resumption Validation:** Re-trigger submission via adapter. Verify that the prompt is delivered to the platform's internal state without triggering infinite recursion in the content script listener.

### 3.5 Attachment Security & Containment Specification (`ATT-01`, `ATT-02`)
- **Corpus Structure:**
  - Benign Fixtures: 100 KB PDF with specimen text, 50 KB DOCX with tables, 20 KB XLSX with numbers, CSV, JSON.
  - Malicious Fixtures: 42.zip decompression bomb (synthetic 1000:1 ratio), XML external entity (`XXE`) probe document, PDF with embedded JavaScript action (`/JS (app.alert(1))`), password-protected archive.
- **Containment Checks:**
  - Offscreen document execution only.
  - Streaming size monitoring halts processing when extracted text exceeds 5 MB or uncompressed stream exceeds 25 MB.
  - PDF parser strips and ignores all JavaScript dictionaries.

### 3.6 Privacy Canary Verification Specification (`PRIV-01`)
- **Canary Protocol:**
  1. Mint unique canary strings:
     - `CANARY_PROMPT_SECRET_987654`
     - `CANARY_PASTE_PAN_4111111111111111`
     - `CANARY_ATTACHMENT_CONTENT_XYZ123`
  2. Inject canaries into Content Script inputs and trigger policy evaluation.
  3. Inspect all persistent storage layers:
     - IndexedDB (`ai_guardian_db`: `outbox`, `policy_store`, `audit_events`)
     - Extension Storage (`chrome.storage.local`, `chrome.storage.session`)
     - Service Worker and Content Script console log outputs
     - Active DOM notification elements
     - Outbox network payload queue
  4. Pass Criterion: Exactly ZERO canary strings present outside inspecting process memory.

---

## 4. Security Mutation Testing Specification (`MUT-INC4-01` to `MUT-INC4-10`)

To prevent tautological test suites, ten core security controls will be validated via code mutation in disposable tests:

| Mutation ID | Targeted Control | Injected Mutation Code | Expected Test Failure |
|:---|:---|:---|:---|
| **MUT-INC4-01** | Luhn Checksum Guard | `function isValidLuhn() { return true; }` | `ACC-01` fails on invalid test card numbers |
| **MUT-INC4-02** | Privacy Egress Filter | Skip `redactClassAData()` in telemetry outbox | `PRIV-01` fails with canary leak detected |
| **MUT-INC4-03** | Redaction Re-Inspection | Bypass `reinspectDOM()` post-redaction | `ENF-03` fails to detect residual sensitive spans |
| **MUT-INC4-04** | Synchronous Cancel | Remove `event.preventDefault()` in fast path | `ENF-01` fails on unblocked submission event |
| **MUT-INC4-05** | Decompression Bomb Defense | Disable byte expansion ratio monitor | `ATT-02` fails to abort on synthetic 100:1 archive |
| **MUT-INC4-06** | Safe Regex AST Validator | Allow nested quantifiers `(a+)+` | `RED-01` fails to reject hostile tenant regex |
| **MUT-INC4-07** | Trusted User Gesture Check | Remove `event.isTrusted` validation on override | `ENF-01` fails on page-synthesized click override |
| **MUT-INC4-08** | Capability Lock Refusal | Allow policy publish with `LOCKED` capability | `POL-01` fails to reject unauthorized policy draft |
| **MUT-INC4-09** | Offscreen Context Isolation | Execute attachment parser in Content Script | `ATT-01` fails security boundary isolation test |
| **MUT-INC4-10** | Monotonic Policy Sequence | Allow policy sequence number downgrade | `POL-01` fails on sequence rollback injection |

---

## 5. Cryptographic Seal of Verification Specification

In accordance with Section 0.5, this specification is finalized, sealed, and its SHA-256 digest recorded prior to implementation:

- **Specification ID:** `SPEC-INC4-VERIFY-001`
- **Sealed Timestamp:** `2026-11-20T06:25:00.000Z`
- **Authoring Role:** Principal Security Architect & Lead Technical Assurance Specialist
- **Integrity Rule:** Any post-implementation modification to this specification requires a documented variance report and explicit human re-authorization.
