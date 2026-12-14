# PHASE 0.2 — AUTHORITATIVE BASELINE, PREMISES REGISTER & CONTRADICTIONS LOG

- **Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.2 (v2)` (§0.3, §4)
- **Reviewer Role:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`
- **Authoritative Repo State:** `HEAD` = `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`)
- **Integration Directory:** `scratch/cf-phase-0-2-integration/` (clean `git archive HEAD` extraction; `.git` worktree creation denied by sandbox `.git/worktrees` & `.git/refs/heads` write locks)
- **Integration Fingerprint (`1,940` files):** `16A5440DAE8E4488F8F4DC5A7D329046E7AA12E99605AF6A478E4DAA42B5D470`
- **Authoritative SQLite (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (never opened, copied, or migrated)

---

## 1. Premises Register (`P02-PR-01` .. `P02-PR-09`)

| Premise | Subject | Verdict | Direct Verification Evidence |
|---|---|---|---|
| `P02-PR-01` | Authoritative repository & DB state | `VERIFIED` | `HEAD = eaa2b34d...` (`ai-guardian/gate-3b`), staged (`9` files, tree SHA-256 `3A953085AFAF244BA9228C5D3E49E7413D064F7385F9A137C6635DEE3AE1BFFC`), unstaged (`89`), untracked (`231`), deleted (`11`); `data/skanda.sqlite` SHA-256 unchanged `BB650343...`. |
| `P02-PR-02` | `scratch/cf-phase-0-1-worktree/` structure | `VERIFIED` | Directory copy (not registered in `git worktree list`), ignored by `.gitignore:27` (`scratch/`), constructed atop uncommitted real working-tree changes (`server/frameworkFactoryRoutes.ts`, `src/data/frameworkMasterCatalogData.ts`, `src/types/frameworkFactoryTypes.ts`, `server/rbac/permissions.ts`). |
| `P02-PR-03` | Four Phase 0.1 patches | `VERIFIED` (with conflicts vs `HEAD`) | All 4 SHA-256 match (`D1F25D22...`, `FF9362D2...`, `F10F0AC2...`, `ECCCA873...`); LF endings (`crlf=0`); no binary hunks; `0` missing worktree files (`unpatchedExtraFilesInP01Worktree: []`). **`cf-f-02-04-09-10` & `cf-f-03` fail on raw `HEAD`** because they targeted uncommitted WT edits. |
| `P02-PR-04` | Revalidation of Phase 0.1 claims | `PARTIALLY_CONTRADICTED` | Three factual contradictions documented in §2 below; RED `5/5` & GREEN `0` RBAC leak reproduced; `RegulatedDataScreener.ts` absent from `SecureEvidencePipelineService.ts` reproduced. |
| `P02-PR-05` | Phase 0.1 human decisions | `VERIFIED` | Invocation empty -> zero human decisions supplied; SC01 (`F67C26BC...`), HR01 (`6FA630F1...`), and Phase 0.1 pending decisions remain `PENDING_HUMAN_DECISION`. |
| `P02-PR-06` | Runtime & lockfile | `VERIFIED` | Default PATH Node = `v26.13.0`, npm = `12.2.2`, `engines.node` = `>=22 <24`, `package-lock.json` SHA-256 = `9FE68B5DC4651247987344EC356CD0AD984D8B3F540759F4A4D1A49E6CFC764C`, `better_sqlite3.node` compiled for ABI `127`. **Discovery:** pre-existing external binary `v22.23.5` exists at `AppData\Local\Programs\Skanda-Node22`. Vitest (`vitest.config.ts`) fails in Windows sandbox (`EPERM: realpath`). |
| `P02-PR-07` | Actual RBAC file paths | `VERIFIED` | `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, `server/rbac/index.ts`, `server/middleware/rbacMiddleware.ts`, `server/middleware/authMiddleware.ts`. Paths `server/rbac/rbacMiddleware.ts` & `server/auth/authMiddleware.ts` are **ABSENT**. |
| `P02-PR-08` | Upload, extraction, RAG & export routes | `VERIFIED` | Full route inventory recorded in `REGULATED_DATA_INTEGRATION_REPORT.md`; `multer`/`busboy`/`tesseract`/`pdf-parse`/email-import are **ABSENT**. |
| `P02-PR-09` | Existing Phase 0.2 folder | `VERIFIED` | `docs/compliance-frameworks/phase-0.2/` was empty (`[]`) prior to creation. |

---

## 2. Phase 0.1 & Prior Report Claims Marked `CONTRADICTED` (§4.1)

| Prior Record & Claim | Re-verification Evidence on Raw `HEAD` / Current Env | Disposition |
|---|---|---|
| Phase 0.1 `TYPESCRIPT_REMEDIATION_REPORT.md`: Clean `git archive HEAD` has `209` TS errors | Direct execution of `tsc --noEmit -p scratch/cf-phase-0-2-integration/tsconfig.json` on raw `HEAD` (`eaa2b34d`) yields **`146`** errors (`byFileHeadTop`: `PolicyDocxGenerator.ts` 64, `MySqlGrcRepository.ts` 43, `CountryFlag.tsx` 9, etc.). | `CONTRADICTED` (`HEAD` = `146`, real WT = `214`) |
| Phase 0.1 `REGRESSION_TEST_REPORT.md`: "`tests/onboarding/run-all.ts` fails `4/19` identically on unmodified baseline with `ERR_DLOPEN_FAILED`" | Running `tests/onboarding/run-all.ts` on unmodified real working tree exits **`0` (`19/19 SUITES PASSED`)** because `run-all.ts:9` invokes `node-v22.23.5` (`ABI 127`). Only invoking `security-and-regression.test.ts` directly under `PATH` `v26.13.0` (`ABI 147`) triggers `ERR_DLOPEN_FAILED` (and note `tests/onboarding/*` does not exist at raw `HEAD`, while committed `HEAD` suites `governance-foundation` + `ztna-*` pass `21/21` on `v22.23.5` and fail `6/21` with `ERR_DLOPEN_FAILED` on `v26.13.0`). | `CONTRADICTED` (nuance clarified with exact execution evidence) |
| `HR01_HUMAN_DECISION_HANDOFF.md:32`: unknown-role fallback confers "`24` active permissions" | Programmatic inspection (`ROLE_PERMISSIONS[ROLES.GRC_ANALYST].length`) proves both raw `HEAD` and real WT confer **`25`** permissions (including `'AUDITOR'` on raw `HEAD`). | `CONTRADICTED` (`25`, not `24`) |

---

## 3. Attempt Ledger (§1.1)

1. `git worktree add -b cf/phase-0-2-integration ... HEAD` -> Failed (`fatal: cannot lock ref ... .git/refs/heads/...`).
2. `git worktree add --detach ... HEAD` -> Failed (`fatal: could not create directory ... .git/worktrees/... Permission denied`).
3. Extracted raw `HEAD` cleanly to `scratch/cf-phase-0-2-integration/` (`git archive HEAD`), ran baseline audits, integrated Class A `UNIT-01`, `UNIT-02` (caught missing `server/services/ai/gateway/` on raw `HEAD`, resolved cleanly without cross-team dependency), Class B `UNIT-03`, `UNIT-04` (Honoring §7.5 & §9.3), and verified all gates cleanly.
