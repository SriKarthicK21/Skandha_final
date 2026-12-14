# SKANDA-AI-GUARDIAN-EXEC-003 — `WS-01A` Scope Validation & Ownership Conflict Matrix (Workstream E)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P06-WS01A-VAL` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.6 (`directive v2.0`, §9) |
| **Timestamp (IST)** | `2026-12-03T09:15:00+05:30` |
| **Findings Validated (`7` + `DEC-005`)** | `AIA-FND-007 (P0)`, `AIA-FND-008 (P0)`, `AIG-FND-005 (P0)`, `AIG-FND-006 (P1)`, `AIG-FND-007` *(backend half `P0`)*, `AIG-FND-008 (P0)`, `AIG-FND-009 (P0)` |
| **Conflict Matrix Gate Outcome** | **`BLOCKED`** *(all `WS-01A` target files currently `SHARED_OWNERSHIP` or `HUMAN_CONFIRMATION_REQUIRED`; `rbacMiddleware.ts` `UNKNOWN_OWNERSHIP`)* |

---

## 1. Per-Finding Technical Validation & Dependency Table (`7` Findings + `DEC-005`)

*(Effective planning severities confirmed in `EXEC_003_SEVERITY_RECONCILIATION.md` — `6 P0 / 1 P1`.)*

| Finding ID (Sev) | Target File(s) Change Would Modify | Source Ownership Status | Deps & `DEC-005` Needed? | Min Security Acceptance Criteria (`Min E-Level`) & Required Tests | PRQ / Conflicts / Sequencing / Rollback |
|---|---|---|---|---|---|
| **`AIA-FND-007`** (`P0`) | `server/routes/policyRoutes.ts` (`L102,162,201,235`), `server/routes/telemetryRoutes.ts` (`L89`), `server/middleware/deviceAuthMiddleware.ts` *(factory type guard)* | `SHARED_OWNERSHIP` (`OWN-WT-21`), `HUMAN_CONFIRMATION_REQUIRED` (`OWN-WT-03`) | Needs **`DEC-005`** for `E3` (`server.ts` dispatch) | `0` request timeouts; `policy`/`telemetry` invoke `authenticateDevice(getActiveDb)` & return `401` in `<50ms` unauth (`>=E3`, `T-AUTH-HANG-E3`) | `PRQ-02` ephemeral DB; Seq #1 (unblocks routes); Rollback: revert commit |
| **`AIA-FND-008`** (`P0`) | `server/routes/deviceRoutes.ts` (`L43-86,199`), `server/services/aiGuardian/activationLock.ts` *(optional runtime type check)* | `SHARED_OWNERSHIP` (`OWN-WT-21`), `HUMAN_CONFIRMATION_REQUIRED` (`OWN-WT-05`) | Needs **`DEC-005`** for `E3`; co-sequenced with `AIA-FND-007` | Auth executes BEFORE `requireAigCapability`; passes `{ tenantId, environment }` `ActivationScope`; unlocked passes auth gate, locked gets `423` with real `tenantId` (`>=E3`, `T-LOCK-SCOPE-E3`) | `PRQ-02`; Seq #2; Rollback: lock capability + revert commit |
| **`AIG-FND-005`** (`P0`) | `server/middleware/deviceAuthMiddleware.ts` (`L263`), `server/services/aiGuardian/device/tokenService.ts` (`L367-391`) | `HUMAN_CONFIRMATION_REQUIRED` (`OWN-WT-03`, `OWN-WT-05`) | Needs **`DEC-005`** (`E3`); multi-worker PG JTI replay `E4` deferred to `WS-03` | `getDb() === null` / replay store unavailable returns fail-closed **`503`** (`0` `200 bypassed:true`); local SQLite atomic JTI replay rejects reuse (`>=E3` in `WS-01A`, `T-AUTH-FAILCLOSED-E3`) | `PRQ-02`; Seq #3; Rollback: revert + keep routes `423` locked |
| **`AIG-FND-006`** (`P1`) | `server/services/aiGuardian/device/tokenService.ts` (`L349-354`), `server/routes/telemetryRoutes.ts` (`L1-101`), `server/middleware/telemetryValidationMiddleware.ts` | `HUMAN_CONFIRMATION_REQUIRED` (`OWN-WT-04`, `OWN-WT-05`), `SHARED_OWNERSHIP` (`OWN-WT-21`) | Depends on `AIG-FND-005`; **`DEC-005`** (`E3`) | Mandatory DPoP `ath` SHA-256 binding matching access token (`401` on omit/mismatch); telemetry POST verifies raw-body SHA-256 HMAC (`>=E3`, `T-DPOP-ATH-E3`, `T-TEL-HMAC-E3`) | `PRQ-02`; Seq #4; Rollback: revert commit |
| **`AIG-FND-007`** *(Backend half `P0`; Ext client `WS-06`)* | `server/routes/{device,policy,telemetry}Routes.ts`, `server/middleware/deviceAuthMiddleware.ts` | `SHARED_OWNERSHIP` (`OWN-WT-21`), `HUMAN_CONFIRMATION_REQUIRED` (`OWN-WT-03`) | Depends on `AIA-007/008`, `AIG-005/006`, **`DEC-005`** | Unmocked `E3` server enrol -> policy fetch -> telemetry POST cycle succeeds with valid DPoP (`>=E3` backend; Chromium MV3 client stays `WS-06`, `T-INT-E3-01`) | `PRQ-02`; Seq #5; Note: **cannot close overall `AIG-FND-007` until `WS-06` (`E5`) finishes** |
| **`AIG-FND-008`** (`P0`) | `server/routes/deviceRoutes.ts` (`L95-140,251-370`), `server/rbac/permissions.ts` *(if capability perm missing)*; calls `server/middleware/rbacMiddleware.ts` | `SHARED_OWNERSHIP` (`OWN-WT-21`), `HUMAN_CONFIRMATION_REQUIRED` (RBAC), **`UNKNOWN_OWNERSHIP`** (`rbacMiddleware.ts`) | Depends on `AIG-009` + **`OWN-AUTH-03` resolution**, `DEC-005` | Admin device endpoints enforce `requirePermission()` + `EMPLOYEE_MONITORING` ActivationLock (`423`) + anonymised/RBAC-scoped `user_id` (`403` unpriv, `>=E3`, `T-RBAC-DEV-E3`) | **Blocked by `OWN-AUTH-03` (`ESC-06-02`)**; Seq #6 |
| **`AIG-FND-009`** (`P0`) | `src/utils/rbacFrontend.ts` (`L416-432`) *(remove additive `roleDefaults` spread when canonical `serverPermissions` present)* | `HUMAN_CONFIRMATION_REQUIRED` (`OWN-RBAC-01`) | **Independent of `DEC-005`** (`E2`/`E1` suite); parity verified with backend RBAC | `npx tsx tests/rbac-authorization.test.ts` exits `0` (`47/47` pass); verbatim server perms enforced (`>=E2`/`E3`, `T-RBAC-FE-BE`) | Standalone; Seq #0 (zero `DEC-005` dep); Rollback: revert commit |
| **`DEC-005`** *(Dep)* | `server.ts` (`createApp()` export + `startServer()` entry guard `L7439`) | `SHARED_OWNERSHIP` (`OWN-MIX-01`) | Required by all `E3` server tests (`6` findings above) | Importing `server.ts` exports `createApp()` cleanly without binding TCP port or launching schedulers (`>=E3`) | Blocked by `OWN-MIX-01` & `ESC-06-01` (`server.ts:161-162`!) |

---

## 2. Call Graph, Registration Chain & `WS-01A` / `WS-01B` Boundary (§9.3, §9.5, §9.6)

- **Registration & Execution Chain (`[VERIFIED FACT]`):**
  `server.ts` (`createApp()` -> global `resolveApiAuthPolicy` gate `L176-189`)
  -> `/api/v1/ai-guardian/device` (`deviceRouter`, `L392`) -> `requireAigCapability('EXTERNAL_INTEGRATIONS')` (`L83`, currently calls `ActivationLockGuard.assertUnlocked(string)` **before** auth -> **`423`**!) -> per-route `authenticateDevice(getActiveDb)` (`L199` onward; admin routes `L95-140,251-370` skip both RBAC `requirePermission` & `EMPLOYEE_MONITORING` lock!).
  -> `/api/v1/ai-guardian/policy` (`policyRouter`, `L398`) & `/api/v1/ai-guardian/telemetry` (`telemetryRouter`, `L395`) -> pass uninvoked `authenticateDevice` (`policyRoutes:102,162,201,235`; `telemetryRoutes:89`) -> **`599` hang** -> downstream `DeviceTokenService.verifyDPoPProof()` (`tokenService.ts:349-391`) -> optional `ath`, silent `memoryReplayCache`, & `deviceAuthMiddleware.ts:264` `db === null` bypass!
  -> `rbacMiddleware.ts` (`requirePermission`) & `rbacFrontend.ts` (`getEffectivePermissions`, independent frontend helper).
- **Decoupling (`DEC-005`) Independence:** `AIG-FND-009` (`src/utils/rbacFrontend.ts`) and pure unit/contract fixes inside `tokenService.ts`/`activationLock.ts`/`deviceAuthMiddleware.ts` can be authored independently of `DEC-005`, **but all `6` backend API findings (`AIA-007/008`, `AIG-005/006/007/008`) require `DEC-005` to execute `>= E3` verification**.
- **`WS-01A` / `WS-01B` Crypto Boundary (`KeyProvider.ts`):** `WS-01A` makes **zero production key-vault changes** and requires **zero `PRQ-04` live Key Vault / HSM access**. Any `KeyProvider.ts` interaction inside `WS-01A` is strictly limited to ensuring runtime/test paths fail closed on unconfigured production Vault/local keys without silently calling `akv-wrap:` plaintext stubs; full `@azure/keyvault-keys` (`AIG-FND-003`) & KMS-backed JWKS custody (`AIG-FND-004`) stay deferred to **`WS-01B`** (`PRQ-04` + `WS-03`).
- **Non-Separable Scope Caveats (§9.7):**
  1. `AIG-FND-007` cannot be marked `VERIFIED_RESOLVED` at `E5` in `WS-01A` alone — `WS-01A` closes only the backend transport/auth side at `>= E3`; extension client alignment stays in `WS-06`.
  2. `AIG-FND-005` distributed multi-worker PostgreSQL JTI replay (`E4`) requires `WS-03` schema migrations (`PRQ-01`); `WS-01A` verifies fail-closed `503` + local ephemeral SQLite atomic replay (`E3`).

---

## 3. `WS-01A` Ownership Conflict Matrix (§9.4)

> **Rule (§9.4):** *Any target file that is `SHARED_OWNERSHIP`, `UNKNOWN_OWNERSHIP` or `HUMAN_CONFIRMATION_REQUIRED` blocks the findings that depend on it.*

| Target File | File ID | Current Ownership Status | Findings Blocked (`WS-01A`) | Conflict Resolution Needed |
|---|---|---|---|---|
| `server.ts` | `OWN-MIX-01` | **`SHARED_OWNERSHIP`** | `AIA-007`, `AIA-008`, `AIG-005`, `AIG-006`, `AIG-007`, `AIG-008` (`DEC-005` `E3`) | Separate `createApp()` + AIG mounts; resolve `ESC-06-01` `L161-162` |
| `server/routes/deviceRoutes.ts` | `OWN-WT-21` | **`SHARED_OWNERSHIP`** *(dir shared w/ Onboarding V2)* | `AIA-FND-008`, `AIG-FND-007`, `AIG-FND-008` | Attest & promote AIG routes only (`OWN-WT-21`) |
| `server/routes/policyRoutes.ts` | `OWN-WT-21` | **`SHARED_OWNERSHIP`** | `AIA-FND-007`, `AIG-FND-007` | Attest & promote AIG routes only |
| `server/routes/telemetryRoutes.ts` | `OWN-WT-21` | **`SHARED_OWNERSHIP`** | `AIA-FND-007`, `AIG-FND-006`, `AIG-FND-007` | Attest & promote AIG routes only |
| `server/middleware/deviceAuthMiddleware.ts` | `OWN-WT-03` | **`HUMAN_CONFIRMATION_REQUIRED`** | `AIA-FND-007`, `AIG-FND-005`, `AIG-FND-007` | Owner confirmation + `PROMOTE_TO_ISOLATED_BRANCH_BY_PATCH` |
| `server/services/aiGuardian/device/tokenService.ts` | `OWN-WT-05` | **`HUMAN_CONFIRMATION_REQUIRED`** | `AIG-FND-005`, `AIG-FND-006`, `AIG-FND-007` | Owner confirmation |
| `server/services/aiGuardian/activationLock.ts` | `OWN-WT-05` | **`HUMAN_CONFIRMATION_REQUIRED`** | `AIA-FND-008`, `AIG-FND-008` | Owner confirmation |
| `server/middleware/rbacMiddleware.ts` | `OWN-AUTH-03` | **`UNKNOWN_OWNERSHIP`** *(Escalated `ESC-06-02`)* | **`AIG-FND-008`** *(calls `requirePermission`)* | **CISO review (`ESC-06-02`) + owner attestation** |
| `src/utils/rbacFrontend.ts` | `OWN-RBAC-01` | **`HUMAN_CONFIRMATION_REQUIRED`** | **`AIG-FND-009`** | Owner confirmation |
| `package.json` | `OWN-MIX-02` | **`SHARED_OWNERSHIP`** | All (`npm ci` base inside worktree) | Exclude `"22": "^0.0.0"`; lock approved base (`HEAD`) |

**Result:** Every `WS-01A` target file is currently `BLOCKED` by ownership/escalation status -> triggers **`BLOCKED_BY_REPOSITORY_GOVERNANCE`** (`ESC-06-01/02`) and **`BLOCKED_BY_UNKNOWN_FILE_OWNERSHIP`** (§12.2 / §12.3).
