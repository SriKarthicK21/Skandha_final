# SKANDA-AIG-PROD-001 — Programme Ledger

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-AIG-PROD-001` — Unified Mandate (`directive v2.0`, Section 6.5) |
| **Supersedes** | `EXEC-003` assessment & governance series (`0` → `0.6`; historical files under `docs/assurance/**` untouched) |
| **Authorisation Status** | **`NOT_AUTHORISED` (`BLK-01`)** — Section 0 Authorisation Record incomplete/unsigned; **agent operating strictly `READ_ONLY`** |
| **Current Programme Status** | **`BLOCKED`** (`BLK-01` critical authorisation blocker; `BLK-02`..`BLK-05` recorded) |
| **Verified Repository Baseline** | Branch `ai-guardian/gate-3b` · `HEAD` `eaa2b34d3d93b146103a89ae620033d7f239e9f8` · `.git/index` `8b10e0c5...1608` |
| **Last Updated (IST)** | `2026-12-07T10:19:00+05:30` |

---

## 1. Gate Progress Overview

| Gate | Scope | Status | Summary & Evidence |
|---|---|---|---|
| **Section 0** | Authorisation Record | **`INCOMPLETE / BLOCKED` (`BLK-01`)** | All signers (`AUTHORISED BY`, `SECURITY CO-APPROVER`), `AUTHORISATION ID`, `DATE/TIME`, `EXPIRY`, `ISOLATED WORKSPACE`, and permission toggles (`SOURCE CHANGES`, `TEST EXECUTION`, `EPHEMERAL INFRASTRUCTURE`, `DEPENDENCY INSTALLS`, `BUILDS`, `GIT COMMIT/PUSH`, `NON-PROD AZURE`) are empty or unselected placeholders. |
| **Gate 0** | Escalation Triage (`ESC-06-01`, `ESC-06-02`) | **`TRIAGE_COMPLETE` (Awaiting Human Containment)** | [`ESCALATION_TRIAGE.md`](./ESCALATION_TRIAGE.md) written with exact code/config exposure verification (`E0`), WAF/env containment recommendations, and Gate 2 mapping. |
| **Gate 1 (§5.1)** | Baseline, Ownership & Severity Verification | **`VERIFIED_READ_ONLY`** | Verified `HEAD`, `442` status v2 entries, `4` worktrees, Phase 0 closure canonical hash (`b68b67e4...31ad0`), Phase 0.6 manifest (`24/24` files matched `c05669bb...e403`), `29` vs `22 WT_ONLY` count reconciliation, `16 P0 / 14 P1 / 8 P2` (`38` findings), and [`RECONCILIATION_REGISTER.md`](./RECONCILIATION_REGISTER.md). |
| **Gate 1 (§5.2)** | Isolated Worktree, Base `npm ci`, Build & Baseline Tests | **`BLOCKED` (`BLK-01`)** | Blocked because `ISOLATED WORKSPACE`, `DEPENDENCY INSTALLS`, `BUILDS`, `TEST EXECUTION`, and git mutations are not authorised. |
| **Gates 2–7** | Remediation, Persistence/RLS, Privacy, DLP/Extension, Control Plane, Azure/CI, Acceptance | **`NOT_STARTED` (`BLK-01`)** | Read-only preparatory static AI egress inventory created in [`evidence/AI_EGRESS_INVENTORY.md`](./evidence/AI_EGRESS_INVENTORY.md) (`6` bypass files + `3` gateway files). All `38` findings remain at authoritative baseline status (`16 P0 / 14 P1 / 8 P2`). |

---

## 2. Work Package Ledger

### `WP-00` — Authorisation Verification, Gate 0 Escalation Triage & Gate 1 Read-Only Baseline (`2026-12-07`)
- **Commits:** None (read-only mode; zero Git writes).
- **Files Created (`docs/ai-guardian/production/**` only):**
  - [`PROGRAMME_LEDGER.md`](./PROGRAMME_LEDGER.md)
  - [`ESCALATION_TRIAGE.md`](./ESCALATION_TRIAGE.md)
  - [`BLOCKERS.md`](./BLOCKERS.md)
  - [`RECONCILIATION_REGISTER.md`](./RECONCILIATION_REGISTER.md)
  - [`DEPENDENCY_DECISIONS.md`](./DEPENDENCY_DECISIONS.md)
  - [`evidence/git_status_porcelain_v2.txt`](./evidence/git_status_porcelain_v2.txt) (`442` lines; `sha256: 3b74e236b33059b537f5946be05f62b4e75f1bf588aa03130db01c00e6d4855d`)
  - [`evidence/AI_EGRESS_INVENTORY.md`](./evidence/AI_EGRESS_INVENTORY.md)
- **Findings Moved:** None (`0` source changes permitted; all `38` findings in [`DEFECT_AND_RISK_REGISTER.csv`](../../assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv) remain unchanged).
- **Active Blockers:** `BLK-01` (Critical — Authorisation), `BLK-02` (PostgreSQL/Docker missing locally), `BLK-03` (Azure tooling/non-prod auth missing), `BLK-04` (Playwright CLI missing / DPO DLP corpus sign-off), `BLK-05` (`29/29` Phase 0.6 ownership attestations pending — merge-gating only).

---

## 3. Exact Fields Required in Section 0 Before Implementation Resumes

A named CTO / Engineering Lead and Security Co-Approver (CISO / Information Security Head) must supply a completed Section 0 block specifying:
1. `AUTHORISATION ID`, `AUTHORISED BY`, `SECURITY CO-APPROVER`, `DATE / TIME (IST)`, and `EXPIRY`.
2. `REPOSITORY / BASE COMMIT`: `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`).
3. `ISOLATED WORKSPACE`: concrete worktree path (outside existing worktrees, e.g. `../skanda-aig-prod-001` or `scratch/aig-prod-001`) and branch name (e.g. `aig/prod-001`).
4. Explicit `YES`/`NO` decisions for `SOURCE CHANGES IN ISOLATED WORKSPACE`, `TEST EXECUTION`, `EPHEMERAL INFRASTRUCTURE`, `DEPENDENCY INSTALLS` (`NONE` / `PRE-APPROVED LIST` / `PER ADMISSION POLICY`), `BUILDS`, `GIT — COMMIT TO ISOLATED BRANCH`, `GIT — PUSH ISOLATED BRANCH / OPEN PR`, and `NON-PRODUCTION AZURE DEPLOYMENT`.

---

## 4. Next Step Upon Resumption

1. Verify signed Section 0 Authorisation Record (confirm valid `EXPIRY` and matching `HEAD` `eaa2b34d3d93b146103a89ae620033d7f239e9f8`).
2. Execute **Gate 1 §5.2**: create the authorised isolated worktree + branch from `HEAD`, install dependencies from the `HEAD` lockfile (omitting WT `"22": "^0.0.0"`), run baseline build & test suites in the isolated worktree, and record raw results.
3. Execute **Gate 2 §7.1** (`ESC-06-01` first work package): write failing `E3` production-mode tests for `/dev-unlock`, `/security-config`, `PUBLIC_API_PATHS`, login PII logging, and `seedCanonicalUsers()` hardcoded passwords → apply minimal fix → verify `E3` green → commit & update `PROGRAMME_LEDGER.md`.
4. Continue sequentially and vertically through Gates 2–7, keeping `BLK-02`/`BLK-03`/`BLK-04` explicitly tracked where environment prerequisites are absent.
