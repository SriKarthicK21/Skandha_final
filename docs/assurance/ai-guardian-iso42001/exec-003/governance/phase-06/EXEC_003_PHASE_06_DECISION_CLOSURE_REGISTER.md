# SKANDA-AI-GUARDIAN-EXEC-003 — Decision Closure Register (Workstream C)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-P06-DEC-CLOSURE` |
| **Supersedes (Versioned Successor)** | [`governance/EXEC_003_DECISION_GOVERNANCE_REVIEW.md`](../EXEC_003_DECISION_GOVERNANCE_REVIEW.md) (`sha256: 75ac731b7b88af3635fd561297d64c116d39f09ab5971980815b14a7a9b9132e`) |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.6 (`directive v2.0`, §7) |
| **Timestamp (IST)** | `2026-12-03T09:12:00+05:30` |
| **Authoritative Decision Source** | [`exec-003/DECISIONS.md`](../../DECISIONS.md) (`DEC-001`–`DEC-006`) + Phase 0.5 Proposals (`DEC-007`–`DEC-008`) |
| **Status** | `0 / 8 APPROVED` — **All Decisions `PENDING_HUMAN_APPROVAL`** |

---

## 1. Decision Register Closure (`DEC-001`–`DEC-008`)

| ID | Description *(Authoritative Register + Proposals)* | Technical, Security & Business Impact | Required Approver Role(s) | Required Evidence | Current Status *(Approval Evidence)* | Conditions / Implications |
|---|---|---|---|---|---|---|
| **`DEC-001`** | **Programme Reconciliation (`SKD-AIG-EXEC-002` <-> `SKANDA-AI-GUARDIAN-EXEC-003`):** Supersede, Absorb *(Recommended)*, or Parallel Split | Prevents dual-branch conflicts across `server.ts`, `permissions.ts`, & migrations; covers `WP-R1-01..11` + ISO 42001 / WORM / `599`/`423` / `6/6` AI bypasses | Engineering Lead & Programme Owner (+ CISO concurrence) | `EXEC_003_PROGRAMME_CROSSWALK.md`, `AIG_EXEC002_BASELINE_AND_RECONCILIATION.md` | **`PENDING_HUMAN_APPROVAL`** *(None)* | **Blocks `WS-01A`.** Parallel split risks unresolvable merge collisions |
| **`DEC-002`** | **ISO/IEC 42001 Authoritative PG Persistence & UI Consolidation** | Eliminates `7` volatile RAM Maps, global `/suppliers`, unkeyed `localStorage`, and fake `'Grade A+'` scores | Engineering Lead, Product Owner & CISO | `EXEC_003_ROOT_CAUSE_ANALYSIS.md`, `revalidation_results.json` | **`PENDING_HUMAN_APPROVAL`** *(None)* | Gates `WS-02`/`WS-05`; zero ISO conformity claims permitted |
| **`DEC-003`** | **`CryptographicWormLedger` Durable PG Backing & KMS/HSM Custody** | Eliminates RAM-only `blocks[]` audit loss via append-only immutable PG table + KMS signing | CISO & Database Architect | `CryptographicWormLedger.ts:28`, `revalidation_results.json` | **`PENDING_HUMAN_APPROVAL`** *(None)* | Gates `WS-03`/`WS-05`; deferred `E4` out of `WS-01A` |
| **`DEC-004`** | **Unified AI Gateway Enforcement (`6/6` Backend Bypass Paths)** | Closes direct `@google/genai`/`fetch` DLP bypasses (`Mode P` `503` + `RESTRICTED` block + AST lint) | CISO & AI Security Lead | `ai_egress_lines.json`, `revalidation_results.json` | **`PENDING_HUMAN_APPROVAL`** *(None)* | Gates `WS-04` (`PRQ-04` mock/sandbox required) |
| **`DEC-005`** | **Testable Express App Separation (`createApp()` Export in `server.ts`)** | Decouples `createApp()` from `startServer()` (`server.ts:7439`), enabling unmocked **`E3`** `supertest` HTTP dispatch | Engineering Lead | `server.ts:7350-7439`, RCA §4 | **`PENDING_HUMAN_APPROVAL`** *(None)* | **Blocks `WS-01A` `E3` exit criteria.** Constrained to `WS-01A` isolated worktree |
| **`DEC-006`** | **Canonical Non-Colliding Migration Sequencing (`>= 018+`)** | Resolves `001`/`017`/`018` SQL numbering clashes and `021` global `event_id` PK collision | Database Architect & Engineering Lead | `baseline_capture.json`, `revalidation_results.json` | **`PENDING_HUMAN_APPROVAL`** *(None)* | Gates `WS-03` (`PRQ-01` PG required for `E4`) |
| **`DEC-007`** *(Proposal)* | **Protected Baseline Acceptance & WT Ownership / Isolated Worktree** | Binds `eaa2b34d`, `git status` SHA-256 `45bf361...`, manifest `56e478da...`, closure `b68b67e4...`; prohibits editing dirty WT; requires owner attestation for `WT_ONLY` / `MM` / `AUTH` paths + explicit resolution of `"22": "^0.0.0"` in `package.json` | Engineering Lead, CTO & Programme Owner | [`EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`](./EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md), `independent_git_manifest.sha256` | **`PENDING_HUMAN_APPROVAL`** *(Proposal; None)* | **Blocks `WS-01A`.** Worktree base cannot be selected cleanly until WT ownership attested |
| **`DEC-008`** *(Proposal)* | **`WS-01` Scope Split (`WS-01A` Runtime/Auth/RBAC vs `WS-01B` Production KMS)** | Unblocks fixing `7` high-impact runtime/auth/RBAC bugs (`599`/`423`/`db=null`/`ath`/RBAC) without waiting on `PRQ-04` live Key Vault / HSM | Engineering Lead & CISO | [`EXEC_003_PHASE_06_WS01A_SCOPE_VALIDATION.md`](./EXEC_003_PHASE_06_WS01A_SCOPE_VALIDATION.md) | **`PENDING_HUMAN_APPROVAL`** *(Proposal; None)* | **Blocks `WS-01A`.** Rejection keeps all `9` `WS-01` findings blocked until `PRQ-04` completes |

---

## 2. Explicit Sequence of Decisions Blocking `WS-01A` (Ordered Dependency Chain)

Before Phase 1A (`WS-01A`) may be authorised, decisions **must** execute in this strict sequence:
1. **CISO Resolution of Escalations `ESC-06-01` & `ESC-06-02`** (`server/authRoutes.ts`, `server/middleware/rbacMiddleware.ts`) + **Severity Baseline Confirmation** (`16 P0 / 14 P1 / 8 P2`, confirming `AIG-FND-009` = `P0 Critical`).
2. **Ownership Attestations (`EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`)** for `WS-01A` target files (`deviceRoutes.ts`, `policyRoutes.ts`, `telemetryRoutes.ts`, `deviceAuthMiddleware.ts`, `tokenService.ts`, `activationLock.ts`, `KeyProvider.ts`, `server.ts`, `package.json`, `rbacFrontend.ts`, `permissions.ts`).
3. **`DEC-001`** (`EXEC-002` <-> `EXEC-003` reconciliation) & **`DEC-007`** (Baseline Acceptance + Agreed Worktree Promotion Strategy / `"22": "^0.0.0"` disposition).
4. **Phase 0 Closure Acceptance** (`EXEC_003_PHASE_00_ACCEPTANCE_REVIEW.md` signed).
5. **`DEC-008`** (`WS-01A` / `WS-01B` scope split) & **`DEC-005`** (`createApp()` separation in `server.ts`).
6. **Phase 1A Implementation Authorisation Record** (completed & signed by Authoriser + Second Approver for P0 scope).
