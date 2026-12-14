# PHASE 0.2 — NODE.JS RUNTIME & REGRESSION STABILIZATION REPORT (§10)

- **Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.2 (v2)` (§0.3.f, §10)
- **Invocation Permission for Node 22 Install / Native Rebuild:** **NOT PERMITTED** (`INVOCATION` empty -> default blocked)

---

## 1. Observed Runtime & Dependency Inventory (`P02-PR-06`)

| Attribute | Observed State | Notes |
|---|---|---|
| Declared Engine Range (`package.json:7`) | `>=22 <24` | Untouched (`NOT AUTHORIZED` to change) |
| Default Shell `PATH` Runtime | `node v26.13.0` (`npm 12.2.2`) | Unsupported ABI `147` causes `ERR_DLOPEN_FAILED` on `better_sqlite3.node` |
| **Pre-Existing Supported Binary Found Outside Repo** | `node v22.23.5` (`C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe`) | Already referenced by repo file `tests/onboarding/run-all.ts:9`; matches `better_sqlite3.node` ABI `127` |
| Lockfile (`package-lock.json`) SHA-256 | `9FE68B5DC4651247987344EC356CD0AD984D8B3F540759F4A4D1A49E6CFC764C` | Untouched (`lockfile-clean`) |
| Native Modules Present | `@resvg/resvg-js`, `@rollup/rollup-win32-x64-*`, `@tailwindcss/oxide-win32-x64-msvc`, `better-sqlite3/build/Release/better_sqlite3.node`, `lightningcss` | Zero rebuilt in Phase 0.2 |
| Vitest Config (`vitest.config.ts`) | `tests/ui/**/*.test.{ts,tsx}`, `tests/unit/**/*.test.ts` (`jsdom`) | Blocked inside Windows sandbox by `Error: EPERM: operation not permitted, realpath .../vitest/dist/spy.js` |

---

## 2. Raw `HEAD` (`eaa2b34d`) Runtime Comparison Baseline

| Test Target | Default `PATH` (`v26.13.0`) Result | Pre-Existing `v22.23.5` Binary Result | Cause / Interpretation |
|---|---|---|---|
| **21 Committed `HEAD` Server Suites** | **`15/21` PASS**; **`6/21` FAIL** (`governance-foundation`, `platform-audit-ledger`, `ztna-policy-engine`, `ztna-cae-pipeline`, `ztna-security-verification`, `ztna-storage-policy` with `ERR_DLOPEN_FAILED`) | **`21/21` PASS (`100%`)** | All 6 `HEAD` failures under `PATH` `v26.13.0` are pure Node ABI `127` vs `147` `better-sqlite3` mismatches, NOT code defects. |
| **Units 1–4 `phase-0-2-foundation.test.ts`** | **`3/3` PASS** (`node:sqlite` + pure TS modules) | **`1/1` PASS** | Uses built-in `node:sqlite`, works identically on both runtimes. |
| **Real WT `tests/onboarding/run-all.ts`** | Passes **`19/19`** *only because `run-all.ts:9` hardcodes `node-v22.23.5`*; running subtest directly with `v26.13.0` fails `ERR_DLOPEN_FAILED`. *(Onboarding files are untracked at raw `HEAD`.)* | `19/19` PASS | Clarifies Phase 0.1 baseline contradiction (`P02-PR-04`). |

---

## 3. Owner & Lifecycle Recommendation

- **`NODE_RUNTIME_STATUS`:** **`DEFAULT_PATH_UNSUPPORTED_v26_13_0__PREEXISTING_NODE_22_23_5_AVAILABLE`** (shell/CI default `PATH` remains on `v26.13.0` because switching/rebuilding was not permitted in Invocation).
- **Support Timeline Consideration:** Node.js 22 LTS Active/Maintenance lifecycle should be tracked by Platform Infrastructure when scheduling an intentional, tested upgrade of `engines.node` and `better-sqlite3` (out of scope for Phase 0.2).
