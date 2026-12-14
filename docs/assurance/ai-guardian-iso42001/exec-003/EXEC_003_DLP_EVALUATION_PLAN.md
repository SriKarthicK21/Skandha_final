# SKANDA-AI-GUARDIAN-EXEC-003 — Held-Out DLP Evaluation Plan (Phase 0 Design)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-DLP-PLAN` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`, §8) |
| **Timestamp (IST)** | `2026-12-02T18:55:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Verification Status** | Design Plan Only (`0` new evaluation accuracy claims made in Phase 0) |
| **Prerequisites** | `PRQ-03` (E5 browser DOM pipeline) & `PRQ-07` (DPO corpus sign-off, 2 annotators, CISO/PO thresholds) |

---

## 1. Current State Disclosure (`[FACT]`)

Prior assessment `SKANDA-AI-ASSURANCE-001` Phase 1 ran `extension/lib/detectors.ts` against an agent-constructed synthetic file ([heldout_corpus_v1.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/test-cases/dlp-heldout/heldout_corpus_v1.json)) of **`N = 35`** items (`27` positives across API keys, payment cards, Aadhaar, IBAN/bank, SSN, source code, healthcare/confidential obfuscated text; `8` negatives including Verhoeff/Luhn-invalid decoys).
- **Directive §8 Statistical Rule (`[FACT]`):** **`N = 35`** (typically `1`–`5` samples per class) has excessive binomial confidence uncertainty (Wilson intervals `> ±30–40%` per class) and used single-author labellings. **No production DLP accuracy claims are drawn from `N = 35`**; it serves solely as an exploratory smoke indicator of concrete regex gaps (`AIG-FND-011`, `014`).

---

## 2. Stratified Held-Out Corpus Design (`[RECOMMENDATION]`)

To validate `AIG-FND-011` and `AIG-FND-014` cleanly in `WS-06`:
1. **Strict Dev vs Held-Out Separation:** Tuning/development regex/checksum iterations use a separate `dev_corpus` stored apart from `heldout_corpus_v2`, which is frozen, read-only, and SHA-256 hash-sealed before `WS-06` testing (`exec-003` / signed vault).
2. **Stratification Matrix:**
   - **Data Classes (`8` core tiers):** (a) Cryptographic/API Secrets & Private Keys; (b) Payment Cards (PAN Luhn-valid Visa/MC/Amex); (c) Indian Aadhaar (Verhoeff-valid spaced, hyphenated, unspaced + contextual labels); (d) Indian PAN & Bank/IFSC/IBAN (mod-97); (e) US SSN & Personal Tax IDs; (f) Regulated Healthcare / PHI (`ICD-10`, patient records); (g) Source Code / IP (`TypeScript`, `Python`, `SQL` + internal headers); (h) Multilingual / Obfuscated Confidential Payloads.
   - **Formats Across Each Class:** Plain text, JSON object values, CSV rows, fenced code blocks, multiline prompts, Base64/URL-encoded variants, Unicode homoglyphs / zero-width spoofs (`\u200B`), and Japanese/regional confidential banners.
   - **Hard Negatives:** Look-alike 12-digit invoice numbers (Verhoeff-invalid), 16-digit tracking/UUID strings (Luhn-invalid), synthetic `"EXAMPLE_KEY"` documentation placeholders, benign code comments referencing key patterns without entropy/prefix validity.
   - **Input Paths (`E5`):** Direct keyboard input, `contenteditable` paste (`Ctrl+V` / Clipboard), multi-paragraph selection replace (`writeBackText`), and file attachment (`txt`/`csv`/`json`/unsupported PDF fail-closed).

---

## 3. Sample Size & Statistical Protocol (`[FACT]` / `[RECOMMENDATION]`)

- **Per-Class Sample Size Formula (`§8`):**  
  \[
  n \approx \frac{1.96^2 \cdot p(1 - p)}{E^2}
  \]
  At `95%` confidence, margin of error $E = 0.05$, and expected sensitivity/precision $p = 0.90$:  
  \[
  n = \frac{3.8416 \times 0.90 \times 0.10}{0.0025} \approx \mathbf{138.3 \rightarrow 139 \text{ positives per class}}
  \]
- **Planned Held-Out Allocation:** **`139` positives × `8` classes = `1,112` positives**, paired with **`139` hard negatives × `8` domain strata = `1,112` negatives** (estimating per-stratum FPR within $\pm 5\%$ margin as well) = **`2,224` total frozen samples**. *(Zero real customer PII or secrets; synthetic checksum-valid strings only per `PRQ-07` DPO sign-off.)*
- **Double-Blind Labelling & Inter-Rater Agreement:** Two independent human annotators label every sample blind to detector code, recording **Cohen's kappa ($\kappa$)** agreement target $\kappa \ge 0.85$ with third-reviewer adjudication for any disagreements before freezing SHA-256.
- **Metrics Reported Per Class & Overall:** Confusion matrix (`TP/FP/FN/TN`), Precision, Recall, $F_1$, FPR, FNR, **Wilson score 95% confidence intervals**, macro- & micro-averages, redaction completeness (`0` raw token leaks), and p50/p95/p99 latency split by **detection (`E1`)** vs **end-to-end DOM intercept -> block/writeback (`E5` real Chrome/Edge)** with hardware/browser specs recorded.

---

## 4. `PROPOSED` Risk-Tier Acceptance Thresholds *(For CISO & Product Sign-Off `PRQ-07`)*

*(Explicitly labelled **`PROPOSED`** — awaiting `PRQ-07` human approval; not enforced as passing criteria until ratified.)*

| Risk Tier | Classes Included | Proposed Min Recall | Proposed Min Precision | Proposed Max FPR | Proposed Redaction Accuracy | Proposed E5 p95 Latency |
|---|---|---|---|---|---|---|
| **Critical Secrets (`T1`)** | API Keys, Auth Tokens, Private Keys | `>= 98.0%` | `>= 95.0%` | `<= 2.0%` | `100.0%` | `<= 50 ms` |
| **Regulated PII & PCI (`T2`)** | Payment Cards (Luhn), Aadhaar (Verhoeff), SSN, IBAN, PHI | `>= 95.0%` | `>= 92.0%` | `<= 3.0%` | `100.0%` *(first-6/last-4 or full)* | `<= 50 ms` |
| **Proprietary IP & Policy (`T3`)** | Source Code, Internal Confidential, Multilingual | `>= 88.0%` | `>= 85.0%` | `<= 5.0%` | `>= 98.0%` *(or block)* | `<= 75 ms` |
