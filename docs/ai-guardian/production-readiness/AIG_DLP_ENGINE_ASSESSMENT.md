# SKANDA AI GUARDIAN — D4: DLP and Classification Engine Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D08` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D4 — DLP and Classification` (Deliverable #8) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope
Covers all data classification, pattern/checksum detectors, entropy analysis, file inspection, redaction, AI-assisted classification exposure, and action enforcement across `extension/lib/detectors.ts`, `extension/lib/documents.ts`, `extension/entrypoints/content.ts`, `server/services/ai/gateway/OutboundDataProtection.ts`, and `server/services/ai/secrets/RedactionScrubber.ts`.

---

## 2. Inventory of Existing Detectors (`FACT`)

| Category | Extension (`extension/lib/detectors.ts`, `WT_ONLY`) | Server AI Gateway (`OutboundDataProtection.ts`, `WT_ONLY`) | Method & Validation | Configurability |
|---|---|---|---|---|
| Private Keys | `private_key`: BEGIN RSA/EC/OPENSSH PEM regex (`conf 0.99`) | Throws `403` on `BEGIN PRIVATE KEY` / `BEGIN RSA PRIVATE KEY` (`lines 182-187`) | Regex substring (`NO` ASN.1 parser; misses PGP/PKCS#8 encrypted headers) | Hardcoded |
| API Keys / Secrets | `api_key`: `sk-`, `AKIA`, `gh[pousr]_`, `xox[baprs]-` (`conf 0.96`) | `AIza...`, `sk_live_...` (`RedactionScrubber` adds `sk_test_`, `bearer`, `key=`) | Prefix regex only (**NO entropy detector**; misses `SKANDA-TEST-`, Azure SAS, JWTs, DB URIs) | Hardcoded |
| Credentials | `credential`: `password\|passwd\|pwd\|client_secret\|refresh_token` assignment | Absent from `OutboundDataProtection` (`header` strip in `RedactionScrubber`) | Assignment regex (`>=6` chars) | Hardcoded |
| Payment Cards | `payment_card`: 13-19 digit regex **+ Luhn** (`detectors.ts:7,15-25`) | Same regex **+ Luhn** (`OutboundDataProtection.ts:101,200`) | Regex + Luhn mod-10 checksum | Hardcoded |
| Indian Aadhaar | `aadhaar`: `\b\d{4}[ -]\d{4}[ -]\d{4}\b` (**NO Verhoeff!** Misses unspaced 12 digits!) | Spaced or 12 digits **+ Verhoeff checksum** (`OutboundDataProtection.ts:120-130`) | Split parity! Server uses Verhoeff; Extension omits Verhoeff -> FPs | Hardcoded |
| Indian PAN | `pan`: `[A-Z]{5}[0-9]{4}[A-Z]` (`conf 0.80`) | Same regex (`validatePAN`) | Regex only (high benign risk unless context-weighted) | Hardcoded |
| Email | `email`: standard RFC-like email regex (`conf 0.99`) | Same (`OutboundDataProtection.ts:234`) | Regex (no corporate vs public domain exclusion) | Hardcoded |
| Confidential Markings | `internal_confidential`: 4 English phrases only (`STRICTLY CONFIDENTIAL`, etc.) | Absent | English uppercase phrase regex | Hardcoded |
| Bank / UPI | `bank_account`: `account\|a/c` + 9-18 digits or Indian UPI handles (`@oksbi`, `@ybl`, etc.) | Absent | Regex + UPI suffix list | Hardcoded |
| Source Code / IP | **NOT IMPLEMENTED** | **NOT IMPLEMENTED** | Missing AST / keyword-density / entropy pipeline | None |
| US SSN / Passport / Global PII / Health PHI | **NOT IMPLEMENTED** | **NOT IMPLEMENTED** | Zero SSN/ICD-10/MRN/IBAN/GDPR special category detectors | None |
| Attachments (`documents.ts`) | 21 plain-text extensions `<= 2MB` read locally; PDF/DOCX/XLSX disabled (`inspectable: false` -> triggers `block`) | N/A | Text read + `scanText`; binary formats hard-refused | Hardcoded |

---

## 3. T2 Measured Accuracy on Synthetic Labelled Corpus (`EVD-012`)

Executed directly under T2 (`tools/run_dlp_corpus_eval.mjs`) against `evidence/dlp-corpus/corpus.json` (`26` strictly fabricated test items: PCI Luhn test cards, reserved non-UIDAI `0000`/`1000` Verhoeff Aadhaar values, `example.com` emails, `SKANDA-TEST-` fake tokens, English/French/Hindi/Japanese confidential texts, TypeScript snippet, SSA reserved SSN `900-00-0001`, synthetic PHI). Zero real PII or live-format secrets used. Total corpus scan latency across 26 inputs: `4.162 ms` (`< 1.8 ms` max single item).

| Engine | TP | FP | TN | FN | Precision | Recall | FPR | FNR |
|---|---|---|---|---|---|---|---|---|
| **Extension (`detectors.ts`)** | `12` | `2` | `5` | `7` | **`85.71%` (`0.8571`)** | **`63.16%` (`0.6316`)** | **`28.57%` (`0.2857`)** | **`36.84%` (`0.3684`)** |
| **Server (`OutboundDataProtection.ts`)** | `10` | `0` | `7` | `9` | **`100.00%` (`1.0000`)** | **`52.63%` (`0.5263`)** | **`0.00%` (`0.0000`)** | **`47.37%` (`0.4737`)** |

### Breakdown Highlights (`dlp_eval_results.json`, `EVD-012`)
- **Why Extension had `28.57%` FPR (`2` false positives):** `DLP-CC-03` (`4111 1111 1111 1112`, invalid Luhn card) and `DLP-AAD-03` (12-digit invoice ID failing Verhoeff) both triggered `aadhaar` in `extension/lib/detectors.ts` because it lacks Verhoeff verification! `OutboundDataProtection.ts` rejected both (`0%` FPR).
- **Zero-recall categories (`FN` gaps):**
  - `api_key` (`0%` on non-prefix `SKANDA-TEST-` token — confirms zero Shannon entropy / generic secret assignment detection).
  - `aadhaar` unspaced `DLP-AAD-02` (`0%` in extension — missed by regex `\d{4}[ -]\d{4}[ -]\d{4}`).
  - `source_code` (`0%`), `ssn` (`0%`), `phi` (`0%`).
  - **Multilingual:** `lang:ja` (`0%` recall on Japanese `社外秘`), `lang:fr` (`50%` recall — caught email, missed French `CONFIDENTIEL`).
- **Redaction Gap (`AIG-FND-011`):** `redactText()` (`detectors.ts:45-54`) masks ONLY private keys, API keys, passwords, PAN, spaced Aadhaar, and emails. It **fails to redact** Luhn credit cards, unspaced Aadhaar, bank accounts/UPI, and confidential strings — leaking raw sensitive numbers even when `redact` action is selected!
- **Third-Party AI Classification Exposure (§7 D4):** Extension runs strictly locally (zero third-party LLM egress). Backend `GeminiProviderAdapter` fails closed in `Mode P` (`Gate SI-D01`, `EVD-013`), and `OutboundDataProtection` refuses `RESTRICTED` payloads (`line 161`) — **no default raw transfer to external models occurs today (`GOOD`)**.

---

## 4. Enforcement Actions Matrix (`content.ts:166-237`)

| Action | Trigger Condition Today (`evaluateLocalPolicy`) | Override Allowed? | Evidence / Audit Recorded | Gap |
|---|---|---|---|---|
| `allow` | Zero findings & zero uninspectable files | N/A | Class B metadata (`decision=ALLOW`) to local outbox only | Ignores active tenant JWS policy (`AIG-FND-010`) |
| `warn` | `email` only (`score < 55`) | Yes ("Proceed Anyway" button) | Logs `WARN` decision locally | Click "Proceed Anyway" does NOT log explicit override ack event |
| `redact` | Never auto-selected by `evaluateLocalPolicy()` (`lines 50-94`)! | Triggered only if policy sets `'redact'` | Logs `REDACT` / `APPLIED` | `evaluateLocalPolicy()` never returns `'redact'`; `redactText()` omits cards/bank |
| `block` | `private_key`, `api_key`, `credential`, `payment_card`, OR uninspectable file | No (DOM cancel) | Logs `BLOCK` locally (egress off) | Client DOM only; bypassed by DevTools, copy-fragment, or Incognito |
| `approval` | `aadhaar`, `pan`, `internal_confidential`, `bank_account`, or `score >= 55` | No workflow exists — behaves as hard DOM block! | Logs `APPROVAL` locally | Zero backend approval/exception request workflow exists |

---

## 5. Findings (`AIG-FND-*`) & Gaps (`AIG-GAP-*`)
- **`AIG-FND-011` (Critical / P0, `ESC-P0-05`):** Extension omits Verhoeff Aadhaar check (`28.57%` FPR), misses unspaced Aadhaar, and `redactText()` skips cards/bank/unspaced Aadhaar/confidential strings. -> Gap **`AIG-GAP-008`**.
- **`AIG-FND-014` (High / P1):** Binary PDF/DOCX/XLSX blocked uninspected; zero source code, SSN, PHI, or multilingual confidential detectors (`0%` recall). -> Gap **`AIG-GAP-009`**.

---

## 6. Target Design (`RECOMMENDATION`), Tests & Domain Maturity
- **Target Pipeline:** `Unicode NFKC Normalise -> Deterministic Checksum & Secret/Entropy Detectors + Keyword Context Proximity -> Custom Tenant Patterns / Document Fingerprints -> Policy Rule Decision (Allow/Warn/Redact/Block/Escalate) -> Optional Redacted-First Opt-In AI Disambiguation (advisory only; never weakens deterministic block) -> Class B Audit`. Unify `Verhoeff` + complete redactor between extension and `OutboundDataProtection.ts`.
- **Required Tests:** Expanded 500+ item synthetic corpus covering Unicode homoglyphs, Base64/hex evasion, multi-language PII/confidentiality, source code across 10 languages, binary PDF/DOCX/XLSX extraction under isolated worker timeout, and p95 latency (`< 15 ms`) validation.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (split detectors, `28.57%` FPR, missing redaction coverage, unimplemented IP/SSN/PHI). P0 override (`AIG-FND-011`): Capped <= 2 -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-03`, `OQ-04` (opt-in policy for advisory AI disambiguation).
