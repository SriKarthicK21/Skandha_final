# ADR-AIG-001: Isolated Engineering Workspace & Pre-Promotion Ownership Gate

| Control Field | Value |
|---|---|
| **Document ID** | `ADR-AIG-001` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:11:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`HEAD`) |
| **Release** | `R0 — Baseline Reconciliation` |
| **Status** | `PROPOSED` *(Implemented as R0 isolation infrastructure; awaits R0 human acceptance in `CHK-EXEC002-R0.md`)* |

> **Label Legend:** **`[FACT]`** Verified git/sandbox state | **`[ASSUMPTION]`** Future promotion flow | **`[RECOMMENDATION]`** Governance boundary.

---

## 1. Context (`[FACT]`)

- The primary workspace (`c:\Users\karthikeyan.j\Downloads\Skandha`) on branch `ai-guardian/gate-3b` (`HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`) contains `150` tracked diffs, `9` staged entries, `284` top-level untracked items (`120` untracked AI Guardian source/test/migration files plus concurrent work under `docs/ssdf/**`, `docs/landing/**`, and `docs/landing-transformation/**`).
- Directive §3.2–§3.4 strictly prohibit touching the user's index, running `git stash`/`git reset --hard`/`git clean`, or mixing unrelated concurrent programmes into AI Guardian remediation commits.
- Furthermore, while Directive §3.3 gives `../skanda-aig-exec002 -b aig/exec-002-integration` as an example worktree location/branch, the repository's `.gitignore:27` already designates `scratch/` as local ignored workspace storage (already hosting sibling worktrees `scratch/stage-1-worktree`, `scratch/cf-phase-0-1-worktree`, and `scratch/cf-phase-0-2-integration`), keeping all remediation checkouts within the authorised project root.

---

## 2. Decision (`[FACT]` / `[RECOMMENDATION]`)

1. **Create an isolated git worktree at committed `HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`:**
   - **Worktree Path:** `scratch/skanda-aig-exec002` (resolved full path `c:\Users\karthikeyan.j\Downloads\Skandha\scratch\skanda-aig-exec002`).
   - **Branch Name:** `aig-exec-002-integration` *(Note: slash-prefixed `aig/exec-002-integration` hit directory lock creation failure inside `.git/refs/heads/`, so single-level branch `aig-exec-002-integration` is used equivalently without altering git object isolation).*
2. **Preserve the main working tree untouched:**
   - All `R0` snapshots (`working-tree.patch`, `staged.patch`, `untracked_aig_snapshot.zip`, manifests) reside read-only inside `docs/ai-guardian/remediation/exec-002/evidence/r0/`.
3. **Strict Component Promotion Gate (`PRQ-01`):**
   - No `WT_ONLY` component or tracked working-tree diff is copied into `scratch/skanda-aig-exec002` during `R0`.
   - Promotion in `R1`+ proceeds strictly one component at a time via explicit verified copy, accompanied by original source path, pre-promotion SHA-256 checksum, security-control verification, and human owner confirmation (`PRQ-01`) recorded in `AIG_COMPONENT_PROMOTION_REGISTER.xlsx`.

---

## 3. Consequences (`[FACT]`)

- **Positive:** Complete forensic separation between `COMMITTED_BASELINE` (`HEAD eaa2b34d`), `UNCOMMITTED_IMPLEMENTATION` (main `Skandha/` WT), and clean remediated integration commits (`aig-exec-002-integration`). Concurrent `docs/ssdf/` and `docs/landing/` work remains undisturbed.
- **Limitation:** Because `node_modules/` exists at `c:\Users\karthikeyan.j\Downloads\Skandha\node_modules` and `scratch/skanda-aig-exec002` sits two directory levels below `Skandha/`, Node/ESM module resolution can walk up parent directories for root dependencies during isolated tests (`HEAD` verification), though build/tooling paths referencing `./node_modules/...` relative to CWD must be noted carefully when validating standalone builds inside the worktree.
