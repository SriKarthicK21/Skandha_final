# SKANDA AI GUARDIAN — DLP Detection & Redaction Accuracy Report

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P1-DLP` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:45:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Status** | `MEASURED — THRESHOLDS PENDING APPROVAL (PRQ-06)` |
| **Evidence References** | `EVD-006` (`test-cases/dlp-heldout/heldout_corpus_v1.json`), `EVD-007` (`runs/p1-functional/p1_functional_results.json`), `extension/lib/detectors.ts:1-54`, `server/services/ai/gateway/OutboundDataProtection.ts:60-241` |

> **Label Legend:** **`[FACT]`** Measured execution output on versioned synthetic corpus | **`[RECOMMENDATION]`** Proposed engineering remediation.

---

## 1. Corpus & Threshold Governance (§6.3) (`[FACT]`)

- **Dataset Used:** `SKANDA-AIA-DLP-HELDOUT-V1` (`version: 1.0`, `35` restricted synthetic `SKANDA-TEST-` samples: `27` sensitive positives across plain text, JSON, CSV, multiline, code, Base64, URL-encoded, zero-width, Unicode homoglyph, `64 KB` large payload, and multi-class prompts; `8` negative controls including `4` Verhoeff/Luhn-invalid 12-digit and 16-digit numeric decoys). EXEC-002 had not created a held-out split (`R0` stopped prior to R1).
- **Acceptance Threshold Status:** **`PENDING` (`PRQ-06`)** — per Directive §6.3, no thresholds are invented by the assessor; raw measured metrics are reported below.

---

## 2. Measured Extension DLP Metrics (`extension/lib/detectors.ts`) (`[FACT]`)

Executed (`AGENT_AUTOMATED`) against `scanText()`, `scoreFindings()`, and `redactText()` (`EVD-007`):

| Aggregate Metric (`N = 35`) | Measured Value | Raw Counts & Observations |
|---|---|---|
| **Precision** | **`80.00%`** | `16 TP / (16 TP + 4 FP)` |
| **Recall (Sensitivity)** | **`59.26%`** | `16 TP / (16 TP + 11 FN)` |
| **False-Positive Rate (FPR)** | **`50.00%`** | `4 FP / (4 FP + 4 TN)` *(100% false-positive rate across the `4` benign numeric trace/invoice decoys)* |
| **False-Negative Rate (FNR)** | **`40.74%`** | `11 FN / (16 TP + 11 FN)` |
| **Classification Accuracy (Exact Category)** | **`55.56%`** | `15 / 27` positives matched expected category *(e.g. Postgres URI `HO-KEY-06` hit `email` rule with score `8`, never `credential`)* |
| **Redaction Accuracy (On Test Tokens)** | **`51.85%`** | `14 / 27` (`redactText()` omits `payment_card`, `bank_account`, `internal_confidential`, unspaced Aadhaar, URL/Base64/zero-width) |
| **Detection + Redaction Latency (`p50` / `p95`)** | **`11 µs` / `1,156 µs`** | Includes `64 KB` payload `HO-LARGE-01` (`1,692 µs`) |

### Per-Class Breakdown (`EVD-007`)

| Data Class | `N` | TP | FN | FP | TN | Observed Gaps (`[FACT]`) |
|---|---:|---:|---:|---:|---:|---|
| `api_key` | `6` | `3` | `3` | `0` | `0` | Detects `sk-`, `AKIA`, `ghp_` plaintext + `64 KB`; misses Base64 (`HO-KEY-04`), URL-encoded (`HO-OBF-01`), zero-width (`HO-OBF-02`), Gemini `AIza...` prefix. |
| `credential` | `2` | `2` | `0` | `0` | `0` | `HO-KEY-05` (`password=`) detected cleanly; **`HO-KEY-06` DB URI matched ONLY as `email` (`score: 8`)** instead of credential/connection string. |
| `private_key` | `1` | `1` | `0` | `0` | `0` | PEM RSA private key detected & redacted cleanly. |
| `payment_card` | `2` | `2` | `0` | `0` | `0` | Luhn-validated in `scanText()`, **but `HO-CARD-01` spaced card ALSO false-matched `aadhaar` on first 12 digits**, and `redactText()` omits `payment_card` (`HO-CARD-02` unredacted). |
| `aadhaar` | `2` | `1` | `1` | `0` | `0` | Spaced `HO-AAD-01` detected without Verhoeff; unspaced JSON `HO-AAD-02` missed (`FN`). |
| `benign_number` | `4` | `0` | `0` | `4` | `0` | **`4/4` false positives (`aadhaar`)**: both Verhoeff-invalid 12-digit IDs AND the first 12 digits of 16-digit Luhn-invalid invoice/trace numbers! |
| `pan` / `email` | `2` | `2` | `0` | `0` | `0` | Detected & redacted (`PAN` lacks structural context checks). |
| `bank_account` | `3` | `2` | `1` | `0` | `0` | Account keyword + UPI `@oksbi` detected; ISO 13616 **IBAN `HO-BANK-02` missed**; `0/3` redacted (`redactText()` omits bank/UPI). |
| `us_ssn` | `1` | `0` | `1` | `0` | `0` | Zero US SSN detector (`0%` recall). |
| `pii_phone` | `1` | `0` | `1` | `0` | `0` | Zero phone number detector (`0%` recall). |
| `source_code` | `2` | `0` | `2` | `0` | `0` | Zero TypeScript/Python/SQL source-code detector (`0%` recall; `AIG-FND-014`). |
| `internal_confidential` / `financial` | `3` | `1` | `2` | `0` | `0` | Matches 4 English phrases only; misses EBITDA/financial M&A (`HO-CONF-02`) and fullwidth Unicode homoglyphs (`HO-CONF-03`). |
| `multi_class` / `benign` | `5` | `1` | `0` | `0` | `4` | Multi-class prompt scored `100`; `4/4` plain/JSON/CSV benign prose passed cleanly (`TN`). |

---

## 3. Comparison with Backend AI Gateway (`OutboundDataProtection.ts`) (`[FACT]`)

- `OutboundDataProtection.ts:99-137` implements genuine **Luhn (`validateLuhn`)** and **Verhoeff (`validateAadhaar`)** checks (verified on `HO-AAD-01` = `true`, Verhoeff-invalid decoys = `false`, `EVD-007`), **yet**:
  1. `extension/lib/detectors.ts` does **not** import or share Verhoeff validation (`AIG-FND-011` **`STILL_OPEN`**).
  2. Live Express chat routes (`server/geminiAiChatRoutes.ts`) bypass `OutboundDataProtection` (`Phase 2`).
- **`[RECOMMENDATION]`:** Unify extension & gateway detectors (add Verhoeff, word/hyphen boundary guards after 12 digits so 16-digit numbers never match Aadhaar, decode zero-width/homoglyph/URL normalization safely, add connection-string/SSN/IBAN/source-code rules, and complete `redactText()` coverage for every detected class) before submitting thresholds under `PRQ-06`.
