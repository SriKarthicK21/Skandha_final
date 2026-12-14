# SKANDA ENTERPRISE GRC — PHASE 1 PREMISES & DOMAIN REVALIDATION

**Document ID:** `SKD-CF-P1-001`  
**Programme:** Enterprise Regulatory Compliance Framework Engine  
**Parent Baseline:** Phases 0–0.4 (`docs/compliance-frameworks/`, `phase-0.1/`..`phase-0.4/`)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Premises Register (`P1-PR-01` to `P1-PR-10`, §0.3.a–j)

| Premise | Section `0.3` Subject | Verdict | Direct Verification Evidence |
| :--- | :--- | :---: | :--- |
| **`P1-PR-01`** | Phase 0.2–0.4 outcomes & 15 pending decisions (`AIG-DEC-007`, `CF-DEC-01`..`14`) + repo integration blocker | **`VERIFIED`** | All `15` decision IDs + `1` repo-level uncommitted WT blocker remain `PENDING_HUMAN_DECISION` (`§16` Invocation blank). `CF-DEC-07` keeps DB persistence proposal-only; preview disabled (`false`); enforcement on new activations (`CF-DEC-02`). |
| **`P1-PR-02`** | Repository state, branch, `HEAD`, `336` WT entries & uncommitted module dependencies | **`VERIFIED`** | Branch `ai-guardian/gate-3b`, `HEAD` `eaa2b34d3d93b146103a89ae620033d7f239e9f8`, dirty WT count `336`. Modules living **only as uncommitted WT work (`HEAD=false`, `WT=true`)** that Phase 1 Sprint 2+ must layer via owner-approved interface/patch rather than copying: `server/services/controlMapping/types.ts`, `readinessEngine.ts`, `server/controlMappingRoutes.ts`, and SQL migrations `013`–`016`. |
| **`P1-PR-03`** | Existing reusable capabilities (`HEAD` + integration worktree) | **`VERIFIED`** | Integration WT carries `AuthoritativeFrameworkRegistry.ts`, `FrameworkFactoryEngine.ts`, `frameworkFactoryRoutes.ts`, `RegulatedDataScreener.ts`, `TruthfulProviderReadiness.ts`, `SecureEvidencePipelineService.ts`, `CryptographicWormLedger.ts`, `ContinuousComplianceEngine.ts`, `PolicyGovernanceEngine.ts`, `iso42001Routes.ts`, `crossFrameworkComplianceRoutes.ts`, `governanceFoundationRoutes.ts`, `implementationRoutes.ts`, `src/components/framework-factory/*` (10 views), `src/index.css` design tokens (`--skanda-brand-primary: #0F2747`). Note `EnterpriseRiskIntelligenceEngine.ts`, `ComplianceProgramEngine.ts`, `Iso27001PostgresService.ts` absent at `HEAD` (`HEAD=false`, `WT=false` — ISO routes sit inline in `apiV1Routes.ts` & frontend services). |
| **`P1-PR-04`** | Existing vocabularies (lifecycle, mapping, assessments, support ladder) | **`VERIFIED`** | Registry lifecycle states preserved cleanly (`DISCOVERED`, `IN_DEVELOPMENT`, `CONTENT_INGESTION_PENDING`, `CONTENT_VALIDATION_PENDING`, `IMPLEMENTATION_COMPLETE`, `QA_VERIFIED`, `SECURITY_VERIFIED`, `RELEASE_APPROVED`, `PRODUCTION_AVAILABLE`, `BLOCKED`, `DEPRECATED`); UCME `types.ts` separates `ImplementationStatus`, `EffectivenessStatus`, `RelationshipType`, `MappingValidationStatus`; mapped to Phase 1 crosswalk (`FRAMEWORK_DOMAIN_MODEL.md`). |
| **`P1-PR-05`** | Database engine, `ADR-001` & migration runner (`SqliteManager.ts`) | **`VERIFIED`** | Runtime runs SQLite (`better-sqlite3` stable / `node:sqlite` experimental via `SqliteManager.ts`, `PRAGMA foreign_keys = ON`, `PRAGMA journal_mode = WAL`). Live migrations `001`–`012` at `HEAD`, `013`–`016` untracked in WT; `017` & `018` collide in `docs/`; Postgres RLS remains deferred (`ADR-001`). Phase 1 schemas sit strictly outside `server/db/migrations/` (`server/db/proposals/`) as `PROPOSED_SCHEMA`. |
| **`P1-PR-06`** | Shared RBAC permission registry (`server/rbac/permissions.ts`) & open finding | **`VERIFIED`** | `server/rbac/permissions.ts:636-637` fallback (`default: return ROLES.GRC_ANALYST;`, `25` permissions) untouched (`F1257D15...C2225C`). Phase 1 defines proposed granular permissions in `Phase1PermissionContract.ts` (`PROPOSED_UNMERGED`) without editing `permissions.ts`. |
| **`P1-PR-07`** | AI provider state (`NOT_CONFIGURED`) | **`VERIFIED`** | `GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` all `UNSET`; `TruthfulProviderReadiness.inspectProviders()` reports `NOT_CONFIGURED` / `UNAVAILABLE`. Zero live AI calls executed. |
| **`P1-PR-08`** | Node.js 22 runtime availability | **`VERIFIED`** | `C:\Users\karthikeyan.j\AppData\Local\Programs\Skanda-Node22\node-v22.23.5-win-x64\node.exe` (`v22.23.5`, `ABI 127`) verified healthy (`better-sqlite3` `SELECT 1` `EXIT=0`). |
| **`P1-PR-09`** | Phase 0.4 design & ADRs (`ADR-011`..`ADR-015` + repo `ADR-001`..`ADR-010`) | **`VERIFIED`** | Phase 1 extends Phase 0.4 by delta without rewriting prior specs; new ADRs start at `ADR-016` (`PROPOSED`). |
| **`P1-PR-10`** | Existing `docs/compliance-frameworks/phase-1/` records | **`VERIFIED`** | Directory `phase-1` did not exist (`false`) prior to Phase 1 execution; zero prior files overwritten. |

---

## 2. Attempt Ledger

- **Attempt 1 (Catalog Guard Failure -> Honest Remediation):** Extending `AuthoritativeFrameworkRegistry` to all 12 frameworks triggered a RED failure in `phase-0-2-foundation.test.ts:73` (`verifyStaticRegistryIntegrity`) because `src/data/frameworkMasterCatalogData.ts` held placeholder hashes (`e3b0c442...`, `a1b2c3d4...`) and false `ACTIVE`/`LEVEL_6` labels on `ISO_27001_2022`, `ISO_27701_2019`, `ISO_42001_2023`, `SOC2_TYPE2_TSC`, `COBIT_2019`, `EU_GDPR`, `INDIA_DPDP_2023`, `MAS_TRM_2021`. Remediating those 8 entries turned `phase-0-2-foundation.test.ts` and `phase-1-sprint-1-foundation.test.ts` GREEN.
- **Authorized Sprint Scope (`§16` Default):** **Sprint 1 ONLY** executed (`Domain Foundation`). Sprints 2–8 remain awaiting sequential human acceptance gates.
