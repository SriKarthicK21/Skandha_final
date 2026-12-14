# SKANDA ENTERPRISE GRC — NODE RUNTIME & CI/CD READINESS REPORT

**Document ID:** `SKD-CF-P04-011`  
**CI/CD Status:** **`PROPOSED`** (`proposals/proposed-ci-workflow.yml` & `proposals/proposed.nvmrc`)  
**Runtime Pin Decision (`CF-DEC-11`):** `PENDING_HUMAN_DECISION`

---

## 1. Empirical Runtime & Native ABI Proof (`validateRuntimeEnv.cjs`)

Phase 0.4 authored `scratch/cf-phase-0-2-integration/scripts/validateRuntimeEnv.cjs` (verifying Node `>=22 <24`, `npm`, `package-lock.json` integrity, and `better-sqlite3` native `.node` execution) and proved exact fail-green vs fail-red behavior:

| Environment | Node Version | Module ABI | `better-sqlite3` Load & `SELECT 1` | Exit Code | Verdict |
| :--- | :---: | :---: | :--- | :---: | :---: |
| **Supported Tooling Runtime** (`Skanda-Node22`) | `v22.23.5` | `127` | `sqliteLoaded: true`, `sqliteQueryOk: true`, `npmVersion: "12.2.2"`, `lockfileVersion: 3` | **`0`** | **`PASS`** |
| **Default Host Shell** (`node` on PATH) | `v26.13.0` | `147` | `NODE_MODULE_VERSION 127` vs `147` ABI mismatch (`sqliteQueryOk: false`), `UNSUPPORTED_NODE_RUNTIME` | **`1`** | **`FAIL_CLOSED`** |

Root `package.json` `engines` and repository `.nvmrc` remain intentionally **UNCHANGED** pending owner authorization (`CF-DEC-11`).

---

## 2. Vitest Windows Sandbox `EPERM` Root Cause Proof

Previous executor runs hit `EPERM` when executing Vitest inside this Windows sandbox. Direct diagnostic testing in Phase 0.4 on `node_modules/vitest/dist/spy.js` proved the exact cause:
- **`fs.realpathSync(...)`:** Succeeds (`mainRealpathOk: true`, worker `childRealpathExit: 0`).
- **`fs.realpathSync.native(...)`:** Throws **`ERR:EPERM`** inside the Windows sandbox environment.
- **Mechanism:** Vite 6's `getRealPath()` delegates to `fs.realpathSync.native` inside spawned Vitest worker threads, terminating worker initialization before test files execute. Running TypeScript test suites via `node-v22.23.5 --import tsx` completely avoids `realpathSync.native` inside worker pools and runs deterministically with zero skipped assertions.

---

## 3. Isolated CI/CD & `.nvmrc` Proposals (Change Requests)

Placed strictly outside `.github/workflows/` and repository root under `docs/compliance-frameworks/phase-0.4/proposals/`:
- **`proposals/proposed.nvmrc`:** Pins `22` (Node 22 LTS).
- **`proposals/proposed-ci-workflow.yml`:** Pull-request / push workflow running:
  1. `actions/setup-node@v4` with `.nvmrc` (`22`) & `npm ci`
  2. `node scripts/validateRuntimeEnv.cjs` (Node ABI & SQLite gate)
  3. `node scripts/checkMigrationAllocation.cjs --strict-sequence` (DB collision & dependency gate)
  4. `node --import tsx --test tests/compliance-frameworks/*.ts` (with disposable `SQLITE_DB_PATH` & test `JWT_SECRET`)
  5. `npx tsc --noEmit` + `npx vite build --outDir ${{ runner.temp }}/vite-dist`
