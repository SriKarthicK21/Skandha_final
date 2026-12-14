# PHASE 0.3 — NODE.JS RUNTIME & CI READINESS ASSURANCE (§5)

- **Declared Repo Engine Range (`package.json:7`):** `>=22 <24` *(preserved untouched)*
- **Lockfile (`package-lock.json`):** `9FE68B5DC4651247987344EC356CD0AD984D8B3F540759F4A4D1A49E6CFC764C` (`npm ls --depth=0` exits `0` with zero missing/invalid dependency warnings)
- **ESLint:** Not installed or configured in repository (`hasEslint: false`)

---

## 1. Exact Runtime Matrix Verified Outside Repo

| Runtime Component | Observed Binary / State | Compatibility | Failure / Evidence Separation |
|---|---|---|---|
| Default `PATH` Node.js | `node v26.13.0` (`npm 12.2.2`) | **UNSUPPORTED** (`>=22 <24`) | **Native Module Failure:** `better_sqlite3.node` (`ABI 127`) fails `ERR_DLOPEN_FAILED` (`ABI 147`) on `6/21` committed `HEAD` suites (`governance-foundation`, `platform-audit-ledger`, `ztna-*`). |
| Pre-Existing Supported Binary | `C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe` (`v22.23.5`, `npm 10.9.9`) | **SUPPORTED** (`>=22 <24`, `ABI 127`) | Passes **`22/22`** committed `HEAD` + Phase 0.2 suites cleanly without modifying `package.json`, `engines`, or rebuilding `node_modules`. |
| Vitest (`vitest.config.ts`) | `vitest@3.2.7` (`tests/ui/**/*.test.{ts,tsx}`, `tests/unit/**/*.test.ts`) | **SANDBOX BLOCKED** | **Sandbox Permission Failure:** Direct Node `fs.realpathSync(...)` succeeds (`OK`), while Vite's spawned child pool workers fail identically on both Node 22 & Node 26 across `--pool=forks` and `--no-file-parallelism` with Windows sandbox `EPERM: realpath .../vitest/dist/spy.js`. |

---

## 2. Reproducible Test Execution Configuration (No Engine/Code Edits)

To execute server and compliance suites deterministically under the supported runtime without mutating `package.json`:
```powershell
$env:SQLITE_DB_PATH = "$env:TEMP\skanda_disposable_verify.sqlite"
$env:JWT_SECRET = "ephemeral-synthetic-verification-secret-32chars"
& "C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe" ./node_modules/tsx/dist/cli.mjs scratch/cf-phase-0-2-integration/tests/compliance-frameworks/phase-0-2-foundation.test.ts
```
- **CI Readiness Gap:** CI runners and developer shells must pin Node.js `22.x` LTS (`>=22 <24`) on `PATH` and run outside restricted Windows `realpath` sandboxes for Vitest UI suites.
