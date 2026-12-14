# PHASE 0.3 — INDEPENDENT REVIEWER REPRODUCTION PACKAGE (§11)

- **Reviewer Designation:** Prepared for Human Security Assessor & Engineering Reviewer *(not independent while human sign-off is pending)*
- **Base Commit (`HEAD`):** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`)
- **Immutable Candidate Directory:** `scratch/cf-phase-0-2-integration/` (`1,940` files, SHA-256 fingerprint `16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`)
- **Authoritative SQLite Protected Digest:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`

---

## 1. Deterministic Patch Inventory (`cf-p02-patches/`)

| Unit | Patch Filename | SHA-256 | Classification |
|---|---|---|---|
| `UNIT-01` | `unit-01-tooling-and-types.patch` | `7F288BE2E4FEF2ECA64A365DD57C9B4C5AFE305464D504F3C7809E5A8A57762F` | `READY_FOR_REVIEW` |
| `UNIT-02` | `unit-02-standalone-modules-and-tests.patch` | `64B6037C0717DE45AD374FB17186D55915D40C7D8ABF2430D7C16E91DF86576D` | `READY_FOR_REVIEW` |
| `UNIT-03` | `unit-03-catalog-and-pci-stripping.patch` | `A6A656923A20DB4DEAFACFDF524A4323CEE5B01C83A4399864F59143A1A446E7` | `READY_FOR_REVIEW` |
| `UNIT-04` | `unit-04-registry-and-route-enforcement.patch` | `63000FD3F1375D9E33DF9125DBDCD73D87232DAF319228B7F285AD1967D718BB` | `READY_FOR_REVIEW` |
| `UNIT-06` *(Held)* | `unit-06-rbac-head-rederived-CLASS-C.patch` | `DA72E99F6B0DB40BC2DD1C0DE1E675FE9BE7558AE59BBEF689B82C49B57C19B8` | `APPROVAL_REQUIRED` (`AIG-DEC-007`) |

---

## 2. Exact Reproduction Commands for Human Reviewer

```powershell
# 1. Verify clean HEAD patch applicability
git archive eaa2b34d3d93b146103a89ae620033d7f239e9f8 | tar -x -C C:\Temp\skanda_review
cd C:\Temp\skanda_review; git init; git add .; git commit -m "head"
git apply unit-01-tooling-and-types.patch unit-02-standalone-modules-and-tests.patch unit-03-catalog-and-pci-stripping.patch unit-04-registry-and-route-enforcement.patch

# 2. Run Units 1-4 foundation & migration gates under Node v22.23.5 (disposable DB)
$env:SQLITE_DB_PATH="$env:TEMP\review_disposable.sqlite"
$env:JWT_SECRET="reviewer-ephemeral-secret-32chars-minimum"
& "C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe" ./node_modules/tsx/dist/cli.mjs scratch/cf-phase-0-2-integration/tests/compliance-frameworks/phase-0-2-foundation.test.ts
node scratch/cf-phase-0-2-integration/scripts/checkMigrationAllocation.cjs --live-only

# 3. Verify TypeScript & Vite build
node --max-old-space-size=4096 ./node_modules/typescript/bin/tsc --noEmit -p scratch/cf-phase-0-2-integration/tsconfig.json
node --max-old-space-size=8192 ./node_modules/vite/bin/vite.js build scratch/cf-phase-0-2-integration
```

---

## 3. Known Limitations, Findings & Rollback Summary

- **Critical Finding Open:** `CF-F-03` (`permissions.ts` `GRC_ANALYST` 25-permission fallback; `UNIT-06` withheld pending `AIG-DEC-007`).
- **Held Units & Consumer Drift:** `UNIT-05` upload screening blocked on `CF-DEC-08/10`; `Landing`, `Support_Matrix`, `EntitlementPort`, `Onboarding`, `TelemetryConnectors`, & `FrameworkFactoryWorkspace` require `CF-DEC-12` owner PRs.
- **Sandbox Constraints:** `git worktree` (`.git` permissions) & `vitest` (`EPERM: realpath`) must execute outside restricted Windows sandbox.
- **Rollback:** Apply `-R` against `unit-04`, `unit-03`, `unit-02`, `unit-01` in reverse order (or `git revert` per commit once committed).
