# SKANDA-AIG-PROD-001 — Gate 1 Baseline & Fork-and-Reconcile Register

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-AIG-PROD-001` — Unified Mandate (`directive v2.0`, Section 5 Gate 1) |
| **Execution Mode** | `READ_ONLY` (Isolated workspace creation & code edits blocked by `BLK-01`) |
| **Timestamp (IST)** | `2026-12-07T10:18:00+05:30` |
| **Verified Branch & `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **`.git/index` SHA-256** | `8b10e0c50d594809dbc8b850202f545dff950f3ada127203593f6534a0ae1608` (unchanged from Phase 0.6) |

---

## 1. Gate 1 Baseline Verification

### 1.1 Git Status, Worktrees & Historical Integrity Checks
- **Lock-free status (`git --no-optional-locks status --porcelain=v2`):**
  - Total entries: **`442`** (`156` tracked modified/`1 `, `286` untracked/`? `, `122` matching AI Guardian / auth / RBAC / tenant / DLP / policy / telemetry / device path patterns).
  - Full raw snapshot saved to [`evidence/git_status_porcelain_v2.txt`](./evidence/git_status_porcelain_v2.txt) (`sha256: 3b74e236b33059b537f5946be05f62b4e75f1bf588aa03130db01c00e6d4855d`).
  - Ignored runtime/local files observed via `--ignored=matching`: `.env`, `data/auth_store.json`, `data/backups/skanda_pre_016.sqlite`, `data/questionnaire_intelligence_store.json`, `data/skanda.sqlite`, `data/skanda.sqlite-shm`, `data/skanda.sqlite-wal`, and historical run logs under `docs/assurance/**` and `docs/ztna/**`.
- **Existing Worktrees (`4` registered):**
  1. `C:/Users/karthikeyan.j/Downloads/Skandha` — `eaa2b34 [ai-guardian/gate-3b]` (shared working tree — never modified by `SKANDA-AIG-PROD-001`)
  2. `C:/Users/karthikeyan.j/.local/share/kilo/worktree-pool/grc-7e72a70cf918/respected-walleye` — `0c54634 (detached HEAD) prunable`
  3. `C:/Users/karthikeyan.j/.local/share/kilo/worktree-pool/skandha-798dffce66c5/pepper-mackerel` — `0c54634 (detached HEAD) prunable`
  4. `C:/Users/karthikeyan.j/Downloads/Skandha/scratch/skanda-aig-exec002` — `eaa2b34 [aig-exec-002-integration]`
- **Historical Assurance Integrity:**
  - Phase 0 Closure Report ([`EXEC_003_PHASE_00_CLOSURE_VERIFICATION.md`](../../assurance/ai-guardian-iso42001/exec-003/closure/EXEC_003_PHASE_00_CLOSURE_VERIFICATION.md)) self-excluding canonical SHA-256: **`b68b67e4e286d4c8146d6f9f4b141a6caf389e1f58624341a797f54359a31ad0`** (verified exact match).
  - Phase 0.6 Manifest ([`PHASE_06_MANIFEST.sha256`](../../assurance/ai-guardian-iso42001/exec-003/governance/phase-06/PHASE_06_MANIFEST.sha256)) SHA-256: **`c05669bbce16261e4e31cc2bfee62f36f7a1dc3d736d2c81e43f7a166574e403`** (`24/24` listed files verified with `0` mismatches).

### 1.2 Critical Security, RBAC, Persistence & Gateway File SHA-256s (Working Tree)

| File Path | Group | Working Tree SHA-256 |
|---|---|---|
| `server.ts` | `MIXED` (`OWN-MIX-01`) | `137bf4b7f65ecf330092ed05bb23c7c3bd9c9f4101b29c6cd4a502965abdad2c` |
| `package.json` | `MIXED` (`OWN-MIX-02`) | `ad0b59860054622413b56ea773673bfccc0b5c170d00d7e29ee77b3525b43171` |
| `package-lock.json` | `MIXED` (lockfile) | `9fe68b5dc4651247987344ec356cd0ad984d8b3f540759f4a4d1a49e6cfc764c` |
| `server/authRoutes.ts` | `AUTH` (`OWN-AUTH-01`) | `362c0db8b08d81b01bf68e663de4b4d8e26beae678317f1038b4b01d63e965ad` |
| `server/middleware/authMiddleware.ts` | `AUTH` (`OWN-AUTH-02`) | `e5ff8af039f5277f7f40c90b0d70b9dceb649cb04d68943be8c3a7a2b6bf81a1` |
| `server/middleware/rbacMiddleware.ts` | `AUTH` (`OWN-AUTH-03`) | `4236b0fafc4533cdf8263eb04f0692cb4454106ab20d371c2f1a3c860ea7576b` |
| `server/lib/tenantGuard.ts` | `AUTH` (`OWN-AUTH-04`) | `bf9215c30c6c7f1e4e5bea037d389900db9d803eee78d40421c84ac4f82eb565` |
| `src/utils/rbacFrontend.ts` | `RBAC` (`OWN-RBAC-01`) | `9d6b8f69706dd073e0974d34a5f897cd7a8359c4af555f2fdcfe2c7623c9544b` |
| `server/rbac/permissions.ts` | Tracked (`HEAD`/WT) | `f1257d15f8bfa38feed2a0621b2562aa669c4e043bdac33886e6cdd2c6e2225c` |
| `server/rbac/authorizationService.ts` | Tracked (`HEAD`/WT) | `933300e5ef56433f4d1aff2e5f970c4fbffa4b2fe8c38604a9ad1226c1013be1` |
| `src/utils/rbacPermissions.ts` | Tracked (`HEAD`/WT) | `e0f728022b9509507c04e6579e736de3bb492da54c6bcfe7421e98fc14a27810` |
| `server/services/AuthSessionService.ts` | Tracked (`HEAD`/WT) | `71aaa589ee80199bc0146f2cdd226878ea7a82c40d3e40cff16b7bf235ee18f2` |
| `server/services/aiGuardian/crypto/KeyProvider.ts` | `WT_ONLY` (`OWN-WT-05`) | `2f855700487f0697be6391bc60d7b4381ad579798c86ef9ac4c960aa8f87b3ff` |
| `server/middleware/deviceAuthMiddleware.ts` | `WT_ONLY` (`OWN-WT-03`) | `766935d9dc140c12a7435df7d1fd8abd131db30790cdcd257abe961749ccb5ba` |
| `server/routes/deviceRoutes.ts` | `WT_ONLY` (`OWN-WT-21`) | `ce3afd9db62eeef6c52a4041284bdd3b2901426be7ab9185b2b569c6171a86b0` |
| `server/routes/policyRoutes.ts` | `WT_ONLY` (`OWN-WT-21`) | `91dd01b871419bf34df6252ad4f02571177509562d5f85d7718c07d11f974963` |
| `server/routes/telemetryRoutes.ts` | `WT_ONLY` (`OWN-WT-21`) | `680aa3f103ec0b7237e402c98971d541f4ffd3dae37b321917f8d7d1522f786f` |
| `server/geminiAiChatRoutes.ts` | Tracked (`HEAD`/WT) | `e1d2a2723e294fb08bdb59d7aefbe4bfd5fe594bb3756cf22dcf569685a46936` |

---

## 2. Ownership & Severity Baseline Reconciliation

### 2.1 Ownership Register Count (`29` Phase 0.6 Entries vs `22 WT_ONLY`)
Re-count of [`EXEC_003_PHASE_06_REPOSITORY_OWNERSHIP_REGISTER.csv`](../../assurance/ai-guardian-iso42001/exec-003/governance/phase-06/EXEC_003_PHASE_06_REPOSITORY_OWNERSHIP_REGISTER.csv):
- **Total rows:** **`29`** (`Human_Confirmation_Status = PENDING` on `29/29`).
- **Breakdown by `Group`:**
  - **`WT_ONLY`: `22` entries (`OWN-WT-01` through `OWN-WT-22`)** — this exact count (`22`) is what the Mandate cites as `22 WT_ONLY`.
  - **`MIXED`: `2` entries (`OWN-MIX-01` `server.ts`, `OWN-MIX-02` `package.json`)** — tracked in `HEAD`, modified across both staged and unstaged working tree.
  - **`RBAC`: `1` entry (`OWN-RBAC-01` `src/utils/rbacFrontend.ts`)** — tracked in `HEAD`, modified in working tree (`46/47` RBAC test regression).
  - **`AUTH`: `4` entries (`OWN-AUTH-01`..`OWN-AUTH-04`)** — security-relevant tracked files (`server/authRoutes.ts`, `server/middleware/authMiddleware.ts`, `server/middleware/rbacMiddleware.ts`, `server/lib/tenantGuard.ts`).
- **Breakdown by `Classification`:** `23 HUMAN_CONFIRMATION_REQUIRED`, `3 SHARED_OWNERSHIP` (`server/routes/`, `server.ts`, `package.json`), `3 UNKNOWN_OWNERSHIP` (`server/authRoutes.ts`, `server/middleware/authMiddleware.ts`, `server/middleware/rbacMiddleware.ts`).

### 2.2 Severity Baseline Reconciliation (`16 P0 / 14 P1 / 8 P2`)
Direct CSV count from authoritative [`DEFECT_AND_RISK_REGISTER.csv`](../../assurance/ai-guardian-iso42001/DEFECT_AND_RISK_REGISTER.csv) (`38` total findings: `AIG-FND-001`–`024` + `AIA-FND-001`–`014`):
- **`P0 Critical`: `16`** (`AIG-FND-001..005, 007..011`, `AIA-FND-001..003, 007..009`)
- **`P1 High`: `14`** (`AIG-FND-006, 012..014, 016..020`, `AIA-FND-004, 010..013`)
- **`P2 Medium`: `8`** (`AIG-FND-015, 021..024`, `AIA-FND-005, 006, 014`)
- *(Note: Earlier narrative summaries occasionally cited `15 P0 / 15 P1 / 8 P2`; the CSV and Phase 0 closure verification both confirm `16 P0 / 14 P1 / 8 P2` is authoritative.)*

---

## 3. Fork-and-Reconcile Matrix (Mandate §5.3)

All `29` uncommitted/mixed entries plus migration sequence conflicts are catalogued below for isolated-branch implementation without importing unconfirmed WT code. **Status: `AWAITING_ISOLATED_WORKSPACE_AUTH` (`BLK-01`) and `PENDING_OWNER_REVIEW_FOR_MERGE` (`BLK-05`).**

| File_ID(s) | Path | Current Git State | Uncommitted Behaviour / Delta | Disposition on Isolated Branch (`§5.3`) | Owner Action Required Before Merge |
|---|---|---|---|---|---|
| `OWN-WT-01`..`20`, `OWN-WT-02` (`extension/`), `OWN-WT-05` (`server/services/aiGuardian/`), `OWN-WT-21` (`server/routes/{device,policy,telemetry}Routes.ts`), `OWN-WT-03`, `OWN-WT-04` | `21` WT_ONLY entries (extension, AIG services, AIG routes, AIG tests) | `WT_ONLY` (untracked or staged new only) | Complete first-draft AIG backend/extension/test surface (`AIG-FND-001..024`, `AIA-FND-004..008`) — **unconfirmed provenance** | **Do not import directly.** Re-implement clean, hardened AIG vertical slices from `HEAD` (`eaa2b34d`) in isolated branch per Gates 2–5, referencing Phase 0.6 findings & behavioural requirements only. | Existing WT authors to confirm provenance (`EXEC_003_PHASE_06_OWNERSHIP_ATTESTATION.md`) or approve clean replacement PR and abandon/archive stale WT files. |
| `OWN-WT-22` | `docs/ai-guardian/proposed-migrations/` (`018`–`021` SQL files) | `WT_ONLY` (untracked) | SQLite-oriented tables (`018_ai_guardian_security_foundation.sql`, `019_ztna_webhook_credentials.sql`, `020_ai_guardian_device_enrollment_registry.sql`, `021_ai_guardian_telemetry_policy_sync.sql`); `018` collision & `021` global PK (`AIA-FND-012`) | **Never apply as-is.** Reconcile after `001`–`012` (HEAD) and `013`–`017` (WT, see §3.1) inside authoritative `server/db/migrations/` sequence during Gate 3 (§8.3) with `tenant_id NOT NULL`, composite PKs, and `ENABLE + FORCE ROW LEVEL SECURITY`. | DB / AIG Eng owner to confirm retirement of `proposed-migrations/` once Gate 3 migrations land. |
| `OWN-MIX-01` | `server.ts` | `MIXED` (HEAD + staged + unstaged) | Staged/unstaged changes add `PUBLIC_API_PATHS` (`/dev-unlock`, `/security-config`), onboarding/UCME/assessment/device/policy/telemetry mounts, and `createApp`/startup wiring | **Remediate from `HEAD` version (`7ab8a0e`)** on isolated branch for AIG/auth fixes (`Gate 2 §7.1–7.2`). |Platform Core, AIG, Onboarding & UCME owners to review reconciliation PR reconciling shared mounts before merge to `ai-guardian/gate-3b`. |
| `OWN-MIX-02` | `package.json` & `package-lock.json` | `MIXED` (HEAD + staged + unstaged) | Adds `test:tenant`, `test:control-mapping`, `test:ai-guardian` additions, AND unintended `"22": "^0.0.0"` dependency (`package.json:35`) | **Use `HEAD` lockfile/manifest (`fe34250`)** as isolated workspace base; strictly omit `"22": "^0.0.0"` (`DEPENDENCY_DECISIONS.md`). | Platform Core / Build owner to remove `"22": "^0.0.0"` and reconcile test scripts in shared WT before merge. |
| `OWN-RBAC-01` | `src/utils/rbacFrontend.ts` | Tracked `RBAC` diff | Unattributed diff causing `46/47` RBAC test regression (`AIG-FND-009`) | **Remediate from `HEAD` (`a387f28`)** on isolated branch; make frontend RBAC strictly display-only mirroring authoritative server decisions (`Gate 2 §7.6`). | Platform Frontend RBAC owner to reconcile against `rbacFrontend.ts` WT changes before merge. |
| `OWN-AUTH-01` | `server/authRoutes.ts` | `UNKNOWN_OWNERSHIP` | Adds `POST /dev-unlock`, `GET /security-config`, and login PII logging (`ESC-06-01`) | **Remediate from `HEAD` (`5cc94da`)** on isolated branch per Gate 2 §7.1 (fail-closed dev gating, no unauth unlock/recon, no PII logs). | CISO & Auth owner to review WT vs remediated version and confirm WT `/dev-unlock` is discarded (`ESC-06-01`). |
| `OWN-AUTH-02` | `server/middleware/authMiddleware.ts` | `UNKNOWN_OWNERSHIP` | Fail-closed `RECOGNIZED_ROLES` guard returning `[]` for unknown roles | **Remediate from `HEAD` (`fe6ce65`)**, explicitly preserving fail-closed unknown-role denial + eliminating legacy fallback widening (`Gate 2 §7.6`). | CISO & Security owner to sign off reconciliation PR. |
| `OWN-AUTH-03` | `server/middleware/rbacMiddleware.ts` | `UNKNOWN_OWNERSHIP` | Adds `PERMISSION_EQUIVALENCE_MAP` widening `external_auditor.*` and `capa.manage`/`ciso.finding.approve` SoD (`ESC-06-02`) | **Remediate from `HEAD` (`3f57d68`)** and unify onto single authoritative evaluator (`server/rbac/authorizationService.ts`) with explicit engagement scoping and SoD (`Gate 2 §7.6`). | CISO & Engineering Lead to reject/replace `PERMISSION_EQUIVALENCE_MAP` in reconciliation PR (`ESC-06-02`). |
| `OWN-AUTH-04` | `server/lib/tenantGuard.ts` | Tracked `AUTH` diff (Gate 3b-2 WS-4) | Adds `rejectTenantMismatch` (`401`/`403`) fail-closed mismatch enforcement | **Audit against `HEAD` (`e466fdb`)** and carry clean equivalent tenant guard on isolated branch without breaking Gate 3b-2 intent. | Gate 3b-2 / Tenant Isolation team to review reconciliation PR before merge. |

### 3.1 Migration Sequence Reconciliation Note (`server/db/migrations/`)
- **At `HEAD` (`eaa2b34d`):** `001_canonical_schema.sql` through `012_ztna_foundation.sql`.
- **In Shared Working Tree (uncommitted):** `013_control_mapping_engine.sql` through `017_pci_dss_and_hipaa_production.sql`.
- **In `docs/ai-guardian/proposed-migrations/` (untracked WT):** `018_ai_guardian_security_foundation.sql` through `021_ai_guardian_telemetry_policy_sync.sql`.
- **Gate 3 Requirement:** Before merging AI Guardian migrations, sequence numbers (`018+` or `013+` depending on whether `013`–`017` merge first) must be assigned sequentially with zero collisions, full PostgreSQL `ENABLE + FORCE ROW LEVEL SECURITY`, non-null `tenant_id`, and composite PKs tested on both clean DB and upgrade paths.
