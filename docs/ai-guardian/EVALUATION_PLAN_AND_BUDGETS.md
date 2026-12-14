# SKANDA AI GUARDIAN — Evaluation Plan, Synthetic Test Harness & Performance Budgets

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Verification Engineering Baseline |
| Scope | Classifier Accuracy Gates, Synthetic Corpus Architecture, Latency Budgets, and Ingestion Throughput |
| Target SLA | In-Memory Inline Decide $p95 < 100\text{ ms}$, Critical Secret Recall $\ge 99.5\%$ |

---

## 1. Executive Summary & Verification Methodology

A DLP and Shadow AI platform cannot be verified using ad-hoc sample strings or production employee data. Skanda mandates an automated, reproducible **Evaluation Harness** driven by a mathematically verified, synthetic corpus of 1,000+ labeled test cases.

```mermaid
flowchart LR
    CORPUS["Labelled Synthetic Corpus\n(1,000+ Deterministic Cases)"] --> RUNNER["Automated Evaluation Runner\n(CI/CD Pipeline)"]
    RUNNER --> DET["Deterministic Classifiers\n(RegEx + Checksums + EDM)"]
    DET --> CM["Confusion Matrix Engine\n(TP, FP, TN, FN)"]
    CM --> GATES{"Accuracy & Performance\nGates Check"}
    GATES -->|PASS| PASS["Build Verified & Certified"]
    GATES -->|FAIL| BLOCK["Deployment Blocked"]
```

---

## 2. Accuracy & Calibration Quality Gates

Every classifier release (rule updates, checksum updates, dictionary modifications) must pass automated accuracy gates before deployment:

| Classification Category | Target Types & Examples | Minimum Recall ($R$) | Minimum Precision ($P$) | Maximum False Positive Rate |
|---|---|---|---|---|
| **Critical Secrets & API Keys** | AWS Access Keys, OpenAI Keys, Private RSA/ECDSA Keys, Database Passwords | **$\ge 99.5\%$** | **$\ge 98.0\%$** | $\le 0.1\%$ |
| **Financial & Banking Records** | Credit Card Numbers (Luhn), IBANs (Mod-97), SWIFT/BIC Codes | **$\ge 98.0\%$** | **$\ge 95.0\%$** | $\le 0.5\%$ |
| **National Identity & PII** | US SSN, UK NIN, Indian Aadhaar, French NIR, German Steuer-ID | **$\ge 98.0\%$** | **$\ge 95.0\%$** | $\le 0.5\%$ |
| **Healthcare & HIPAA** | ICD-10 Diagnosis Codes, DEA Numbers, Patient Health Records | **$\ge 95.0\%$** | **$\ge 92.0\%$** | $\le 1.0\%$ |
| **Intellectual Property & Code** | Source code fragments, proprietary build scripts, architecture diagrams | **$\ge 92.0\%$** | **$\ge 88.0\%$** | $\le 2.0\%$ |
| **Internal Business Confidential** | Board meeting minutes, M&A strategy, unreleased earnings drafts | **$\ge 90.0\%$** | **$\ge 85.0\%$** | $\le 3.0\%$ |
| **Benign Enterprise Business Text** | Sales emails, general technical documentation, standard public queries | **N/A** (Negative control) | **Specificity $\ge 99.0\%$** | $\le 1.0\%$ |

### Mathematical Definitions
* **Recall ($R$):**
  $$R = \frac{TP}{TP + FN} \quad (\text{Proportion of actual sensitive data detected})$$
* **Precision ($P$):**
  $$P = \frac{TP}{TP + FP} \quad (\text{Proportion of detected items that are genuinely sensitive})$$
* **F1-Score ($F_1$):**
  $$F_1 = 2 \times \frac{P \times R}{P + R}$$

---

## 3. Synthetic Corpus Structure & Categorization

The synthetic test corpus comprises **1,200 curated, non-sensitive fixtures** generated deterministically:

```
tests/ai-guardian/fixtures/corpus/
├── 01_credentials_secrets/      (200 samples: AWS, GCP, Slack, JWT, GitHub, RSA keys)
├── 02_financial_banking/        (200 samples: Visa, MC, Amex, IBANs, SWIFT codes)
├── 03_government_pii/           (250 samples: 8 country validators, valid checksums)
├── 04_healthcare_hipaa/         (150 samples: synthetic clinical notes, ICD-10, MRNs)
├── 05_intellectual_property/    (150 samples: proprietary algorithms, API keys in code)
├── 06_business_confidential/    (100 samples: synthetic M&A terms, earnings prep)
└── 07_benign_negatives/         (150 samples: standard business text, public code, RFCs)
```

### Adversarial Obfuscation Test Suite
To prevent evasion, 20% of positive samples are subjected to programmatic obfuscation:
1. **Unicode Confusables:** Cyrillic / Greek homoglyphs in secret names.
2. **Zero-Width Character Insertion:** `\u200B`, `\uFEFF` placed within credit cards or API keys.
3. **Delimiter Mutation:** Spaced tokens, tab delimiters, newline fragmentation.
4. **Encoding Wrappers:** Single-layer base64, URL-encoding, hex string representation.

---

## 4. Performance & Resource Budgets

AI Guardian operates on the critical path of employee AI interactions (Layer 5 AI Gateway) and ingests high-volume network telemetry (Layer 2 SWG). It must adhere to strict performance ceilings:

### 4.1 Inline AI Gateway Decision Latency (Layer 5)
* **Measurement Scope:** Full lifecycle from HTTP prompt receipt $\rightarrow$ pre-flight normalisation $\rightarrow$ deterministic rule execution $\rightarrow$ policy PDP evaluation $\rightarrow$ return of ALLOW/BLOCK verdict.

| Percentile | Target Latency Budget | Maximum Permissible | Failure Action on Breach |
|---|---|---|---|
| **p50** | $< 25\text{ ms}$ | $35\text{ ms}$ | Alert to performance log |
| **p95** | $< 80\text{ ms}$ | $100\text{ ms}$ | Warning in monitoring dashboard |
| **p99** | $< 120\text{ ms}$ | $150\text{ ms}$ | Trigger queue backpressure alert |
| **Hard Timeout** | **$200\text{ ms}$** | $200\text{ ms}$ | Execute configured fail-closed or fail-open policy; abort inline inspection |

### 4.2 Telemetry Ingestion & Throughput (Layers 2–4)
* **Ingestion Throughput:** $\ge 1{,}000\text{ events/second}$ per Node.js worker instance under sustained load.
* **Peak Burst Capacity:** $\ge 3{,}000\text{ events/second}$ for 60 seconds with queue buffering.
* **Background Queue Latency:** $p95 < 5\text{ seconds}$ from webhook ingestion to minimised persistence in `aig_events`.
* **Idempotency Check Overhead:** $< 2\text{ ms}$ via in-memory Redis/LRU cache.

### 4.3 Memory & Resource Consumption Budgets
* **Classifier Engine Memory Footprint:** $< 256\text{ MB}$ RSS per tenant worker (including all active RegEx engines and dictionary Bloom filters).
* **Regex Execution Budget:** Strict 15 ms timeout per regex pattern to prevent ReDoS.
* **Event Payload Size Limit:** Hard cap of $256\text{ KB}$ per ingestion request; oversized payloads rejected with `422 UNPROCESSABLE_ENTITY`.

---

## 5. CI/CD Automated Verification Harness

The evaluation harness runs on every pull request and build pipeline:

```bash
# Automated evaluation run command
npm run test:ai-guardian:accuracy -- --min-recall=0.98 --min-precision=0.95
npm run test:ai-guardian:perf -- --max-p95=100
```

### Gate Failure Policy
* Any regression in Critical Secrets recall below $99.5\%$ **immediately breaks the build**.
* Any ReDoS pattern or execution timeout breach **immediately blocks deployment**.
* Performance results are recorded as canonical evidence in `docs/ai-guardian/benchmarks/`.
