# SKANDA ENTERPRISE GRC — PHASE 1 TEST STRATEGY & REGRESSION VERIFICATION

**Document ID:** `SKD-CF-P1-014`  
**Runtime Policy:** Node.js `v22.23.5` (`ABI 127`) against ephemeral disposable SQLite DBs (`SQLITE_DB_PATH` under `os.tmpdir()`) with `SIMULATED` synthetic fixtures; Vitest worker pools bypassed due to proven `fs.realpathSync.native` `EPERM` in Windows sandbox.

---

## 1. Test Pyramid & Sprint 1 Verification Results (`Post-Final-Edit`)

| Suite / Gate | Scope & Assertions | Observed Result (`Node v22.23.5`) |
| :--- | :--- | :---: |
| [`phase-1-sprint-1-foundation.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/tests/compliance-frameworks/phase-1-sprint-1-foundation.test.ts) | 12 catalog entries & aliases; `401`/`403` fail-closed auth & unknown role; keyset pagination; Seeded Defects A–D (blocked licence tier bypass refused, placeholder SHA-256 rejected, SoD self/AI approval rejected in service & SQLite trigger, cross-tenant `404` uniformity & DB composite FK trigger abort); 4-level generic tree + supersession + idempotency + tamper-evident outbox/audit triggers; 500-row benchmark + `EXPLAIN QUERY PLAN`; schema rollback cleanly removing all `ufe_*` tables | **`EXIT=0` (`PASS`, `2985ms`)** |
| [`phase-0-2-foundation.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/tests/compliance-frameworks/phase-0-2-foundation.test.ts) | Caught & remediated 8 legacy placeholder SHA-256 / false `ACTIVE` catalog rows (`RED` before cleanup -> `GREEN` after); static registry integrity, Section 7.5 activation gates, AI readiness, RegulatedDataScreener | **`EXIT=0` (`PASS`, `2840ms`)** |
| [`phase-0-4-capability-and-gates.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/tests/compliance-frameworks/phase-0-4-capability-and-gates.test.ts) | Capability manifest HTTP endpoints, SSR `renderToStaticMarkup` ARIA/disabled/status checks, migration allocation drift/stem/dependency checks, runtime ABI validator | **`EXIT=0` (`PASS`, `4161ms`)** |
| Integration Worktree Full Suite (`24` suites) | All `21` committed domain suites + `3` Compliance Framework suites (`brandguard`, `cross-framework`, `governance`, `implementation`, `iso42001`, `map-viz`, `i18n`, `audit-ledger`, `rbac`, `risk-intel`, `ztna` x4, `ai-guardian` x7) | **`24 / 24 PASSED` (`0` failed, `0` skipped)** |
| Real Working Tree Domain Suites (`11` suites) | `auth-security-hardening`, `import-boundary`, `control-mapping` x4 (`185/185`), `tenant-isolation` x2, `live-monitoring` x2, `onboarding` (`19/19`) | **`11 / 11 PASSED` (`0` failed, `0` skipped)** |
| TypeScript & Bundle Verification | `tsc --noEmit` (`146` total vs `146` baseline -> **delta `0`, `0` Phase 1 errors**) + `vite build` (`EXIT=0`) | **`PASS`** |

---

## 2. Sprints 2–8 Mandatory Verification Gates (`Blocked Until Authorized`)

- **Sprint 2 (`Controls`):** Control lifecycle vs effectiveness orthogonality, author != approver SoD, immutable versions.
- **Sprint 3 (`Mappings`):** AI suggestions capped at `AI_RECOMMENDED` (`0%` coverage), version change triggers `STALE`, cross-tenant overlay leak rejection.
- **Sprint 4 (`Applicability`):** Approver != requester checks for `NOT_APPLICABLE`, mandatory justification/owner/review date.
- **Sprint 5 (`Assessments & Evidence`):** Snapshot immutability across version changes, expired/rejected evidence failing current assessment, PAN/PHI block & quarantine (`CF-DEC-08`).
- **Sprint 6–8 (`Versions, UI & Assurance`):** Real browser E2E (`UI == API == DB`) + WCAG 2.2 AA (`axe-core`) + anti-hardcoded-metric checks + independent security assessor sign-off.
