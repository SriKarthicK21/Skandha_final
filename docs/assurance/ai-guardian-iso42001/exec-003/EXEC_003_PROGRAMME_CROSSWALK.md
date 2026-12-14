# SKANDA-AI-GUARDIAN-EXEC-003 — Programme Reconciliation & Crosswalk (`EXEC-002` <-> `EXEC-003`)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-CROSSWALK` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0 (`directive v2.0`, §5) |
| **Timestamp (IST)** | `2026-12-02T18:55:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **EXEC-002 State** | Stopped at `CHK-EXEC002-R0` (`PENDING_APPROVAL`); `scratch/skanda-aig-exec002` (`aig-exec-002-integration` @ `eaa2b34d`, clean working tree, `0` code edits merged) |
| **Proposal Reference** | `DEC-001` (`Option (b)`: Absorb `EXEC-002` `WP-R1-01..11` into `EXEC-003`) |

---

## 1. Source Register Count Reconciliation & Discrepancy Note (§5.4) (`[FACT]`)

- **Expected per Directive Header:** `38` findings (`15 P0 / 15 P1 / 8 P2`).
- **Observed in Authoritative Machine-Readable Register (`docs/assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv`, `38` rows):**
  - **`16` `P0 Critical`**: `10` `AIG-FND` (`001, 002, 003, 004, 005, 007, 008, 009, 010, 011`) + `6` `AIA-FND` (`001, 002, 003, 007, 008, 009`)
  - **`14` `P1 High`**: `9` `AIG-FND` (`006, 012, 013, 014, 016, 017, 018, 019, 020`) + `5` `AIA-FND` (`004, 010, 011, 012, 013`)
  - **`8` `P2 Medium`**: `5` `AIG-FND` (`015, 021, 022, 023, 024`) + `3` `AIA-FND` (`005, 006, 014`)
- **Rule §5.4 Outcome:** `DEFECT_AND_RISK_REGISTER.md` narrative summary undercounted `AIG-FND` P0s as `9` instead of `10` (`AIG-FND-009` was marked `P0 Critical` in the CSV but grouped as High in narrative count). Per §5.4 (**"If the source register differs, the register wins"**), this programme tracks **`38` findings: `16 P0 / 14 P1 / 8 P2`**.

---

## 2. Full `38`-Finding Crosswalk (`[FACT]`)

*(Where `HEAD = absent` and `EXEC-002 Worktree = absent`, AI Guardian source code exists strictly uncommitted in the main working tree (`WT_ONLY`) and has `PENDING_OWNER_CONFIRMATION` in `EXEC-002`; critical SHA-256 hashes recorded in `exec-003/manifests/baseline.sha256` & `prior_programmes_sha256.json`.)*

| Finding ID | Related ID | Sev (`CSV`) | `EXEC-002` P0 Group & WP | `EXEC-002` Status | Remediation Code Location & State (`HEAD` / `Main WT` / `EXEC-002 WT`) |
|---|---|---|---|---|---|
| `AIG-FND-001` | — | `P0 Critical` | `P0-01` / `WP-R1-01` | `OPEN` | Uncommitted `WT_ONLY` (`extension/**`, `server/services/aiGuardian/**`, `server/routes/{device,telemetry,policy}Routes.ts`); `0` code in `HEAD` or `EXEC-002` worktree |
| `AIG-FND-002` | `AIA-FND-012` | `P0 Critical` | `P0-01` / `WP-R1-02` | `BLOCKED` *(needs PG / `PRQ-04`)* | Proposed `018`–`021` `WT_ONLY` (`018` `7b9f8e96...`, `019` `fd1ba01f...`, `020` `b075779a...`, `021` `e676bf43...`); `0` migrations in `HEAD` or `EXEC-002` worktree |
| `AIG-FND-003` | — | `P0 Critical` | `P0-02` / `WP-R1-03` | `BLOCKED` *(needs Vault SDK)* | Uncommitted `WT_ONLY` `server/services/aiGuardian/crypto/KeyProvider.ts` (`akv-wrap:hex`); none in `EXEC-002` worktree |
| `AIG-FND-004` | — | `P0 Critical` | `P0-02` / `WP-R1-04` | `OPEN` | Uncommitted `WT_ONLY` `server/services/aiGuardian/device/tokenService.ts` (`LocalKeyProvider` RAM); none in `EXEC-002` worktree |
| `AIG-FND-005` | `AIA-FND-007` | `P0 Critical` | `P0-03` / `WP-R1-05` | `OPEN` | Uncommitted `WT_ONLY` `server/middleware/deviceAuthMiddleware.ts:263` (`Memory/mock fallback`); none in `EXEC-002` worktree |
| `AIG-FND-006` | — | `P1 High` *(in `P0-03`)* | `P0-03` / `WP-R1-06` | `OPEN` | Uncommitted `WT_ONLY` `tokenService.ts:349` (optional `ath`), `telemetryRoutes.ts` (no HMAC); none in `EXEC-002` worktree |
| `AIG-FND-007` | `AIA-FND-007`, `008` | `P0 Critical` | `P0-03` / `WP-R1-07` | `OPEN` | Tracked diff `server.ts` (`WT`) + `WT_ONLY` `extension/lib/*/client.ts` & `deviceRoutes.ts`; none in `EXEC-002` worktree |
| `AIG-FND-008` | `AIA-FND-008` | `P0 Critical` | `P0-04` / `WP-R1-08` | `OPEN` | Uncommitted `WT_ONLY` `deviceRoutes.ts:251-370` (no `requirePermission`); none in `EXEC-002` worktree |
| `AIG-FND-009` | — | `P0 Critical` *(in `P0-04`)* | `P0-04` / `WP-R1-09` | `OPEN` | Uncommitted WT regression in shared `src/utils/rbacFrontend.ts:426` (`HEAD` passes `47/47`, WT fails `46/47`; `EXEC-002` clean `HEAD`) |
| `AIG-FND-010` | `AIA-FND-004` | `P0 Critical` | `P0-05` / `WP-R1-10` | `OPEN` | Uncommitted `WT_ONLY` `extension/entrypoints/{background,content}.ts`; none in `EXEC-002` worktree |
| `AIG-FND-011` | — | `P0 Critical` | `P0-05` / `WP-R1-11` | `OPEN` | Uncommitted `WT_ONLY` `extension/lib/detectors.ts` (no Verhoeff/Luhn); none in `EXEC-002` worktree |
| `AIG-FND-012` | — | `P1 High` | Unmapped R3/R5 | Not in R1 P0 (`OPEN`) | `extension/wxt.config.ts` (`WT_ONLY`); zero MV3 `webRequest` interception |
| `AIG-FND-013` | — | `P1 High` | Unmapped R3 | Not in R1 P0 (`OPEN`) | `extension/entrypoints/background.ts` vs `lib/telemetry/outbox.ts` (`WT_ONLY`) |
| `AIG-FND-014` | — | `P1 High` | Unmapped R3 | Not in R1 P0 (`OPEN`) | `extension/lib/documents.ts`, `detectors.ts` (`WT_ONLY`) |
| `AIG-FND-015` | — | `P2 Medium` | Deferred R4 | `DEFERRED_TO_R4` | `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx` (`WT` diff gates mock rows behind `?demo=1` / `skanda_demo_tools=true`; SSR confirmed) |
| `AIG-FND-016` | — | `P1 High` | Unmapped R4 | Not in R1 P0 (`OPEN`) | `server/middleware/telemetryValidationMiddleware.ts` (`WT_ONLY`) |
| `AIG-FND-017` | — | `P1 High` | Unmapped R4 | Not in R1 P0 (`OPEN`) | `server/routes/policyRoutes.ts` (`WT_ONLY`) — read/ack only |
| `AIG-FND-018` | `AIA-FND-013` | `P1 High` | Unmapped R4 | Not in R1 P0 (`OPEN`) | `server/services/aiGuardian/telemetry/ingestionService.ts` (`WT_ONLY`) |
| `AIG-FND-019` | — | `P1 High` | Unmapped R4 | Not in R1 P0 (`OPEN`) | `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts` (`WT_ONLY` stub) |
| `AIG-FND-020` | — | `P1 High` | Unmapped R5 | Not in R1 P0 (`OPEN`) | `tests/ai-guardian/*.test.ts` (stale `EXPECTED_AUTH_DB_HASH` + loopback `EACCES`) |
| `AIG-FND-021` | `AIA-FND-004` | `P2 Medium` | Unmapped R3 | Not in R1 P0 (`OPEN`) | `extension/lib/adapters/*.ts` (`WT_ONLY`) |
| `AIG-FND-022` | — | `P2 Medium` | Unmapped R3 | Not in R1 P0 (`OPEN`) | `extension/lib/privacy/dataClasses.ts` vs `server/.../telemetry/types.ts` (`WT_ONLY`) |
| `AIG-FND-023` | `AIA-FND-009` | `P2 Medium` | Unmapped R4 | Not in R1 P0 (`OPEN`) | Platform AI gateway / AIG disconnect |
| `AIG-FND-024` | — | `P2 Medium` | Unmapped R5 | Not in R1 P0 (`OPEN`) | Operational telemetry/SLOs/runbooks absent (`0` files) |
| `AIA-FND-001` | — | `P0 Critical` | **Outside EXEC-002** | N/A | `server/iso42001Routes.ts` (RAM `Map`s + global `/suppliers`), `src/services/iso42001Service.ts` (`localStorage`) — `0` DB tables in `HEAD` or `WT` |
| `AIA-FND-002` | — | `P0 Critical` | **Outside EXEC-002** | N/A | `server/iso42001Routes.ts:741,767` (`POST /ai-sia` omitted `approvedBy` bypass) — present in `HEAD`/`WT` |
| `AIA-FND-003` | — | `P0 Critical` | **Outside EXEC-002** | N/A | `server/services/CryptographicWormLedger.ts:28` (RAM array `blocks[]`) — present in `HEAD`/`WT` |
| `AIA-FND-004` | `AIG-FND-021` | `P1 High` | Overlaps R3 (`AIG-FND-010/021`) | N/A | `extension/lib/adapters/{chatgpt,claude,gemini}.ts` (`InputEvent` in `contenteditable` `writeBackText`) — `WT_ONLY` |
| `AIA-FND-005` | `AIG-FND-021` | `P2 Medium` | Overlaps R3 | N/A | `extension/lib/registry/platforms.ts` vs `adapters/index.ts` (`DeepSeek` omitted) — `WT_ONLY` |
| `AIA-FND-006` | — | `P2 Medium` | Unmapped | N/A | `server/services/aiGuardian/policy/compiler.ts:64` (`WT_ONLY`) — `.name` crash |
| `AIA-FND-007` | `AIG-FND-005`, `007` | `P0 Critical` | Amplifies `P0-03` | N/A | `server/routes/policyRoutes.ts:102,162,201,235` & `telemetryRoutes.ts:89` (`WT_ONLY` uninvoked `authenticateDevice`) |
| `AIA-FND-008` | `AIG-FND-007`, `008` | `P0 Critical` | Amplifies `P0-03`/`04` | N/A | `server/routes/deviceRoutes.ts:51` (`WT_ONLY` string `tenantId` passed to `ActivationLockGuard.assertUnlocked`) |
| `AIA-FND-009` | — | `P0 Critical` | **Outside EXEC-002** | N/A | `server.ts`, `geminiAiChatRoutes.ts`, `complianceNewsTickerRoutes.ts`, `meetingAiScopeRoutes.ts`, `policyGenerationRoutes.ts`, `PolicyDocxGenerator.ts` (all bypass `ProviderRouter`/`OutboundDataProtection`) |
| `AIA-FND-010` | — | `P1 High` | **Outside EXEC-002** | N/A | `server/iso42001Routes.ts:679` (`PUT /ai-systems/:id` `{ ...current[index], ...req.body }` overwrites `id`) |
| `AIA-FND-011` | — | `P1 High` | **Outside EXEC-002** | N/A | `ISO42001EnterpriseHub.tsx`, `ExtendedMasterData`, `iso42001Service.ts`, `ISO42001*Module` (split-brain + fake `'Grade A+'` + ARIA/keyboard gaps) |
| `AIA-FND-012` | `AIG-FND-002` | `P1 High` | Overlaps `P0-01` / `WP-R1-02` | N/A | Repo migration sequence `001`, `017`, `018` collisions + `021` global `event_id` PK |
| `AIA-FND-013` | `AIG-FND-018` | `P1 High` | **Outside EXEC-002** | N/A | `server/iso42001Routes.ts` disconnected from `CapaLifecycleEngine`/`ContinuousComplianceEngine`/`ConfigurableRiskEngine`; `7/10` RAI static |
| `AIA-FND-014` | — | `P2 Medium` | **Outside EXEC-002** | N/A | `server/services/onboarding/questionnaire/packs/framework/iso42001Pack.ts` (`DRAFT`, `CANDIDATE_MAPPING_UNVERIFIED`, cites `B.7.2`/`B.9.3`) |
