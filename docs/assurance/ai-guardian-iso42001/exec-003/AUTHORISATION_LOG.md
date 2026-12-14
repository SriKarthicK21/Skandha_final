# SKANDA-AI-GUARDIAN-EXEC-003 — Command Safety & Authorisation Log (§2.3)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-AUTH-LOG` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`) |
| **Timestamp (IST)** | `2026-12-02T18:42:00+05:30` |
| **Branch / HEAD** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Human Authorisations** | **None granted** beyond read-only + SAFE isolated Phase 0 execution (`§2.1`, `§2.3`) |

---

## 1. Command Safety Classification Policy (§2.3)

- **`SAFE`**: Zero writes outside OS temp or `docs/assurance/ai-guardian-iso42001/exec-003/`; zero mutations to application code, tests, dependencies, migrations, git index/branches, or persistent databases (`data/skanda.sqlite` SHA-256 verified before and after); loopback-only or zero network; hard timeouts on every request.
- **`MUTATING`**: Writes outside OS temp or `exec-003/` (including persistent JSON stores such as `data/continuous_compliance_db.json`, `data/policy_governance_store.json`, `data/auth_store.json`, SQLite files, or git worktrees). **Not executed without explicit human authorisation (`PRQ-06`).**
- **`PROHIBITED`**: Source edits, dependency/lockfile edits, migration application, destructive git, pushes, production connections. **Never executed.**

---

## 2. Executed Commands Ledger

| Seq | Command / Script Summary | Classification | Reads / Writes Scope | Redirected Log / Output | Outcome |
|---|---|---|---|---|---|
| `CMD-001` | Concurrency & runtime inspection (`git worktree list`, `Test-Path .git/index.lock`, `Get-Process`, `node/npm/tsc -v`, `git -C scratch/skanda-aig-exec002 status/log`) | **`SAFE`** | Read-only workspace & git state | Captured in Phase 0 turn output & baseline report | Completed |
| `CMD-002` | Baseline manifest & integrity script (`exec-003/repro/capture_baseline.mjs`) — git status, SHA-256 of all repo files (`baseline.sha256`), assurance/EXEC-001/EXEC-002 hashes, migrations, lockfiles, redacted DB config | **`SAFE`** | Reads workspace read-only; writes strictly to `exec-003/manifests/` & `exec-003/runs/p0-baseline/` | `exec-003/runs/p0-baseline/baseline_capture.json`, `exec-003/manifests/baseline.sha256` | Completed (`EXIT 0`, `10,223` files) |
| `CMD-003` | Existing TypeScript (`tsc --noEmit` root + `extension/tsconfig.json --noEmit`) read-only type checks | **`SAFE`** | Read-only compilation with `--noEmit` | `exec-003/runs/p0-baseline/tsc_root.log`, `tsc_ext.log` | Completed (`EXIT 0` root & ext) |
| `CMD-004` | Existing isolated `vitest run` (`14/14` suites, `29/29`), `rbac-authorization.test.ts` (`46/47` fail), & AI egress / PG RLS static scans | **`SAFE`** | Read-only repo scan; writes strictly inside `exec-003/runs/p0-baseline/` | `exec-003/runs/p0-baseline/vitest-results.json`, `rbac_test.log`, `ai_egress_lines.json` | Completed (`vitest EXIT 0`, `rbac EXIT 1`) |
| `CMD-005` | Existing mutating scripts (`validatePhase12*`, `validatePhase14*`, `playwright`/PG live `E4`/`E5` suites) | **`MUTATING` / `BLOCKED`** | Would write to `data/*.json` / require absent PG DB & Playwright | N/A — **NOT EXECUTED** (`PRQ-01`, `PRQ-03`, `PRQ-06` required) | Deferred / Blocked |
| `CMD-006` | Phase 0 Revalidation & Root-Cause Reproduction (`exec-003/repro/repro_phase0_verify.ts`) using `:memory:` SQLite, JSDOM, isolated Express router & `app.handle` probes with `200ms` timeout | **`SAFE`** | Read-only imports; writes strictly to `exec-003/runs/revalidation/` | `exec-003/runs/revalidation/revalidation_results.json` | Completed (`EXIT 0`) |
| `CMD-007` | Phase 0 Exit Manifest verification (`exec-003/repro/verify_exit_manifest.mjs`) comparing `exit.sha256` against `baseline.sha256` outside `exec-003/` | **`SAFE`** | Read-only hash comparison; writes `exec-003/manifests/exit.sha256` & `exec-003/runs/exit-check/manifest_diff.json` | `exec-003/runs/exit-check/manifest_diff.json` | Completed (`EXIT 0`, `10,223/10,223` identical outside `exec-003/`, `sqliteUnchanged: true`) |
