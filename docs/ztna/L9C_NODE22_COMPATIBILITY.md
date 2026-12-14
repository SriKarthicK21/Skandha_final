# L9C Workstream D: Node.js 22 Compatibility

**Status:** `NODE22: VERIFIED_BY_EXECUTION`, with the limits in §3.

**Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.

## 1. Runtime used

An **existing** installation, not installed by the executor:

| Item | Value |
|:--|:--|
| Location | `%LOCALAPPDATA%\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe` |
| SHA-256 prefix | `247e9693d316da98` |
| Version and ABI | Node **v22.23.5**, ABI 127 |
| Platform | win32 x64 |
| Bundled SQLite | 3.54.1 |
| Driver | **better-sqlite3 11.10.0** (SQLite 3.49.2) from the repository's `node_modules` (binary ABI 127) |
| Lockfile | `9fe68b5dc4651247…` |

This is the same runtime the user's running development server uses (PIDs 15076 and 13792). A `node22.zip` of unknown provenance in the user's Temp folder was **not** used.

## 2. Results on Node 22.23.5

| Check | Result |
|:--|:--|
| Regression baseline (17 suites, 213 tests) | **213/213 PASS**; per-test identical to Node 26 |
| L9C suites (guard premise, JWT, NDA, driver) | Base: 22 PASS / 19 FAIL (documented defects). Integration worktree with patches A–D: 41/41 PASS. |
| Webhook end to end (complete `server.ts` on Node 22) | Current tree 16/20; integration worktree with v2 **20/20** + W21 |
| Database connectivity, transactions, multi-process concurrency | Via suites (ledger concurrency 400/400 × 2) |
| Background job lifecycle | `ztna-schema-guard` G2 (jobs off by default; opt-in starts; a tick cannot bypass the guard) |
| Audit service, decision engine, policy evaluation, cryptography | Via suites (audit ledger 5, intelligence 25, equivalence 24, policy engine 18, adversarial 10, JWT 20, NDA 9) |
| Fail-closed start-up configurations | JWT J1–J6 (with patch); production `NODE_ENV` refusal (base, J5) |
| Type check (`tsc --noEmit`) | 225 errors before the L9C-E fix → **214** after (identical set to L9). The 11 extra errors came from two test children lacking `export {}`; one of them is the **L9B file `tests/ztna/schemaGuardChild.ts`** (finding L9C-F-02, patch L9C-E). |
| Server production bundle (esbuild, repository command) | Built (5,698,030 bytes) |
| Front-end production build (Vite 6.4.5) | **NOT RUN on Node 22.** Vite 6 writes into `node_modules/.vite-temp`, and the only available `node_modules` is the real repository's (L9C forbids changing it). The L9 build on Node 26 succeeded (carried forward, labelled). |
| Runtime API scan (APIs newer than Node 22) | None found. `node:sqlite` is referenced in 21 places (driver layer), and is experimental on Node 22. |

## 3. Limits and assumptions

- **No isolated `node_modules`.** Installing from the lockfile (`npm ci`) needs network and approval, neither given. Tests used the real repository's `node_modules` **read-only**, through a junction. Native modules were not rebuilt; the existing ABI 127 binary matches.
- **The deployment platform is not documented.** OS and architecture are assumed to be win32 x64, as observed. A Linux container deployment would need its own validation.
- **Not re-run on Node 22:** the kill/recovery harness (14 repetitions, Node 26 / `node:sqlite` only).
