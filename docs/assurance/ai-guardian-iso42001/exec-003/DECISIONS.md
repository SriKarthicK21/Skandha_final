# SKANDA-AI-GUARDIAN-EXEC-003 — Architecture & Programme Decisions Register

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-DECISIONS` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`) |
| **Timestamp (IST)** | `2026-12-02T18:55:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status** | **`OPEN — ALL DECISIONS AWAIT HUMAN SIGN-OFF`** |

---

## `DEC-001` — Programme Reconciliation Between `SKD-AIG-EXEC-002` and `SKANDA-AI-GUARDIAN-EXEC-003` *(STOP GATE)*

- **Context (`[FACT]`):** `SKD-AIG-EXEC-002` stopped cleanly at Checkpoint `R0` (`PENDING_APPROVAL`) with `scratch/skanda-aig-exec002` checked out on `aig-exec-002-integration` at `HEAD eaa2b34d`, covering the `11` carried P0 findings (`AIG-FND-001`..`011`) across `WP-R1-01`..`WP-R1-11` (`ADR-AIG-001`..`005`). Subsequently, `SKANDA-AI-ASSURANCE-001` expanded the scope across **both** AI Guardian (`24` `AIG-FND`) and ISO/IEC 42001 / Platform (`14` `AIA-FND`), uncovering live route hangs (`AIA-FND-007`), pre-auth `423` type mismatches (`AIA-FND-008`), multi-route AI gateway bypasses (`AIA-FND-009` + 5 sibling server paths), RAM-only ISO/IEC 42001 + WORM storage (`AIA-FND-001`/`003`), and AI-SIA SoD bypass (`AIA-FND-002`).
- **Options:**
  - **Option (a) Supersede `EXEC-002`:** Close `EXEC-002` at `R0` and execute all `38` findings under `EXEC-003` (`WS-01`..`WS-08`).
  - **Option (b) `RECOMMENDED` — Absorb `EXEC-002` Work Packages into `EXEC-003`:** Preserve `EXEC-002`'s verified `R0` worktree (`aig-exec-002-integration`), promotion register, and `ADR-AIG-001`..`005` foundations inside `EXEC-003` workstreams `WS-01`..`WS-08`, unified under a single dependency chain and single gate authority (adding ISO 42001, `CryptographicWormLedger`, all 6 AI egress bypasses, and `AIA-FND-007`/`008`). Avoids merge conflicts on shared `server.ts`, `permissions.ts`, and migration numbering.
  - **Option (c) Parallel Split:** Run `EXEC-002` solely on AI Guardian and `EXEC-003` on ISO 42001/gateway — **high risk of conflicting edits** on `server.ts`, migrations `018+`, RBAC (`src/utils/rbacFrontend.ts`), and `CryptographicWormLedger`.
- **Recommendation (`[RECOMMENDATION]`):** Approve **Option (b)** plus `EXEC-002 PRQ-01` WT promotion confirmation. **Implementation remains `BLOCKED_BY_REPOSITORY_STATE` until signed below.**
- **Decision:** `[ ] Option (a)` / `[ ] Option (b) Recommended` / `[ ] Option (c)` · **Approver & Date:** `____________________`

---

## Supporting Technical & Architectural Decisions Required Before Remediation (`DEC-002`..`DEC-006`)

| ID | Decision Topic | Options (`[RECOMMENDATION]` Indicated) | Blocks Workstream(s) |
|---|---|---|---|
| **`DEC-002`** | **ISO/IEC 42001 Authoritative Persistence & UI Reconciliation** | Promote relational PostgreSQL schema (`ENABLE + FORCE ROW LEVEL SECURITY`, `withTenantScope()`) for all AIMS entities; retire browser `'skanda_iso42001_*'` `localStorage` & split-brain `'Grade A+'` defaults; decide fate of 4 orphaned `ISO42001*Module` files (`consolidate into ISO42001EnterpriseHub` recommended). | `WS-02`, `WS-03`, `WS-07` |
| **`DEC-003`** | **`CryptographicWormLedger` Durable Backing & Signing Key Custody** | Replace RAM `blocks: WormBlock[]` with append-only PostgreSQL + hash-chained table (and optional WORM object store) backed by cloud KMS / HSM key signing (`PRQ-05`/Vault SDK) rather than process-memory ECDSA keys. | `WS-03`, `WS-05` |
| **`DEC-004`** | **Unified AI Gateway Enforcement Pattern Across All `6` Live Egress Paths** | Mandate that `server.ts`, `geminiAiChatRoutes.ts`, `complianceNewsTickerRoutes.ts`, `meetingAiScopeRoutes.ts`, `policyGenerationRoutes.ts`, and `PolicyDocxGenerator.ts` route exclusively through `ProviderRouter` + `OutboundDataProtection` (`Mode P` fail-closed default) with zero direct `GoogleGenAI`/`fetch` calls. | `WS-04` |
| **`DEC-005`** | **Testable Express App Separation (`E3` Enablement)** | Refactor `server.ts` cleanly into `createApp()` (exported for `supertest` `E3` dispatch) decoupled from `server.listen()` startup/schedulers (`E3` currently impossible per `O-23`). | `WS-01`, `WS-08` |
| **`DEC-006`** | **Canonical Non-Colliding Migration Sequencing Strategy** | Re-number uncommitted `docs/ai-guardian/proposed-migrations/018..021` (currently colliding on `018` with onboarding and trailing uncommitted `013`–`017`) plus new ISO 42001 / WORM DDL into canonical sequential `server/db/migrations/` IDs (`>= 018+` coordinated across branches) without altering any committed/applied migration. | `WS-03` |
