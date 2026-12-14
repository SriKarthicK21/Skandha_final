# SKANDA-AI-GUARDIAN-EXEC-003 — Isolated Worktree Strategy (Workstream D — Design Only)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P06-WORKTREE-STRATEGY` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.6 (`directive v2.0`, §8) |
| **Timestamp (IST)** | `2026-12-03T09:14:00+05:30` |
| **Shared Dirty Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`442` WT entries — **DO NOT TOUCH**) |
| **Existing `EXEC-002` Worktree** | `scratch/skanda-aig-exec002` (`aig-exec-002-integration` @ `eaa2b34d`, clean) |
| **Status** | `DESIGN_ONLY — ZERO WORKTREES CREATED OR SWITCHED` |

---

## 1. Worktree Base Options & Trade-Off Analysis (§8)

| Option | Mechanism | Viability for `WS-01A` (`[TECHNICAL ASSESSMENT]`) | Pros | Cons / Risks |
|---|---|---|---|---|
| **Option 1: Base = `HEAD` (`eaa2b34d`) Only** | Branch directly from committed `HEAD` without any `WT_ONLY` or uncommitted files | **NOT VIABLE for `WS-01A`.** `HEAD` lacks `deviceRoutes.ts`, `policyRoutes.ts`, `telemetryRoutes.ts`, `deviceAuthMiddleware.ts`, and `server/services/aiGuardian/**` (and excludes `server.ts` mounts). Only `AIG-FND-009` differs in `HEAD` (where `47/47` passes cleanly!). | Cleanest provenance (`0` unattributed diffs) | Cannot remediate `AIA-FND-007/008`, `AIG-FND-005..008` because the target code does not exist in `HEAD` |
| **Option 2: Owners Commit First** *(Recommended Long-Term)* | Each human owner commits their attested work cleanly to their own feature/programme branch; reviewed baseline integrates approved commits; `WS-01A` branches from that agreed commit | **Cleanest when all owners are reachable.** Eliminates mixed `MM` and `SHARED_OWNERSHIP` files cleanly via Git commit history. | Full Git auditability; resolves mixed `server.ts`, `package.json`, `server/routes/` conflicts permanently | High coordination latency across `6+` streams (`SSG`, `LIRA`, `ZTNA`, `Onboarding`, `Gate 3b`, `AIG`) and `254` `UNKNOWN` core edits |
| **Option 3: Controlled Patch Promotion** *(Recommended Bridge if Owner Commits Delayed)* | Confirmed owner exports/signs a minimal SHA-256-hashed patch covering **only** `WS-01A`-needed `WT_ONLY` & `server.ts` mount hunks (`deviceAuthMiddleware`, `aiGuardian/`, `device/policy/telemetryRoutes`, `server.ts` AIG mounts); independent reviewer approves; applied strictly inside an isolated worktree branched from `HEAD eaa2b34d` (or `EXEC-002` worktree after `DEC-001`) | **VIABLE & FASTEST SAFE PATH** *after* human ownership attestation (`OWN-WT-03/05/07/08/10/15/20/21`, `OWN-MIX-01`, `OWN-RBAC-01`) & CISO clearing `ESC-06-01/02`. | Isolates `WS-01A` cleanly from `254` `UNKNOWN` edits, `"22": "^0.0.0"`, `LIRA`, `ZTNA`, and `Landing`; preserves dirty WT untouched | Requires carefully scoping patch extraction for `server.ts` (excluding `ESC-06-01` `/dev-unlock` allowlist!) and `rbacFrontend.ts` |

---

## 2. Mandatory Worktree Design Controls (§8 Items 1–10)

1. **Approved Base Commit & Rationale:** **`HEAD eaa2b34d3d93b146103a89ae620033d7f239e9f8`** (matching `scratch/skanda-aig-exec002` @ `eaa2b34d`), **never** the dirty working tree snapshot. Only attested owner commits (**Option 2**) or hashed owner-approved promotion patches (**Option 3**) advance the base with `WS-01A` code.
2. **Does `HEAD` Contain All Code `WS-01A` Needs?** **No.** `WS-01A` requires promotion of `WT_ONLY` backend runtime modules & route mounts currently absent from `HEAD` (`OWN-WT-03`, `OWN-WT-05` runtime subset, `OWN-WT-21` AIG route files, `OWN-MIX-01` AIG mounts in `server.ts`, `OWN-RBAC-01` `rbacFrontend.ts` + regression tests).
3. **Needed `WT_ONLY` / Shared Files & Current Status:** `deviceAuthMiddleware.ts` (`OWN-WT-03`), `server/services/aiGuardian/**` (`OWN-WT-05`), `server/routes/{device,policy,telemetry}Routes.ts` (`OWN-WT-21` `SHARED_OWNERSHIP`), `server.ts` (`OWN-MIX-01` `SHARED_OWNERSHIP`), `src/utils/rbacFrontend.ts` (`OWN-RBAC-01`), AIG integration tests (`OWN-WT-07,08,10,15,20`), plus optional dependency review of `server/middleware/rbacMiddleware.ts` (`OWN-AUTH-03`, `UNKNOWN_OWNERSHIP`, escalated `ESC-06-02`). All currently **`PENDING`** human attestation.
4. **Handling Mixed-Ownership Files (`server.ts`, `package.json`, `server/routes/`):**
   - **`server/routes/` (`OWN-WT-21`):** Promote strictly `{device,policy,telemetry}Routes.ts`; **exclude** `{onboardingV2,questionnaireAdmin,assessmentV2}Routes.ts`.
   - **`server.ts` (`OWN-MIX-01`):** Promote strictly AI Guardian imports/mounts (`L102-104, 392-398`) + `DEC-005` `createApp()` export + non-escalated auth gate fixes (`resolveApiAuthPolicy`); **exclude** `ESC-06-01` `/dev-unlock` & `/security-config` public paths unless CISO-approved, and exclude Onboarding/UCME/Copilot hunks.
   - **`package.json` (`OWN-MIX-02`):** Base cleanly on `HEAD fe34250` (or staged `test:ai-guardian` line `efbb5bf`), explicitly **excluding** unintended unstaged dependency `"22": "^0.0.0"`!
5. **Promotion Mechanics & Approval Chain:** Human owner confirms file/patch SHA-256 (`EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`) -> Independent Reviewer (`!=` Implementer) verifies patch hashes match bound values -> Authorised promotion creates/populates isolated worktree (reusing `scratch/skanda-aig-exec002` under `DEC-001` Option (b) OR creating `scratch/skanda-aig-exec003-ws01a` on branch `exec-003/ws-01a`). Zero copying, cherry-picking, or patching occurs without explicit human authorisation.
6. **Review Process:** Implementer != Independent Reviewer != Authoriser. Reviewer inspects per-finding commits (`E3` test outputs, negative security tests, static `tsc`) in the isolated branch.
7. **Integration & Conflict Handling Back to Shared Branch:** Merge to `ai-guardian/gate-3b` is **strictly NOT authorised in Phase 1** (`MERGE TO SHARED BRANCHES: NO`). Future integration occurs only after parallel stream owners commit their work, conflicts on `server.ts`/`rbac` are resolved under separate integration authorisation, and full `E3`–`E5` regression runs pass.
8. **Rollback Strategy:** Per-finding `git revert <commit>` on isolated `exec-003/ws-01a`; whole-workstream rollback deletes/abandons the isolated branch cleanly with **zero** impact on `HEAD` or shared WT; runtime fallback keeps `ActivationLockGuard` locked by default (`EXTERNAL_INTEGRATIONS` / `EMPLOYEE_MONITORING`).
9. **Protection of Original Dirty Tree:** `c:\Users\karthikeyan.j\Downloads\Skandha` shared dirty WT and `.git/index` are **never** modified, cleaned, staged, unstaged, or checked out by `WS-01A` tasks.
10. **Dependencies & `node_modules` Provisioning in New Worktree:** A fresh `git worktree` contains no `node_modules/`. Running `npm ci` inside the isolated worktree using the approved lockfile (`HEAD 9d8ab2b` — **not** dirty `package-lock.json` containing `"22": "^0.0.0"`) is a **`DEPENDENCY OPERATION` requiring explicit approval** inside Section E of the Implementation Authorisation Record.
