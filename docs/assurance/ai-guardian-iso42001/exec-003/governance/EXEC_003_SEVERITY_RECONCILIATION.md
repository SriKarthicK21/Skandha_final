# SKANDA-AI-GUARDIAN-EXEC-003 — Severity Reconciliation (Workstream A)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-SEV-RECON` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §4) |
| **Timestamp (IST)** | `2026-12-02T20:00:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `DEFECT_AND_RISK_REGISTER.csv`, `DEFECT_AND_RISK_REGISTER.md`, `AIG_P0_MAPPING.md`, `EXEC_003_FINDING_REVALIDATION_REGISTER.csv` & `.md`, `closure/evidence/csv_md_diff.json` (`bd60aac9c8d6356b81f84e50ce3ef6d778f4063f3f9bea7169af11a6e9526f06`) |
| **Status** | `COMPLETE_PENDING_CISO_CONFIRMATION` |
| **Limitations** | Read-only artefact audit; historical `AIG_FINDINGS_REGISTER.xlsx` binary is unchanged (`sha256` preserved in `prior_programmes_sha256.json`) |
| **Pending Decisions** | Human CISO acknowledgement confirming `16 P0 / 14 P1 / 8 P2` effective baseline (`AIG-FND-009` = `P0 Critical`) |

---

## 1. Register Internal Consistency & Reconciliation Finding (`15` vs `16` P0)

### VERIFIED FACTS
- **Source Historical CSV (`docs/assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv`):** `38` rows total -> **`16` `P0 Critical` / `14` `P1 High` / `8` `P2 Medium`** (`AIG-FND-001`..`024` = `10` P0, `9` P1, `5` P2; `AIA-FND-001`..`014` = `6` P0, `5` P1, `3` P2). Internally consistent (`sum = 38`).
- **Source Historical Markdown (`docs/assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.md`):**
  - **§1 Unified Summary Table (`L17–21`):** Reports `15 P0 / 15 P1 / 8 P2` (counting carried `AIG-FND` as `9` P0 / `10` P1 / `5` P2).
  - **§2 Critical P0 Findings Ledger (`L27–46`) & Note (`L23`):** Explicitly lists **`16` P0 rows** (`10` `AIG-FND` including `AIG-FND-009` + `6` `AIA-FND`), directly contradicting its own §1 summary count (`15`). Thus `DEFECT_AND_RISK_REGISTER.md` is **internally inconsistent** between §1 and §2.
- **`EXEC-002` P0 Mapping (`docs/ai-guardian/remediation/exec-002/AIG_P0_MAPPING.md:35`):** Carries `AIG-FND-009` inside `P0-04` (`ESC-P0-04`, citing `EXEC-001` `ESC-P0-04`).
- **`EXEC-003` Registers (`EXEC_003_FINDING_REVALIDATION_REGISTER.csv` & `.md`):** Both contain all **`38` exact IDs** with **`16 P0 / 14 P1 / 8 P2`** (`0` missing, `0` duplicate, `0` split/merged, `0` row-level severity diffs vs `DEFECT_AND_RISK_REGISTER.csv`, verified in `csv_md_diff.json`).
- **Root Determination:** The `15 -> 16` variance is a **counting error in `DEFECT_AND_RISK_REGISTER.md` §1** (`9` written instead of `10` for `AIG-FND` P0s), **not** a row-level severity change introduced by `EXEC-003`.

### Blocking Rule Assessment (§4)
- Missing or duplicate IDs: **`0`** -> Pass.
- Unapproved downgrades of P0/P1: **`0`** -> Pass.
- **`BLOCKED_BY_SEVERITY_RECONCILIATION` Status:** **NOT TRIGGERED** (`PASS`). Because comparing the historical §1 summary claim (`15 P0 / 15 P1`) against the row-level register shows `AIG-FND-009` carried at `P0 Critical` rather than `P1 High`, planning conservatively retains `P0 Critical` as effective (`PENDING_HUMAN_SEVERITY_APPROVAL` for CISO formal sign-off).

---

## 2. Full `38`-Finding Severity Reconciliation Table

All `37` findings other than `AIG-FND-009` show zero discrepancy even against `DEFECT_AND_RISK_REGISTER.md` §1 summary counts (`SAME` / `CONSISTENT`). Both historical `.md` §1 summary (`P1 High` implied by `9/10` count vs `CSV` `P0 Critical`) and `EXEC-003` values are permanently preserved below.

| Finding ID | Historical Row / CSV | Historical `.md` §1 Summary (Implied) | `EXEC-003` CSV & MD | Direction | Effective (Planning) | Change Reason | Evidence (Level) | Changed By / When | Approver Role | Approval Status |
|---|---|---|---|---|---|---|---|---|---|---|
| `AIG-FND-001` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `baseline_capture.json` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-002` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-003` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `KeyProvider.ts:216` (`E0`/`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-004` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `tokenService.ts:32-64` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-005` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-006` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-007` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-008` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `deviceRoutes.ts:95-370` (`E0`) | N/A | CISO | Baseline Preserved |
| **`AIG-FND-009`** | **`P0 Critical`** | **`P1 High` *(implied by §1 `9/10/5` vs `10` rows in §2)*** | **`P0 Critical`** | **Counting correction (`Summary -> P0`; CSV `Unchanged`)** | **`P0 Critical`** | Historical `.md` §1 summary undercounted `10` AIG P0s as `9` despite `L23,L38` & CSV marking `P0` | `rbac_test.log` (`E2`: `46/47` fail at `src/utils/rbacFrontend.ts:426`) | Historical `.md` typo (`2026-12-02T17:20`); reconciled Phase 0 (`2026-12-02T18:55`) | **CISO** | **`PENDING_HUMAN_SEVERITY_APPROVAL`** |
| `AIG-FND-010` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `background.ts:164` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-011` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `EXEC_003_DLP_EVALUATION_PLAN.md` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-012` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `ai_egress_lines.json` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-013` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `background.ts:130-199` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-014` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `EXEC_003_DLP_EVALUATION_PLAN.md` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-015` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `DEFECT_AND_RISK_REGISTER.csv` (`E0`) | N/A | N/A | Baseline Preserved |
| `AIG-FND-016` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `telemetryRoutes.ts` (`E0`/`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-017` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `policyRoutes.ts:1-125` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-018` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `DEFECT_AND_RISK_REGISTER.csv` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-019` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `revalidation_results.json` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-020` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `vitest-results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIG-FND-021` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `chatgpt.ts:60-64` (`E0`) | N/A | N/A | Baseline Preserved |
| `AIG-FND-022` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `EXEC_003_PROGRAMME_CROSSWALK.md` (`E0`) | N/A | N/A | Baseline Preserved |
| `AIG-FND-023` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `revalidation_results.json` (`E0`) | N/A | N/A | Baseline Preserved |
| `AIG-FND-024` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `EXEC_003_PROGRAMME_CROSSWALK.md` (`E0`) | N/A | N/A | Baseline Preserved |
| `AIA-FND-001` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-002` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-003` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-004` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim *(status note `CLS-05`)* | `chatgpt.ts:60-64` (`E0`; `E5` needed) | N/A | CISO | Baseline Preserved |
| `AIA-FND-005` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `revalidation_results.json` (`E1`) | N/A | N/A | Baseline Preserved |
| `AIA-FND-006` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `revalidation_results.json` (`E1`) | N/A | N/A | Baseline Preserved |
| `AIA-FND-007` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-008` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-009` | `P0 Critical` | `P0 Critical` | `P0 Critical` | Unchanged | **`P0 Critical`** | Preserved verbatim | `ai_egress_lines.json` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-010` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `revalidation_results.json` (`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-011` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `revalidation_results.json` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-012` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `baseline_capture.json` (`E0`/`E2`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-013` | `P1 High` | `P1 High` | `P1 High` | Unchanged | **`P1 High`** | Preserved verbatim | `DEFECT_AND_RISK_REGISTER.csv` (`E0`) | N/A | CISO | Baseline Preserved |
| `AIA-FND-014` | `P2 Medium` | `P2 Medium` | `P2 Medium` | Unchanged | **`P2 Medium`** | Preserved verbatim | `DEFECT_AND_RISK_REGISTER.csv` (`E0`) | N/A | N/A | Baseline Preserved |
