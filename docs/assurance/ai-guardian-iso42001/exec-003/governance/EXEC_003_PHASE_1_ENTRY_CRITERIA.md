# SKANDA-AI-GUARDIAN-EXEC-003 — Phase 1 Entry Criteria & Dependency Review (Workstream F)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-P1-ENTRY` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §8) |
| **Timestamp (IST)** | `2026-12-02T20:04:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `KeyProvider.ts`, `tokenService.ts`, `deviceAuthMiddleware.ts:230-276`, `deviceRoutes.ts`, `policyRoutes.ts`, `telemetryRoutes.ts`, `src/utils/rbacFrontend.ts:426`, `server.ts:7439`, `EXEC_003_ROOT_CAUSE_ANALYSIS.md` |
| **Status** | `BLOCKED_PENDING_WT_GOVERNANCE_AND_HUMAN_DECISIONS` |
| **Limitations** | Read-only assessment; `WS-01A` / `WS-01B` split (`DEC-008`) requires human approval |
| **Pending Decisions** | `DEC-001`, `DEC-005`, `DEC-007`, `DEC-008` (`WS-01A`/`01B` split), `PRQ-02`, `PRQ-04`, Phase 0 Acceptance |

---

## 1. Evidence-Based `WS-01` Verification & `PRQ-04` Split Assessment (§8)

### VERIFIED FACTS
1. **`DEC-001`, `DEC-005`, `DEC-007` Status:** All three are **`PENDING_HUMAN_APPROVAL`**.
2. **`PRQ-04` External Key Vault / HSM Dependency Check Across All `9` `WS-01` Findings:**
   - **`AIG-FND-003` (`P0`):** `AzureKeyVaultCandidateProvider` (`KeyProvider.ts:216,233`) emits plaintext `akv-wrap:<hex>` — **requires live `@azure/keyvault-keys` / HSM integration (`PRQ-04`)** to reach production key security.
   - **`AIG-FND-004` (`P0`):** `LocalKeyProvider` (`tokenService.ts:32-64`) holds RAM ES256 keys and rejects `NODE_ENV=production` — **requires cloud KMS / HSM key custody + persisted JWKS (`PRQ-04`, `DEC-003`, `WS-03`)** for production multi-worker operation.
   - **`AIA-FND-007` (`P0`), `AIA-FND-008` (`P0`), `AIG-FND-005` (`P0`), `AIG-FND-006` (`P1`), `AIG-FND-007` *(backend half, `P0`)*, `AIG-FND-008` (`P0`), `AIG-FND-009` (`P0`):** Have **zero runtime dependency on external Key Vault / HSM hardware** (`PRQ-04`). Their confirmed Phase 0 root causes — uninvoked `authenticateDevice` factory (`599` hang), bare string `tenantId` passed to `ActivationLockGuard.assertUnlocked` + pre-auth global middleware ordering (`423` lockout), `deviceAuthMiddleware.ts:264-272` fail-open mock fallback when `getDb()` absent (`HTTP 200`), optional `payload.ath` & absent telemetry raw-body HMAC (`tokenService.ts:349`, `telemetryRoutes.ts`), missing admin `requirePermission` / `EMPLOYEE_MONITORING` lock / PII redaction (`deviceRoutes.ts:95-370`), and shared `[...canonicalPerms, ...roleDefaults]` spread (`src/utils/rbacFrontend.ts:426`) — can be fixed and verified deterministically at **`E3` (`supertest` real `createApp()` dispatch + ephemeral local SQLite)** using a strictly non-production test key provider (`NODE_ENV !== 'production'` fail-closed guard).
3. **Integration & Persistence Boundary Check (`DEC-005` & `WS-03`):**
   - **Mandatory `DEC-005` (`createApp()` separation in `server.ts`):** Without decoupling `createApp()` from `startServer()` at `server.ts:7439`, HTTP fixes remain capped at `E2` (`app.handle`) and cannot pass `>= E3` exit gates.
   - **Foundational `WS-03` DB Boundary:** Multi-worker PostgreSQL JTI replay persistence (`E4`) and durable `CryptographicWormLedger` (`AIA-FND-003`, `E4`) belong to **`WS-03`** (`PRQ-01`, `DEC-003`, `DEC-006`). `WS-01A` **must not** pull `WS-03` schema migrations or PostgreSQL changes into Phase 1A; instead, `WS-01A` enforces fail-closed `503` whenever DB/replay store is unavailable (`E3`), proves SQLite local-ephemeral atomic replay (`E2`/`E3`), and leaves distributed PG `E4` JTI replay verification explicitly carried forward to `WS-03` / `WS-01B`.

### Proposed Scope Split Decision — **`DEC-008` (`PROPOSAL`, `PENDING_HUMAN_APPROVAL`)**

Because `AIG-FND-003` and `AIG-FND-004` are blocked by `PRQ-04` (`MISSING`), `WS-01` **cannot execute end-to-end as a single atomic release** today without blocking the `7` runtime, auth, lockout, and RBAC fixes that restore API availability (`599`/`423`/`200 bypass`/`46-of-47` RBAC):
- **`WS-01A` (Proposed Phase 1 Scope — `7` Findings):** `AIA-FND-007 (P0)`, `AIA-FND-008 (P0)`, `AIG-FND-005 (P0)`, `AIG-FND-006 (P1)`, `AIG-FND-007` *(backend/auth transport `P0`)*, `AIG-FND-008 (P0)`, `AIG-FND-009 (P0)` + `DEC-005` (`createApp()` testability export in `server.ts`). Uses `LocalDevelopmentKmsProvider` / test-only key provider gated to refuse `NODE_ENV=production` cleanly, plus an explicit fail-closed `KeyProviderUnavailableError` guard if unconfigured production Vault is selected.
- **`WS-01B` (Deferred Production Key Management — `2` Findings, Gated on `PRQ-04` + `WS-03`):** `AIG-FND-003 (P0)` live Azure Key Vault / HSM DEK wrapping and `AIG-FND-004 (P0)` KMS-backed JWKS key rotation persistence.

---

## 2. Verifiable Phase 1 Entry Criteria Checklist (§8)

| # | Verifiable Entry Criterion | Evidence Source Required | Current Verified Status |
|---|---|---|---|
| **1** | Human acceptance of Phase 0 Closure Report recorded | Signed Section 4 in `EXEC_003_PHASE_00_ACCEPTANCE_REVIEW.md` & Section 13 of Closure Report (`b68b67e4...`) | **`NOT_MET`** (`PENDING`) |
| **2** | `DEC-001` (and `DEC-007` baseline/WT ownership protection + `DEC-005` `createApp()`) approved | Signed entries in `DECISIONS.md` / Decision Pack | **`NOT_MET`** (`PENDING_HUMAN_APPROVAL`) |
| **3** | Severity reconciliation has zero blocking items | `EXEC_003_SEVERITY_RECONCILIATION.md` (`0` missing/duplicate/unapproved downgrades; CISO sign-off on `AIG-FND-009` = `P0`) | **`CONDITIONAL_PASS`** *(non-blocking; `AIG-FND-009` CISO confirmation `PENDING`)* |
| **4** | Clean isolated workspace approach approved (`git worktree` from agreed non-dirty base) & `UNKNOWN` WT conflicts on `WS-01` paths resolved | `DEC-007` WT ownership resolution + verified clean worktree creation | **`NOT_MET`** (`BLOCKED_BY_REPOSITORY_GOVERNANCE`) |
| **5** | Required prerequisites available OR `WS-01A`/`WS-01B` scope split (`DEC-008`) approved | Signed `DEC-008` + `PRQ-02` isolated test-tenant helper path (no `data/` mutation) | **`NOT_MET`** (`DEC-008` `PENDING`, `PRQ-02` `PARTIAL`) |
| **6** | Test infrastructure for real **`E3`** HTTP dispatch available | Approved `DEC-005` scope + local `vitest` / `tsx` + `supertest` (installed/verified in isolated WT without touching prod DBs) | **`NOT_MET`** (`DEC-005` `PENDING`) |
| **7** | Independent Reviewer (`!=` Implementer) & Authoriser named and recorded | Completed Section E (`EXEC_003_PHASE_1_AUTHORISATION_PACKAGE.md`) | **`NOT_MET`** (fields blank) |
