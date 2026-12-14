# Checkpoint C — Domain Assessments D1–D12 & Synthetic DLP Evaluation (`CHK-C`)

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-CHK-C` |
| Stage | Stage C — Domain Assessments 1–12 (§7) |
| Timestamp | 2026-12-02T13:08:00+05:30 |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## 1. Completed in Stage C
- Authored all 11 Markdown Domain Assessment Deliverables (`#5`–`#15`: Domains `D1` through `D11`) adhering strictly to Directive §7 structure, exact `HEAD` vs `WT_ONLY` distinction, and shared IDs from `tools/canonical_model.mjs`.
- Built synthetic safe corpus (`evidence/dlp-corpus/corpus.json`, 26 labelled items with `SKANDA-TEST-` fake tokens, PCI Luhn test cards, reserved non-UIDAI `0000`/`1000` Verhoeff Aadhaar values, RFC 2606 `example.com` emails, and synthetic multi-language/code/SSN/PHI cases) and executed T2 accuracy evaluation (`tools/run_dlp_corpus_eval.mjs`, `EVD-012`), measuring:
  - **Extension (`extension/lib/detectors.ts`):** `TP=12, FP=2, TN=5, FN=7` (`Precision 85.71%, Recall 63.16%, FPR 28.57%, FNR 36.84%`).
  - **Server (`OutboundDataProtection.ts`):** `TP=10, FP=0, TN=7, FN=9` (`Precision 100.00%, Recall 52.63%, FPR 0.00%, FNR 47.37%`).
- Populated canonical **D12 Testing & Assurance**, **Product Claims (`CLM-01`–`06`)**, **Gap Register (`AIG-GAP-001`–`024`)**, and **Findings Register (`AIG-FND-001`–`024`)** datasets ready for Stage D OOXML workbook generation (`#3`, `#4`, `#16`, `#21`) and synthesis.

## 2. Escalations Status (`00-governance/ESCALATIONS.md`)
- Total Active P0 Escalations: **`5`** (`ESC-P0-01` through `ESC-P0-05`, covering **`11`** verified P0 findings `AIG-FND-001`–`011`).
- No new unexpected P0 patterns discovered beyond those 5 root-cause clusters during `D7`–`D11` authoring.
- Per `PAUSE_ON_P0 = report-and-continue`, continuing straight to Stage D Synthesis & OOXML Workbook Generation.

## 3. Write-Scope Verification (`§2.3`)
- All files created reside strictly inside `docs/ai-guardian/production-readiness/**`. Zero modifications to `src/`, `server/`, `extension/`, `docs/ssdf/`, or pre-existing `docs/ai-guardian/` documents.
