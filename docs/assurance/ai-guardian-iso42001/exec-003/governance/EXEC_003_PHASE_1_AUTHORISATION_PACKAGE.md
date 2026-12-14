# SKANDA-AI-GUARDIAN-EXEC-003 — Phase 1 Implementation Authorisation Package (Workstream E — Template Only)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-P1-AUTH-PKG` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §9) |
| **Timestamp (IST)** | `2026-12-02T20:05:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `EXEC_003_PHASE_1_ENTRY_CRITERIA.md`, `EXEC_003_DECISION_GOVERNANCE_REVIEW.md`, `independent_git_manifest.sha256` (`56e478da...`) |
| **Status** | `TEMPLATE_ONLY — NOT_AUTHORISED` |
| **Limitations** | Blank authorisation record; an empty field equals **NOT AUTHORISED** |
| **Pending Decisions** | Human completion & signature of Section E, plus `DEC-001`, `DEC-005`, `DEC-007`, `DEC-008`, Phase 0 Acceptance |

---

## A. Proposed Scope (`WS-01A` — Subject to `DEC-008` Approval)

- **Included Workstream:** **`WS-01A`** (AI Guardian runtime, auth middleware, lock guard, DPoP binding, admin device RBAC, shared frontend RBAC regression + `DEC-005` `createApp()` testability boundary).
- **Included Findings (`7`):** `AIA-FND-007 (P0)`, `AIA-FND-008 (P0)`, `AIG-FND-005 (P0)`, `AIG-FND-006 (P1)`, `AIG-FND-007` *(backend/auth transport `P0`)*, `AIG-FND-008 (P0)`, `AIG-FND-009 (P0)`.

---

## B. Strict Boundaries

- **Included Source Components (Exact Verified Paths):**
  - `server.ts` *(scoped strictly to `DEC-005` `createApp()` / `startServer()` guard separation & AI Guardian router mount verification — no unrelated route edits)*
  - `server/routes/deviceRoutes.ts`, `server/routes/policyRoutes.ts`, `server/routes/telemetryRoutes.ts`
  - `server/middleware/deviceAuthMiddleware.ts`
  - `server/services/aiGuardian/device/tokenService.ts` *(excluding `PRQ-04` Vault KMS integration)*
  - `server/services/aiGuardian/activationLock.ts` *(read/verify contract; edit only if needed for typed `ActivationScope` validation)*
  - `server/rbac/permissions.ts`, `src/utils/rbacFrontend.ts`, `src/utils/rbacPermissions.ts` *(scoped strictly to `AIG-FND-009` parity & admin device route guards)*
- **Excluded Components:** `server/iso42001Routes.ts`, `CryptographicWormLedger.ts`, `PolicyDocxGenerator.ts`, `extension/**` (beyond contract alignment doc if needed), `docs/landing/**`, `docs/lira/**`, `docs/ztna/**`, `KeyProvider.ts` `AzureKeyVaultCandidateProvider` live SDK implementation (`WS-01B`).
- **Affected APIs & Services:** `/api/v1/ai-guardian/device/*`, `/api/v1/ai-guardian/policy/*`, `/api/v1/ai-guardian/telemetry/*`, frontend `getEffectivePermissions()`.
- **Database Dependencies:** **None** on shared `data/skanda.sqlite` or production PG (`WS-01A` tests use ephemeral per-test `:memory:` SQLite per `PRQ-02`; distributed PG `E4` replay table deferred cleanly to `WS-03`).
- **Security Dependencies:** Local test-only signing key provider restricted via hard `NODE_ENV !== 'production'` guard; fail-closed HTTP `503` on missing DB/replay store.
- **Test Dependencies:** `tests/rbac-authorization.test.ts` and isolated `tests/ai-guardian/**` `E3` (`supertest`) suites (no writes to `data/*.json` or `data/skanda.sqlite`).
- **Explicit Out-of-Scope List:** `WS-01B` (`AIG-FND-003`, `AIG-FND-004` live Key Vault / HSM), `WS-02` through `WS-08`, dependency upgrades (`"22": "^0.0.0"` in `package.json` flagged to Programme Owner separately — zero lockfile/dep changes without explicit approval).

---

## C. Mandatory Implementation Controls (§9C)

1. Confirmed Phase 0 root cause referenced before every code change (`EXEC_003_ROOT_CAUSE_ANALYSIS.md`).
2. One finding (or tightly coupled pair, e.g., `AIA-FND-007` + `AIG-FND-005`) per isolated change set.
3. Zero unrelated refactoring, dead-code sweeping, or stylistic reformatting.
4. Explicit backward-compatibility assessment documented per endpoint & shared `rbacFrontend.ts` helper.
5. Tenant-isolation regression tests verifying cross-tenant JWT/DPoP/device mismatch returns `403`.
6. Unmocked API integration tests at **`>= E3`** (`supertest(createApp())`).
7. Negative security regression tests: `db === null` -> `503` (`0` bypassed `200`s), missing/wrong DPoP `ath` -> `401`, tampered telemetry body HMAC -> `401`, unprivileged/locked -> `403`/`423`.
8. Audit-log verification confirming security rejections and admin device mutations emit structured audit records cleanly.
9. Written rollback plan (commit revert + capability lock toggle) per change set.
10. Concise change note linking code diff, tests, and evidence artefacts.
11. **Strict Workspace Rule:** Execute **only inside the approved isolated `git worktree`**, **never** in `c:\Users\karthikeyan.j\Downloads\Skandha` shared dirty WT.
12. **Migration Integrity:** Never edit committed or applied SQL migrations.
13. **Dependency Freeze:** Zero `npm install` / `package.json` / lockfile changes without separate written approval.

---

## D. Per-Finding Remediation Evidence Record Template (§9D)

| Field | Required Entry Per Finding (`AIA-007`, `AIA-008`, `AIG-005`, `AIG-006`, `AIG-007`, `AIG-008`, `AIG-009`) |
|---|---|
| `Finding ID` | `<e.g. AIA-FND-007>` |
| `Isolated Change Commit SHA` | `<40-char SHA in isolated worktree>` |
| `Root-Cause Summary` | `<Confirmed mechanism>` |
| `Tests Executed (Min >= E3)` | `<Command + persisted reporter/log path + SHA-256>` |
| `Security & Tenant Validation` | `<Fail-closed + cross-tenant negative assertions>` |
| `Regression Evidence` | `<47/47 RBAC + Vitest + tsc --noEmit logs>` |
| `Independent Reviewer (!= Implementer)` | `<Name, Date, Decision>` |
| `Final Finding Status` | `FIXED_PENDING_VALIDATION` *(pre-review)* -> `VERIFIED_RESOLVED` *(only after independent reviewer sign-off)* |

---

## E. Phase 1 Implementation Authorisation Record *(Blank Template — An Empty Field Means NOT AUTHORISED)*

```text
AUTHORISATION ID:
APPROVED WORKSTREAM / FINDINGS:
REPOSITORY / BASE BRANCH:
BASELINE HEAD:
BASELINE STATUS-LISTING SHA-256:
BASELINE FILE-MANIFEST SHA-256:
CLOSURE REPORT SHA-256:                b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0
DRIFT TOLERANCE:                       STRICT | RELEVANT-PATHS-ONLY
ISOLATED WORKSPACE (worktree path / branch name):
APPROVED SOURCE DIRECTORIES (explicit paths):
APPROVED TEST DIRECTORIES:
DATABASE OPERATIONS:                   NONE | EPHEMERAL-LOCAL-ONLY (describe)
DEPENDENCY OPERATIONS:                 NONE | (list package@version)
TEST EXECUTION:                        YES/NO (scope)
BUILD EXECUTION / OUTPUT DIR:          YES/NO (dir)
GIT — CREATE WORKTREE/BRANCH:          YES/NO
GIT — COMMIT (to isolated branch):     YES/NO
GIT — PUSH / OPEN PR:                  YES/NO
MERGE TO SHARED BRANCHES:              NO (separate authorisation)
DEPLOYMENT:                            NO (separate authorisation)
ROLLBACK AUTHORITY (name/role):
NAMED REVIEWER (!= implementer):
AUTHORISER NAME / ROLE:
SECOND APPROVER (if required for P0 scope):
SIGNATURE / ELECTRONIC APPROVAL REFERENCE:
APPROVAL TIMESTAMP (IST):
EXPIRY:
CONDITIONS AND RESTRICTIONS:
```

> **Enforcement Rules:** Permission to edit source never implies permission to commit, push, merge, or deploy. Authorisation lapses immediately if any bound SHA-256 changes beyond `DRIFT TOLERANCE` or upon expiry. The implementer cannot be the authoriser or the independent reviewer.
