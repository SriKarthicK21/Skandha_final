# SKANDA ENTERPRISE AI GUARDIAN – DETECTION ACCURACY REPORT
## Synthetic Corpora Specifications, Precision-Recall Framework, Confusion Matrices, and Accuracy Limits

- **Directive Reference:** `SKANDA-AIG-EXT-INC4-001` (Sections 1, WS-11, 3)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 4 – Advanced Data Loss Prevention & Attachment Security
- **Document Version:** `1.0.0-MODE-D`
- **Execution Mode:** `MODE D (Design Only)`
- **Content Authority Notice:** All detectors carry status `UNREVIEWED`. Reported accuracy targets describe synthetic test corpora and do NOT represent production accuracy claims on real customer data.

---

## 1. Synthetic Corpus Construction Framework

In strict compliance with Directive Section 1.10 (Test Data), all evaluation datasets are **100% synthetic**:
- **Synthetic Positives:** Generated using authoritative algorithmic specifications (e.g., standard Luhn test sequences with valid credit card BINs, valid IBAN modulus-97 strings, specimen Aadhaar numbers via the Verhoeff algorithm, synthetic AWS AKIA token templates).
- **Near-Miss Negatives:** Number sequences matching format lengths but intentionally failing check-digit verification (e.g., 16-digit sequences failing Luhn check, invalid IBAN country lengths, Aadhaar numbers with mismatched check digits).
- **Hard Negatives:** Realistic corporate text streams that frequently trigger false alarms in simplistic regex tools:
  - Application server logs with Unix timestamps, IP addresses, and HTTP status codes.
  - Minified JavaScript and CSS files with hexadecimal color codes and variable names.
  - Git commit hashes, UUIDs, and base64 constants.
  - Database schema definitions with integer primary keys and foreign key constraints.

---

## 2. Evaluation Metrics & Confusion Matrix Taxonomy

For each detector module $D_i$, performance is measured against the synthetic corpus using standard binary classification metrics:

$$\text{Precision} = \frac{TP}{TP + FP}, \qquad \text{Recall} = \frac{TP}{TP + FN}, \qquad \text{False Positive Rate (FPR)} = \frac{FP}{FP + TN}$$

```
+----------------------------------------------------------------------------------------------------+
|                                    SYNTHETIC CONFUSION MATRIX                                      |
+------------------------------------+---------------------------------------------------------------+
|                                    | Ground Truth: POSITIVE         | Ground Truth: NEGATIVE       |
+------------------------------------+--------------------------------+------------------------------+
| Predicted: DETECTED (Positive)     | True Positive ($TP$)           | False Positive ($FP$)        |
|                                    | (Correct detection)            | (False alarm on harmless txt)|
+------------------------------------+--------------------------------+------------------------------+
| Predicted: CLEAN (Negative)        | False Negative ($FN$)          | True Negative ($TN$)         |
|                                    | (Missed sensitive entity)      | (Correctly ignored harmless) |
+------------------------------------+--------------------------------+------------------------------+
```

---

## 3. Synthetic Benchmark Targets by Detector Category

The table below specifies the authoritative design targets for the synthetic test suites:

| Detector ID | Detector Name | Checksum Type | Target Synthetic Precision | Target Synthetic Recall | Target Synthetic FPR | Primary Mitigation Against False Positives |
|:---|:---|:---|:---|:---|:---|:---|
| `fin_payment_card` | Payment Cards | Luhn (Mod 10) | **100.0%** | **100.0%** | **0.0%** | Luhn check eliminates arbitrary 16-digit numbers |
| `fin_iban` | International Bank Account | ISO 7064 Mod-97 | **100.0%** | **100.0%** | **0.0%** | Mod-97-10 check + Country length tables |
| `cred_private_key` | Private Keys | PEM Boundary | **100.0%** | **99.5%** | **0.0%** | Exact PEM header & footer string matching |
| `cred_cloud_token` | Cloud / API Tokens | Entropy + Prefix | **99.0%** | **98.0%** | **< 0.1%** | Fixed prefix matching (`AKIA`, `ghp_`, `sk-`) |
| `in_aadhaar` | India Aadhaar | Verhoeff ($D_5$) | **100.0%** | **100.0%** | **0.0%** | Verhoeff check eliminates invalid 12-digit runs |
| `sg_nric_fin` | Singapore NRIC/FIN | Modulo 11 | **100.0%** | **100.0%** | **0.0%** | Modulo 11 weighted checksum verification |
| `us_ssn` | US Social Security Number | Structural Rules | **95.0%** | **98.0%** | **< 0.5%** | SSA Area/Group bounds + Positive context terms |
| `de_steuer_id` | German Tax ID (IdNr) | ISO 7064 Mod-11 | **100.0%** | **100.0%** | **0.0%** | Modulo 11,10 checksum validation |
| `pii_email` | Email Address | RFC 5322 | **98.5%** | **99.0%** | **< 0.2%** | TLD structure check + Negative domain list |
| `pii_name` | Personal Names | Contextual Only | **85.0%** | **70.0%** | **< 2.0%** | **Contextual cues only; bare name matching disabled** |

---

## 4. Known Architectural Limitations & Boundaries

1. **Context-Dependent Detectors:** Identifiers lacking public mathematical checksums (such as US SSNs, UK NINOs, and arbitrary bank account numbers) inherently exhibit higher false-positive potential when stripped of context. Under Skanda policy, these rules require proximity context and cannot exceed confidence $C=75$.
2. **Synthetic Corpus vs Live Reality:** Precision and recall figures are valid **only for the synthetic corpora**. Real-world text exhibits arbitrary human misspellings, colloquial slang, and unpredictable formatting that may alter empirical accuracy.
3. **Zero ML Disclaimer:** The DLP engine does not employ machine learning, natural language processing models, or generative AI. It is an algorithmic, rule-based classifier.
