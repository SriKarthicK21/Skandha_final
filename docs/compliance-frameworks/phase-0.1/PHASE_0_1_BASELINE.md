# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (PHASE 0.1)
## BASELINE REVALIDATION, PREMISES REGISTER & STARTING STATE

**Document Identifier:** `SKD-CF-P01-DOC-001`  
**Directive:** `SKANDA ENTERPRISE GRC – PHASE 0.1 (v2.1)` (§0.3, §2.1, §3)  
**Git Branch / HEAD:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)  
**Staged Set Tree SHA-256:** `3A953085AFAF244BA9228C5D3E49E7413D064F7385F9A137C6635DEE3AE1BFFC` (9 staged files from prior AI Guardian/persistence workstreams)  
**Isolated Remediation Worktree:** `scratch/cf-phase-0-1-worktree/` (branch-isolated clean archive + layered working tree baseline; zero `.git` mutation)  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED & UNOPENED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Phase 0 Erratum: Authoritative Migration Statement (`0.3.e`)

> **Dated Erratum (2026-11-25):** Phase 0 ([FRAMEWORK_ARCHITECTURE_ASSESSMENT.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/compliance-frameworks/FRAMEWORK_ARCHITECTURE_ASSESSMENT.md) & [FRAMEWORK_GAP_ANALYSIS.md](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/compliance-frameworks/FRAMEWORK_GAP_ANALYSIS.md)) wrote *"Applied migrations in `server/db/migrations/` run 001–016"*. **Correction:** Phase 0 **never opened or queried `data/skanda.sqlite`** (its SHA-256 remained `BB650343...` identically). That wording summarized the migration SQL files present on disk (`001_canonical_schema.sql` through `016_ucme_library_and_import_governance.sql`), NOT inspected rows inside `schema_migrations` of `data/skanda.sqlite`. Which migrations are recorded inside `data/skanda.sqlite` is **`NOT_VERIFIED`** without an owner-executed read-only query.

---

## 2. Premises Register (`P01-PR-01` to `P01-PR-12`, §0.3.a–l)

| Premise | §0.3 Subject | Verdict | Direct Verification Evidence |
| :--- | :--- | :---: | :--- |
| **`P01-PR-01`** | Phase 0 & referenced records hashes (`0.3.a`) | **`VERIFIED`** | All 6 Phase 0 files verified (`FDBA56F7...`, `12CB4EC0...`, `8CD8E601...`, `0A5FB989...`, `5699ADEB...`, `394DC088...`); referenced files hashed (`CLAIMS_REGISTER.md` `1A57182E...`, `SKANDA_Public_Claims_Register.md` `A40A83A5...`, `SKANDA_Framework_Support_Matrix.md` `C9CD9E62...`, `SKANDA_STAGE_1_5_SECURITY_CLAIMS_REVIEW.md` `A280BFAD...`, `PHASE_STATUS.md` `70B3BB71...`, `ADR-001` `231776A5...`). |
| **`P01-PR-02`** | `frameworkMasterCatalogData.ts` 4 frameworks & consumers (`0.3.b`) | **`VERIFIED`** | Before remediation: `HIPAA_SECURITY_PRIVACY` (`ACTIVE`, `LEVEL_5_CONTINUOUSLY_ASSURED`, `sourceHash: 'a0b1c2d3...'`), `PCI_DSS_V4_0_1` (`ACTIVE`, `LEVEL_6_PRODUCTION_VERIFIED`, `sourceHash: '5e4d3c2b...'`), `NIST_SP_800_53_R5` (`ACTIVE`, `LEVEL_5_CONTINUOUSLY_ASSURED`, `sourceHash: '8f7e6d5c...'`), `CIS_CONTROLS_V8` (`ACTIVE`, `LEVEL_5_CONTINUOUSLY_ASSURED`, `sourceHash: '1234567890abcdef...'`). Read by `FrameworkFactoryEngine.ts`, `frameworkFactoryRoutes.ts`, `FrameworkFactoryWorkspace.tsx`, `seeded-attestations.test.ts` (via `FrameworkLibrary.ts` in `grcCoreRoutes.ts` too, embedding PCI DSS statement at `FrameworkLibrary.ts:386-388` & `frameworkRequirementsMasterData.ts:295,319`). |
| **`P01-PR-03`** | Shared RBAC unknown-role fallback (`0.3.c`) | **`VERIFIED`** | `server/rbac/permissions.ts:636-637` (`F1257D15...`) returns `ROLES.GRC_ANALYST`; `AIG-DEC-007` & `SC01`/`HR01` remain `PENDING_HUMAN_DECISION` / effective `NO`. |
| **`P01-PR-04`** | Claims conflict across records & code (`0.3.d`) | **`VERIFIED`** | `SKANDA_STAGE_1_5_SECURITY_CLAIMS_REVIEW.md:40-42` marks `FW-HIPAA-SEC` & `FW-PCI-DSS` `Available`, contradicting `landingContent.ts:325-359` & `SKANDA_Framework_Support_Matrix.md` (`IN_DEVELOPMENT`), while `frameworkMasterCatalogData.ts` & `FrameworkLibrary.ts` declare `ACTIVE` / `LEVEL_5` / `LEVEL_6`. |
| **`P01-PR-05`** | Migrations, collisions, ZTNA `ensureSchema` & PG proposals (`0.3.e`) | **`VERIFIED`** | `server/db/migrations/` holds `001`–`016`; `SqliteManager.initialize()` runs inline DDL; `ZtnaRepository` / `ZtnaDecisionRepository` use runtime `ensureSchema()`. `017` claimed by `PPG_003`; `018` collides (`onboarding` vs `ai-guardian` proposals); ZTNA Item 7 assurance notes request ledger idempotency, webhook replay, & idempotency persistence schemas (`Z7P_00`). |
| **`P01-PR-06`** | `TelemetryConnectors.ts` simulation & consumers (`0.3.f`) | **`VERIFIED`** | `TelemetryConnectors.ts` has zero `fetch()` calls and uses `Math.random()` (`lines 60, 70`); in production-critical graph (`grcCoreRoutes` / Live Monitoring), 11 connectors simulate telemetry without live provider auth/endpoints. |
| **`P01-PR-07`** | `SecureEvidencePipelineService.ts` & regulated stance (`0.3.g`) | **`VERIFIED`** | Performs 50 MB size check, ext blocklist, MIME magic check, EICAR AV string scan, SHA-256 + WORM ledger log — zero PHI/PAN/SAD screening. Default stance `NOT_ACCEPTED_WITH_SCREENING` recorded in Phase 0 / Invocation §20 (`not accepted, with screening`). |
| **`P01-PR-08`** | AI providers & `GEMINI_API_KEY` (`0.3.h`) | **`VERIFIED`** | Multi-provider abstraction exists (`server/services/ai/gateway/ProviderHealth.ts`, `AIProvider.ts`, `FakeProvider.ts`, `providers/gemini/*`). `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` are all `UNSET`. `PPG_004A` records `LIVE_PROVIDER_VERIFICATION: BLOCKED`. |
| **`P01-PR-09`** | TypeScript 214 errors vs HEAD (`0.3.i`) | **`VERIFIED`** | Clean `git archive HEAD` tsc check (`scratch/head_tsc.txt`): **`209`** errors at `HEAD` vs **`214`** in current working tree (`179` prod-critical out of `1408` reachable files; `35` in `tests/`). Zero TS errors in compliance-framework write scope. |
| **`P01-PR-10`** | `ADR-001` vs runtime SQLite (`0.3.j`) | **`VERIFIED`** | `ADR-001` (`Proposed`, owner `KarthicK`) proposes PostgreSQL with RLS for `aig_` tables and acknowledges SQLite lacks RLS; runtime executes SQLite (`data/skanda.sqlite`). |
| **`P01-PR-11`** | Pricing entitlements vs framework activation (`0.3.k`) | **`VERIFIED`** | `EntitlementPort.ts:35,83-85` grants `HIPAA` under `PRO_FRAMEWORKS` (`GROWTH` tier) and all frameworks under `ENTERPRISE` with zero release-lifecycle or licence check. |
| **`P01-PR-12`** | Maturity/level labels outside catalog (`0.3.l`) | **`VERIFIED`** | Found `EnterpriseRiskIntelligenceEngine.ts:134,155,176,197,369` statically assigning `'PRODUCTION_VERIFIED'`, `EnterpriseDocumentationEngine.ts` promotion logic (`lines 480,589`), `FrameworkFactoryEngine.ts:799` (`LEVEL_3_MAPPED`), and ZTNA `L6` (git/layer tag in `Z7P_02`). Reported for owning programmes. |
