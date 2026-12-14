# SKANDA ENTERPRISE PRODUCT ASSURANCE — Test Coverage Matrix & Verified Denominators (Phase 10)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P10-COV` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §15) |
| **Execution Artifacts** | [p10_coverage_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p10-coverage/p10_coverage_results.json) · [p0_baseline_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p0-baseline/p0_baseline_results.json) |
| **Date (IST)** | `2026-12-02T17:17:00+05:30` |

> **Rule Compliance (`§15`):** All percentages use strictly verified denominators. Line/branch statement coverage (`--coverage`) was not executed in sandbox (`0` synthetic/extrapolated percentages reported). CI/CD pipeline execution status is **`NOT_VERIFIABLE`** (`PRQ-10`: `.github/` directory absent).

---

## 1. Coverage Matrix Across Modules & Assessment Phases (`[FACT]`)

| Coverage Dimension | Verified Denominator | Exercised / Verified Numerator | Coverage / Pass Status | Evidence Reference |
|---|---|---|---|---|
| **P0 Repository Baseline Commands & Suites** | `42` executed checks | `32` `PASS` (`76.19%`), `7` `FAIL` (`16.67%`), `3` `BLOCKED_BY_ENVIRONMENT` (`7.14%`) | `vitest` (`14` suites / `29/29`), `tsc-root` (`0` err), `tsc-ext` (`0` err), `vite-alt-build` (`0` err), `ext` (`9/9`); `rbac-authorization` failed `46/47` | `p0_baseline_results.json`, `vitest-results.json` |
| **AI Guardian HTTP API Endpoints** | **`16`** endpoints (`11` device + `4` policy + `1` telemetry) | **`16 / 16` (`100%`)** exercised via Express dispatcher | **`0 / 16` (`0%`) working over HTTP** (`11` return `423` string-scope bug; `5` hang `599` on uninvoked `authenticateDevice`) | `p2_security_results.json` |
| **AI Guardian `7 × 16` RBAC Matrix** | **`112`** `(role, endpoint)` cells | **`112 / 112` (`100%`)** executed | **`0 / 112` (`0%`) passed** (`77` `423` + `35` `599` hang) | `p2_security_results.json` |
| **AI Guardian Held-Out Synthetic DLP Corpus** | **`35`** synthetic samples (`27` pos, `8` neg) | **`35 / 35` (`100%`)** scanned | **`59.26%` Recall**, `80.00%` Precision, `50.00%` FPR, `51.85%` Redaction Accuracy | `p1_functional_results.json` |
| **AI Guardian Browser Adapter DOM Harness** | **`6`** mock platform pages (`5` core + `DeepSeek`) | **`6 / 6` (`100%`)** executed | **`2 / 6` (`33.33%`) full extract+writeBack pass** (`ChatGPT`, `Claude`, `Gemini` failed `InputEvent`; `DeepSeek` absent) | `p1_functional_results.json` |
| **ISO/IEC 42001 HTTP API Endpoints** | **`17`** endpoints (`15` `iso42001Router` + `2` `iso42001AiRouter`) | **`17 / 17` (`100%`)** exercised with signed JWTs | **`17 / 17` (`100%`) respond with RBAC enforced**; `0%` backed by durable SQL tables (`7` RAM `Map`s) | `p3_iso42001_results.json` |
| **ISO/IEC 42001 `7 × 17` RBAC Matrix** | **`119`** `(role, endpoint)` cells | **`119 / 119` (`100%`)** executed | **`100%` authz gate consistency** (`8/8` mutations `403` for read-only roles) | `p3_iso42001_results.json` |
| **ISO/IEC 42001 Provisional RTM (`PRQ-04`)** | **`68`** mapped items (`27` Clauses + `38` Annex A + `3` Annex B pack) | **`68 / 68` (`100%`)** traced & audited | **`0 / 68` backed by persistent PostgreSQL tables** | `ISO42001_REQUIREMENTS_TRACEABILITY_MATRIX.csv` |
| **Phase 4 Cross-Module Integration Flows** | **`5`** core flows (`INT-01`..`INT-05`) | **`5 / 5` (`100%`)** analysed (`3` automated, `2` unimplemented) | **`0 / 5` (`0%`) end-to-end functional** | `p4_integration_results.json` |
| **AI UI React Modules** | **`9`** components | `9` static audited; `2` SSR rendered (`FEATGenAIRiskSentinel`, `ISO42001EnterpriseHub`) | **`0 / 9` (`0%`) wired to live backend APIs**; Playwright multi-viewport **NOT_TESTED** | `p7_ui_results.json` |
| **Database Schema Rehearsal** | `17` official + `4` proposed SQL files | **`21 / 21` (`100%`)** executed in isolated `:memory:` rehearsal | `17/17` official PG-only; `4/4` proposed SQLite-clean (`15` app tables) with `0` executable RLS & `018` collision; live PG **BLOCKED_BY_ENVIRONMENT (`PRQ-01`)** | `p5_database_results.json` |
| **CI/CD Automation & Branch Gates (`PRQ-10`)** | Repository root | Inspected `.github/` | **`NOT_VERIFIABLE`** (no `.github/workflows/` in workspace) | Baseline P0 |
