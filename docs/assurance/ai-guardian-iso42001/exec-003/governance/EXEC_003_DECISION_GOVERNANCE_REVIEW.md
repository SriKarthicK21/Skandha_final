# SKANDA-AI-GUARDIAN-EXEC-003 — Decision Register Governance Review & Working-Tree Ownership Map (Workstream B)

| Control Field | Value |
|---|---|
| **Document ID** | `EXEC-003-GOV-DECISIONS` |
| **Programme** | `SKANDA-AI-GUARDIAN-EXEC-003` — Phase 0.5 (`directive v2.0`, §5) |
| **Timestamp (IST)** | `2026-12-02T20:01:00+05:30` |
| **Branch / `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Status Listing SHA-256** | `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries) |
| **Closure Report SHA-256** | `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)* |
| **Evidence References** | `exec-003/DECISIONS.md` (`f8df586f...`), `EXEC_003_PHASE_00_CLOSURE_VERIFICATION.md`, `independent_git_manifest.sha256` (`56e478da...`) |
| **Status** | `PENDING_HUMAN_APPROVAL` (`0 / 8` decisions approved) |
| **Limitations** | Read-only audit; the agent approves nothing |
| **Pending Decisions** | `DEC-001`..`DEC-006` (`DECISIONS.md`) + `DEC-007` (Proposed Baseline Acceptance & WT Protection) + `DEC-008` (Proposed `WS-01A`/`WS-01B` Scope Split) |

---

## 1. Decision Register Governance Review (`DEC-001`–`DEC-006`, Authoritative Definitions Preserved)

*Note on Directive Alignment (`[VERIFIED FACT]`):* `exec-003/DECISIONS.md` defines **`DEC-001`** as Programme Reconciliation (`EXEC-002` <-> `EXEC-003`) rather than "baseline acceptance". Per §5, the register's own definitions are preserved verbatim below, and the unaddressed baseline-acceptance / protected-WT governance decision is drafted separately as proposed **`DEC-007`** in Section 2, alongside **`DEC-008`** (`WS-01A`/`WS-01B` scope split per §8).

### `DEC-001` — Programme Reconciliation Between `SKD-AIG-EXEC-002` and `SKANDA-AI-GUARDIAN-EXEC-003` *(STOP GATE)*
- **1. Statement:** Reconcile `SKD-AIG-EXEC-002` (stopped cleanly at `CHK-EXEC002-R0` covering `WP-R1-01..11`) with expanded `EXEC-003` (`WS-01`..`WS-08`, `38` findings); Option (a) Supersede `EXEC-002`, Option (b) *(Recommended)* Absorb `EXEC-002` work packages/ADRs into `EXEC-003`, Option (c) Parallel Split.
- **2. Business Justification:** Prevents conflicting edits across two concurrent remediation tracks sharing `server.ts`, `permissions.ts`, and migrations.
- **3. Technical Impact:** Unifies `WP-R1-01..11` with `AIA-FND-001..014` inside a single dependency graph and clean worktree sequence.
- **4. Security Impact:** Closes gap where `EXEC-002` excluded `AIA-FND-007`/`008` (`599`/`423`), `AIA-FND-009` (`6/6` AI bypasses), `CryptographicWormLedger` RAM persistence, and ISO 42001 SoD bypass.
- **5. Repository Impact:** Governs fate of `scratch/skanda-aig-exec002` (`aig-exec-002-integration` @ `eaa2b34d`) and promotion of `WT_ONLY` AI Guardian files.
- **6. Required Approver:** Engineering Lead & Programme Owner (with CISO concurrence).
- **7. Required Evidence:** `EXEC_003_PROGRAMME_CROSSWALK.md`, `AIG_EXEC002_BASELINE_AND_RECONCILIATION.md`.
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Zero implementation commits or worktree promotions until signed.
- **10. Conditions & Limitations:** Selecting Option (c) creates unacceptable merge conflict risk on `server.ts` and `rbacFrontend.ts`.
- **11. Approval Evidence:** None recorded (`Approver & Date` blank in `DECISIONS.md:21`).

### `DEC-002` — ISO/IEC 42001 Authoritative Persistence & UI Reconciliation
- **1. Statement:** Migrate AIMS entities from `7` RAM Maps/global `/suppliers`/unkeyed `localStorage` to PostgreSQL (`FORCE RLS`, `withTenantScope`) and consolidate `4` orphaned `ISO42001*Module` components into `ISO42001EnterpriseHub`.
- **2. Business Justification:** Eliminates fabricated compliance scores (`'Grade A+'`, `92.4%`) and multi-tenant data volatility before enterprise customer onboarding.
- **3. Technical Impact:** Removes `'skanda_iso42001_*'` browser `localStorage` state and requires PG persistence schema + API-backed KPIs.
- **4. Security Impact:** Remediates `AIA-FND-001` (cross-tenant AIMS breach) and `AIA-FND-011` (misleading compliance telemetry).
- **5. Repository Impact:** Scoped to `WS-02`, `WS-03`, `WS-05`, and `WS-07` UI/routes.
- **6. Required Approver:** Engineering Lead & Product Owner / CISO.
- **7. Required Evidence:** `EXEC_003_ROOT_CAUSE_ANALYSIS.md` (§2.2, §2.5), `revalidation_results.json`.
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Gates `WS-05` DB migration & UI remediation (though API SoD/`PUT` DTO hardening can be drafted once baseline/Phase 1 approved).
- **10. Conditions & Limitations:** Software supports customer AIMS only; zero ISO conformity claims permitted.
- **11. Approval Evidence:** None recorded.

### `DEC-003` — `CryptographicWormLedger` Durable Backing & Signing Key Custody
- **1. Statement:** Replace RAM `blocks: WormBlock[]` with append-only PostgreSQL + hash-chained table (and optional WORM object store) signed via KMS/HSM (`PRQ-04`/Vault SDK).
- **2. Business Justification:** Preserves tamper-evident GRC and AI governance audit trail across server restarts and horizontally scaled workers.
- **3. Technical Impact:** Requires DB schema + immutability triggers (`UPDATE`/`DELETE` blocked) in `WS-03` plus cloud KMS/HSM key custody.
- **4. Security Impact:** Remediates `AIA-FND-003` (total audit loss on restart).
- **5. Repository Impact:** `server/services/CryptographicWormLedger.ts` and new canonical PG migration (`>= 018+`).
- **6. Required Approver:** CISO & Database Architect.
- **7. Required Evidence:** `CryptographicWormLedger.ts:28`, `revalidation_results.json` (`wormVerifyInRam: true`).
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Production durability requires `E4` PG restart & tamper verification.
- **10. Conditions & Limitations:** Process-local signing keys remain prohibited in production.
- **11. Approval Evidence:** None recorded.

### `DEC-004` — Unified AI Gateway Enforcement Pattern Across All `6` Live Egress Paths
- **1. Statement:** Route `server.ts`, `geminiAiChatRoutes.ts`, `complianceNewsTickerRoutes.ts`, `meetingAiScopeRoutes.ts`, `policyGenerationRoutes.ts`, and `PolicyDocxGenerator.ts` exclusively through `ProviderRouter` + `OutboundDataProtection` (`Mode P` fail-closed default) and enforce via CI AST lint.
- **2. Business Justification:** Closes out-of-browser AI DLP bypasses where sensitive customer payloads leave Skanda uninspected.
- **3. Technical Impact:** Fixes `PolicyDocxGenerator` OpenAI/Gemini branch defect (`L154-197`) and removes direct `@google/genai`/`fetch` instantiations outside gateway.
- **4. Security Impact:** Remediates `AIA-FND-009` and backend `AIG-FND-012`.
- **5. Repository Impact:** Touches `6` server files (`WS-04`).
- **6. Required Approver:** CISO & AI Security Lead.
- **7. Required Evidence:** `ai_egress_lines.json` (`318` lines), `revalidation_results.json`.
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Ready for `WS-04` execution after `DEC-001`, `DEC-005`, and `PRQ-04`.
- **10. Conditions & Limitations:** Live LLM calls require `PRQ-04` approved mock/sandbox test strategy.
- **11. Approval Evidence:** None recorded.

### `DEC-005` — Testable Express App Separation (`E3` Enablement)
- **1. Statement:** Refactor `server.ts` cleanly to export `createApp()` (for `E3` unmocked dispatch) decoupled from unconditional `startServer()` at `server.ts:7439`.
- **2. Business Justification:** Unlocks genuine server-stack HTTP integration tests (`E3`), ending reliance on synthetic `app.handle` stubs (`E2`).
- **3. Technical Impact:** Minimal wrapper export (`if (require.main === module) startServer()` / `createApp()`), affecting shared `server.ts` (`MM` in dirty WT).
- **4. Security Impact:** Mandatory prerequisite for `E3` verification of `WS-01`, `WS-04`, `WS-05`, `WS-07`.
- **5. Repository Impact:** Modifies core `server.ts` (requires WT ownership clarity first).
- **6. Required Approver:** Engineering Lead.
- **7. Required Evidence:** `server.ts:7350-7439`, Phase 0 RCA §4 (`Integration Evidence Audit`).
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Without `DEC-005`, `WS-01` cannot satisfy `>= E3` exit criteria.
- **10. Conditions & Limitations:** Must not disrupt existing runtime boot/CLI flags when executed directly.
- **11. Approval Evidence:** None recorded.

### `DEC-006` — Canonical Non-Colliding Migration Sequencing Strategy
- **1. Statement:** Renumber uncommitted `docs/ai-guardian/proposed-migrations/018..021` and add ISO 42001/WORM DDL into canonical sequential `server/db/migrations/` IDs (`>= 018+`) without editing committed/applied migrations, fixing `001`/`017`/`018` collisions and `021` global PK (`event_id` -> `(tenant_id, event_id)`).
- **2. Business Justification:** Eliminates parallel-workstream migration sequence clashes and cross-tenant primary-key collisions.
- **3. Technical Impact:** Establishes a single migration ledger across AI Guardian, Onboarding, PPG, and ISO 42001.
- **4. Security Impact:** Remediates `AIA-FND-012` and enables `FORCE ROW LEVEL SECURITY` hardening in `WS-02`/`WS-03`.
- **5. Repository Impact:** Moves/rewrites proposed SQL only (`013`–`017` WT ownership also requires confirmation).
- **6. Required Approver:** Database Architect & Engineering Lead.
- **7. Required Evidence:** `baseline_capture.json` (`40` `.sql` files, `sqlForwardCollisions`), `revalidation_results.json`.
- **8. Current Status:** **`PENDING_HUMAN_APPROVAL`**
- **9. Implementation Implications:** Gates `WS-03` schema commits & `WS-02` `E4` testing.
- **10. Conditions & Limitations:** Never modify historical `001`–`012` committed migrations; coordinate uncommitted `013`–`017`.
- **11. Approval Evidence:** None recorded.

---

## 2. Proposed Baseline Acceptance (`DEC-007`) & Working-Tree Ownership Map (§5.1–§5.2)

### 2.1 Protected Baseline Binding (`[VERIFIED FACT]`)
- **HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b`
- **`git status --porcelain=v2` SHA-256:** `45bf361db4e2575091cf09c70471f1ee81046b9801069fb288d6e2388405df54` (`442` entries — byte-for-byte match between baseline and Phase 0.5 check)
- **Independent File Manifest SHA-256:** `56e478da50557a9145b40bc5c639b8bb911faf41a7ac1af5b377276019cc9411` (`exec-003/closure/evidence/independent_git_manifest.sha256`, `4,088` paths; `0` mismatches against `baseline.sha256`)
- **Phase 0 Closure Report SHA-256:** `b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0` *(excluding final hash line)*

### 2.2 Working-Tree Ownership Map (`442` Entries Classified From Paths & Programme Records)

| Ownership Category | Count | Sample / Key Paths (`[VERIFIED FACT]`) | Conflict Risk With `WS-01` / `EXEC-003`? |
|---|---:|---|---|
| **1. `EXEC-001` / `EXEC-002` AI Guardian Runtime & Tests (`WT_ONLY`)** | 20 | `server/services/aiGuardian/**`, `server/routes/{device,policy,telemetry}Routes.ts`, `server/middleware/{deviceAuth,telemetryValidation}Middleware.ts`, `extension/**`, `tests/ai-guardian/**`, `docs/ai-guardian/proposed-migrations/018..021` *(note `docs/ai-guardian/remediation/` `+1` dir)* | **HIGH CONFLICT (`PRQ-01` pending):** Untracked `WT_ONLY`; absent from `HEAD eaa2b34d` and absent from `scratch/skanda-aig-exec002` |
| **2. `EXEC-002` Remediation Docs** | 1 | `docs/ai-guardian/remediation/` (`26` files inside, matched cleanly) | Low (docs only; `CHK-EXEC002-R0` pending) |
| **3. Prior Assurance, `EXEC-001` & `EXEC-003` Docs** | 2 | `docs/assurance/` *(includes `SKANDA-AI-ASSURANCE-001`, `exec-003/`, `closure/`, `governance/`)*, `docs/ai-guardian/production-readiness/` | None (`exec-003/` write scope isolated) |
| **4. Shared Core, `WS-01` Tracked Files & Migrations (`013`–`017`)** | 13 | `server.ts` (`MM`), `package.json` (`MM`, has `"22": "^0.0.0"`), `package-lock.json` (`.M`), `vitest.config.ts` (`.M`), `server/rbac/permissions.ts` (`.M`), `src/utils/rbacFrontend.ts` (`.M` — `46/47` regression), `src/utils/rbacPermissions.ts` (`.M`), `server/db/migrations/013..017` (`?`), `rollback/` (`?`) | **CRITICAL CONFLICT:** Shared files carry staged (`M`) + unstaged (`M`) WIP mixed across programmes |
| **5. ISO 42001 & AI Gateway WIP** | 4 | `server/policyGenerationRoutes.ts`, `server/services/PolicyDocxGenerator.ts`, `src/data/iso42001MasterData.ts` *(+ sibling `ai/`/`iso42001` edits inside core dirs)* | `WS-04`/`WS-05` future scope |
| **6. Landing (`SSG-001`..`005`)** | 9 | `src/components/landing/landingContent.ts`, `LandingPage.tsx`, `LandingHero.tsx`, `docs/landing/`, `docs/landing-transformation/` | Separate branch/programme on same WT |
| **7. Other Programmes (`LIRA`, `ZTNA`, `Onboarding`/`PPG`)** | 128 | `docs/lira/**` (`30`), `docs/ztna/**` & `ztna*` (`91`), `docs/skanda-onboarding/**` & `PPG_003` (`7`) | `017`/`018` SQL numbering collision with AIG |
| **8. Deleted Root / Legacy Desktop Packaging** | 11 | `.D`: `README.md`, `LICENSE.txt`, `bun.lock`, `electron-builder.json`, `metadata.json`, `build-desktop.*`, `ISMS-POL-01*` | Pre-existing WT deletions (`11` in `git ls-files`) |
| **9. Phase 0 Disclosed Side Effect** | *(1 gitignored)* | `node_modules/.vite/vitest/da39a3ee5e6b4b0d3255bfef95601890afd80709/results.json` (`537 B`, `13:21:11Z`) | Cache-only; outside `442` git-status lines |
| **10. `UNKNOWN` / Unattributed Core Server & UI WIP** | **254** | **Includes `WS-01`-adjacent files:** `server/authRoutes.ts` (`.M`), `server/middleware/authMiddleware.ts` (`.M`), `server/middleware/rbacMiddleware.ts` (`.M`), `server/db/sqliteManager.ts` (`.M`), `.ws2-scan.mjs` (`A.`), `.ws2-scan2.mjs` (`A.`), `server/lib/tenantGuard.ts` (`M.`), `server/middleware/aiAccess.ts` (`M.`), `EnterpriseSecretsManager.ts` (`.M`), plus `245` other tracked/untracked edits | **HIGH RISK (`UNKNOWN`):** Modified/staged core auth, RBAC, and tenant middleware on `ai-guardian/gate-3b` without owner sign-off |
| **Total Git Status Entries** | **442** | Matches `git_status_porcelain_v2.txt` SHA-256 `45bf361...` | **Triggers `BLOCKED_BY_REPOSITORY_GOVERNANCE` (§12.2)** |

### 2.3 Proposed **`DEC-007`** — Protected Baseline Acceptance & Isolated Workspace Governance (`PROPOSAL`)
- **Statement:** Formally accept Phase 0 baseline (`HEAD eaa2b34d`, `git status` SHA-256 `45bf361...`, manifest `56e478da...`, closure report `b68b67e4...`), establish mandatory WT protection controls, and confirm promotion ownership of `WT_ONLY` AI Guardian + core auth/RBAC modifications before creating an isolated remediation worktree. *(Note: `EXEC-002` relationship itself is decided by `DEC-001`; `DEC-007` closes the directive's baseline-acceptance & WT-conflict gate.)*
- **Mandatory Protections State That:**
  1. Zero cleaning (`git clean`), deleting, reverting (`git checkout --` / `git reset`), or overwriting existing dirty-WT artefacts without explicit human authorisation.
  2. All `EXEC-003` code changes execute strictly inside a dedicated isolated workspace (new `git worktree` from an agreed, human-verified base commit/snapshot) — **never** inside the shared dirty tree `c:\Users\karthikeyan.j\Downloads\Skandha`.
  3. Ownership of the `254` `UNKNOWN` entries — especially `WS-01`-touching `authMiddleware.ts`, `rbacMiddleware.ts`, `authRoutes.ts`, `server.ts` (`MM`), `package.json` (`MM`), and `rbacFrontend.ts` (`.M`) — must be confirmed by the Engineering Lead before selecting/promoting the isolated worktree base.
- **Required Approver:** Engineering Lead & Programme Owner · **Current Status:** **`PENDING_HUMAN_APPROVAL`**.
