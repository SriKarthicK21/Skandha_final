# PHASE 0: Ownership and Authorization Register, REV2

> **Supersession:** this revision supersedes `PHASE_00_OWNERSHIP_AND_AUTHORIZATION_REGISTER.md` (SHA-256 `4eca2a840220c130…`), which is unchanged. **Every row of the original remains valid except where §1–§4 below add or change it.**

- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Date:** 2026-11-27.

**Authorization vocabulary:** AUTHORIZED / OWNER_APPROVAL_REQUIRED / BLOCKED / EXTERNAL_DEPENDENCY.

## 1. New and changed file groups

| # | Group | Owner (confidence) | How ownership was evidenced | Approval record | Authorization (Phase 0) |
|:-:|:--|:--|:--|:--|:--|
| G15 | **`src/index.css`, Layer Z** (45 lines; 15 `__dark_surface_scope` rules) | **ZTNA programme (HIGH)** | Byte-identical to the ZTNA port copy `scratch/ztna-port-x/src/index.css` (`f753eea0…`); ZTNA-026/028 (`docs/ztna/04-defect-register.md:55,57`, `dca53887…`); `docs/ztna/progress.md:41` "Skandha folder port (2026-11-24)" (`b583699c…`) | ABSENT (no platform-owner approval) | OWNER_APPROVAL_REQUIRED. **GOV-CSS-01:** a shared platform file was modified by ZTNA without a platform UI owner's record. |
| G16 | **`src/index.css`, Layer U** (325 lines: 17 pre-baseline, 235 from the 12:11:52 edit, 73 from the 12:29:27 edit) | **CONTESTED / OWNER_NOT_ESTABLISHED / PHASE_0_BLOCKING** | No owner evidence. Lead: the 12:29 edit is time-clustered with landing-transformation files (INF only). | ABSENT | OWNER_APPROVAL_REQUIRED |
| G17 | Files changed after the baseline by others: `LandingPage.tsx`, `landingTokens.ts`, `ProductPreviewFrame.tsx` (landing transformation per the AI Guardian inventory, MEDIUM); `LoginPage.tsx` (UNATTRIBUTED); newly modified `ScopePageHeader.tsx`, `PoliciesModule.tsx`, `PolicyImplementationRemediationHub.tsx`, `CommandPalette.tsx` (UNATTRIBUTED) | As stated | AI Guardian `WORKING_TREE_INVENTORY.csv`; timestamps | ABSENT | OWNER_APPROVAL_REQUIRED |
| G18 | **TEST-SAFETY-01 suites** (untracked): `tests/aig-p01-rbac-containment.test.ts`, `tests/ai-guardian/device-enrollment-integration.test.ts`, `tests/ai-guardian/telemetry-policy-integration.test.ts` | AI Guardian (HIGH, path) | Path markers | ABSENT | OWNER_APPROVAL_REQUIRED (they must not run in the real tree) |
| | `tests/control-mapping/migration-016.test.ts` | Control mapping (HIGH, path) | Path marker | ABSENT | Same |
| | `tests/onboarding/migration-018-rehearsal.test.ts` | Onboarding (HIGH, path) | Path marker | ABSENT | Same |
| G19 | `tests/ui/security-architecture-v2.test.ts` | **OWNER_NOT_ESTABLISHED** (untracked; UNATTRIBUTED in both inventories) | — | ABSENT | OWNER_APPROVAL_REQUIRED (post-Phase-0 test-infrastructure fix) |
| G20 | `package.json` / `package-lock.json` dependency `22@0.0.0` and `allowScripts` (unstaged) | OWNER_NOT_ESTABLISHED (platform) | — | ABSENT | OWNER_APPROVAL_REQUIRED (unassessed dependency) |

## 2. Findings: added or corrected

| ID | Severity at source | Finding | Owner | Approval | Authorization |
|:--|:--|:--|:--|:--|:--|
| ASA-02 | **P2 at origin** (`docs/ztna/advanced-security-assessment.md:38`, `a95934d4…`); **P1 in the L9C register** (`docs/ztna/L9C_RELEASE_BLOCKER_REGISTER.md`, `74861132…`). Both recorded; no re-rating. | Production-mode detection diverges; JWT development-key trust under `npm start` | Platform authentication (OWNER_NOT_ESTABLISHED) | ABSENT in Phase 0 | OWNER_APPROVAL_REQUIRED |
| GOV-CSS-01 | Not rated (new governance finding) | ZTNA modified the shared `src/index.css` without a platform-owner record | ZTNA (Layer Z) | ABSENT | OWNER_APPROVAL_REQUIRED |
| TEST-SAFETY-01 | Not rated (new) | Five suites read, copy or open `<cwd>/data/skanda.sqlite` | AI Guardian, control mapping, onboarding | ABSENT | OWNER_APPROVAL_REQUIRED |
| DEP-22 | Not rated (new) | Unassessed registry dependency `22@0.0.0` | `package.json` owner | ABSENT | OWNER_APPROVAL_REQUIRED |
| `.dev-jwt-secret` | Not a finding by itself | The real `data/.dev-jwt-secret` is PRE_EXISTING, IGNORED (`.gitignore:18`), LOCAL: never tracked, staged or committed in any ref (`git log --all`: 0). Written by `server/middleware/authMiddleware.ts:85–93`. Linked to ASA-02. | Platform authentication | — | No change made |

## 3. Patches (status at Phase 0 exit)

The L1–L4 results are in the test report §7.

| Patch | Owner of target | Phase 0 approval record | Phase 0 authorization |
|:--|:--|:--|:--|
| L9C-A, B, C | Platform authentication / Trust Centre M35 / platform database | ABSENT | **IMPLEMENTATION_AUTHORIZED: NO** (OWNER_APPROVAL_REQUIRED) |
| L9C-D, E | ZTNA | ABSENT | **NO** (BLOCKED in Phase 0) |
| ZTNA-020 v2 | Platform (`server.ts`) + ZTNA (route) + contested verification service | ABSENT | **NO** |

## 4. Authorization received after Phase 0 (recorded verbatim; identity not verifiable; not an HA record)

| Question (in-session, 2026-11-27) | Answer | Scope as stated |
|:--|:--|:--|
| "Where should I implement the ZTNA production fixes …?" | "Isolated copy (Recommended)" | Implement and test in a disposable copy; deliver patches. The real tree is not modified. |
| "Does this request authorize changes to shared files owned by other teams: authMiddleware.ts (JWT), trustCenterRoutes.ts (NDA), server.ts (webhook raw body), sqliteManager.ts (driver), package.json (test scripts), EnterpriseAuditService.ts?" | "Yes, all of them" | Changes to those six files, **in the isolated copy only** |
| "… Phase 0 v3 evidence run … What should happen to it?" | "Finish Phase 0 first" | Complete Phase 0, then implement |

This authorizes **preparing** changes in an isolated copy. Applying them to the shared checkout, and owner sign-off by the named teams, remain separate steps.

## 5. Pending approvals, external dependencies, assumptions, residual risk

**Pending approvals:**

- owners for G16, G17, G19 and G20;
- a platform UI owner for GOV-CSS-01;
- TEST-SAFETY-01 owners;
- named risk owners for P0/P1;
- a release authority.

**External dependencies:** KMS; PostgreSQL; WORM storage; an independent reviewer.

**Assumptions:** the INF leads above.

**Residual risk:** contested files keep changing in the shared checkout.
