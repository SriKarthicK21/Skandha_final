# SKANDA-AIG-PROD-001 — Dependency Decisions & Admission Register

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-AIG-PROD-001` — Unified Mandate (`directive v2.0`, Section 6.3) |
| **Last Updated (IST)** | `2026-12-07T10:18:00+05:30` |
| **Authorised Dependency Installs** | **NOT AUTHORISED** (`DEPENDENCY INSTALLS` unselected in Section 0 — `BLK-01`) |

---

## 1. Baseline Dependency Findings (Read-Only)

| Target | SHA-256 (Working Tree) | Observation | Action Required |
|---|---|---|---|
| `package.json` | `ad0b59860054622413b56ea773673bfccc0b5c170d00d7e29ee77b3525b43171` | Contains unintended dependency **`"22": "^0.0.0"`** (`line 35`, introduced in uncommitted WT diff vs `HEAD` `fe34250`). Also adds `better-sqlite3` (`^11.10.0` in `optionalDependencies`), `@resvg/resvg-js`, `tsx`, `vitest`, `pg` (`^8.23.0`), `@google/genai` (`^2.4.0`), `express`, `docx`. | Isolated workspace (`§5.2`) MUST install strictly from verified base `HEAD` (`eaa2b34d`) lockfile (`package-lock.json` at `HEAD`), **excluding `"22": "^0.0.0"`**. Remove `"22"` from shared WT during Gate 1/merge reconciliation (`RECONCILIATION_REGISTER.md`). |
| `package-lock.json` | `9fe68b5dc4651247987344ec356cd0ad984d8b3f540759f4a4d1a49e6cfc764c` | Uncommitted WT changes present relative to `HEAD`. | Compare `HEAD` vs WT lockfile upon Gate 1 worktree creation; never carry unintended packages. |
| `extension/package.json` & `extension/package-lock.json` | `b8d640dd...14d2` / `76e9641b...afa7` | Present only in WT (`OWN-WT-02`); defines WXT/MV3 build and test dependencies. | Cannot be installed or built until Section 0 authorises `ISOLATED WORKSPACE` and `DEPENDENCY INSTALLS` (`BLK-01`). |

---

## 2. Candidate Future Dependencies Requiring Section 6.3 Admission (Not Yet Admitted)

No dependencies have been installed or admitted. Once Section 0 authorises dependency admission, every new package must satisfy all Section 6.3 criteria (need verified against existing deps, SaaS-compatible licence, active maintenance, zero Critical/High `npm audit` findings, lockfile pin, SBOM entry, and **Security Co-Approver sign-off** for crypto/auth/native packages):

| Gate / Scope | Candidate Need | Security Co-Approver Required? | Status |
|---|---|---|---|
| **Gate 2 (§7.8)** | `@azure/identity` & `@azure/keyvault-keys` (official Azure Key Vault SDK for managed identity remote signing & envelope key wrapping) | **Yes (Crypto / Auth)** | `PENDING_AUTHORISATION` |
| **Gate 4 (§10.5)** | `playwright` / Chromium browser harness for real-browser MV3 extension `E5` tests (if not already satisfied by approved host installation) | No (QA/Test) | `PENDING_AUTHORISATION` |
| **Gate 6 (Observability / CI)** | OpenTelemetry / Azure Monitor exporter packages (only if existing HTTP/metrics primitives are insufficient) | Conditional (if auth/native) | `PENDING_AUTHORISATION` |
