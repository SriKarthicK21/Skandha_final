# Checkpoint `CHK-P1` — Phase 1 AI Guardian Functional, DLP & Extension Closure

| Control Field | Value |
|---|---|
| **Document ID** | `CHK-P1` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T16:45:00+05:30` |
| **Assessment Snapshot ID** | `SNAP-S2-20261202-1629` |
| **Phase Status** | **`COMPLETE — PROCEED TO PHASE 2`** |
| **Evidence References** | `AI_GUARDIAN_FUNCTIONAL_TEST_REPORT.md`, `AI_GUARDIAN_DLP_ACCURACY_REPORT.md`, `AI_GUARDIAN_BROWSER_EXTENSION_ASSESSMENT.md`, `runs/p1-functional/p1_functional_results.json` |

> **Label Legend:** **`[FACT]`** Executed test / static code verification | **`[RECOMMENDATION]`** Proposed fix.

---

## Phase 1 Summary (`[FACT]`)

1. **Mock AI Platform Suite (`test-cases/mock-ai-pages/`):** `5/5` baseline + `1/1` optional URLs identified locally; `5/5` selector health checks passed, **`2/6` full writeBack/extract passed** (`chatgpt`/`claude`/`gemini` rich-editor `writeBackText` threw on missing global `InputEvent` and returned `false`; `deepseek` adapter absent -> `AIA-FND-004`, `AIA-FND-005`). `6/6` out-of-browser vectors confirmed bypassed (`LIMITATION_CONFIRMED`).
2. **Synthetic Held-Out DLP Corpus (`N = 35`, `v1.0`):** Precision **`80.00%`**, Recall **`59.26%`**, FPR **`50.00%`** (`4/4` benign numeric decoys false-flagged as Aadhaar), FNR **`40.74%`**, Classification Accuracy **`55.56%`** (DB URI misclassified as `email` score `8`), Redaction Accuracy **`51.85%`**, latency `p50 = 11 µs`, `p95 = 1,156 µs`. Acceptance thresholds remain `PENDING` (`PRQ-06`).
3. **Enforcement Lifecycle, Policy Engine & Incidents:** Extension egress disabled (`AIG-FND-010`), `content.ts` ignores signed JWS policy store (`AIG-FND-010`), `PolicyService` unit lifecycle & SoD pass in `:memory:` SQLite but lack admin HTTP routes (`AIG-FND-017`) and crash on missing `.name` (`AIA-FND-006`); zero `CapaLifecycleEngine` linkage (`AIG-FND-018`).
4. **EXEC-001 Reconciliation:** `AIG-FND-010`..`014`, `017`, `018`, `021` confirmed `STILL_OPEN`; **`AIG-FND-015`** improved in WT (`FEATGenAIRiskSentinel.tsx` gated behind `isDemoModeEnabled()`, `CLAIMED_FIXED_UNVERIFIED` pending full UI matrix verification in Phase 7).

*Next Phase:* **Phase 2 — AI Guardian Security Testing** (API-level Role × Endpoint auth matrix, DPoP `ath` & fail-open DB bypass verification, multi-tenant cross-isolation tests, webhook HMAC/replay checks, and Skanda AI prompt-injection/gateway tests).
