# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## PHASE 0: FRAMEWORK ARCHITECTURE ASSESSMENT & PREMISES REGISTER

**Document Identifier:** `SKD-CF-DOC-001`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§0.3, §4, §5, §16)  
**Operating Mode:** `MODE D (Phase 0 — Read-Only Source)` | **Sprints Authorized:** `NONE`  
**Git Branch / HEAD:** `ai-guardian/gate-3b` (`eaa2b34d3d93b146103a89ae620033d7f239e9f8`)  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)  
**Independence:** `AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION`

---

## 1. Premises Register (`CF-PR-01` to `CF-PR-11`, §0.3.a–k)

| Premise | Directive §0.3 Subject | Verdict | Direct Verification Evidence |
| :--- | :--- | :---: | :--- |
| **`CF-PR-01`** | Current state of HIPAA, PCI DSS, NIST SP 800-53 & CIS Controls (`0.3.a`) | **`VERIFIED` (Catalog/Mocks Only)** | Metadata entries exist in `src/data/frameworkMasterCatalogData.ts` (all labeled `ACTIVE`), selective sections/reqs in `frameworkRequirementsMasterData.ts`, `FrameworkLibrary.ts`, `complianceProgramsMaster.ts`, and UCME crosswalk mentions. **Zero** dedicated backend assessment engines, breach workflows (HIPAA), CDE/SAQ/ROC/AOC workflows (PCI), full OSCAL SP 800-53/53A/53B RMF pipelines, CIS IG1–IG3 profiling, or framework-specific tests exist. Landing page `src/components/landing/landingContent.ts:325-359` renders all four with `status: 'IN_DEVELOPMENT'` (`In development`). |
| **`CF-PR-02`** | Reusable core platform & ISO modules / UCME (`0.3.b`) | **`VERIFIED`** | Reusable modules confirmed: ISO 27001/27701/42001 data/UI/tests (`ComplianceWorkspace`, `ISO42001Workbench`), UCME schema & services (`server/services/controlMapping/*`: deterministic `readinessEngine.ts`, four-eyes `MappingValidationStatus`, 12-state `cm_import_jobs` import pipeline in `016`), `PolicyGovernanceEngine.ts` + `policyGenerationRoutes.ts`, `SecureEvidencePipelineService.ts` + `CryptographicWormLedger.ts`, `EnterpriseRiskIntelligenceEngine.ts`, `LiveMonitoringPipeline.ts`, and `AuditAssuranceWorkspace.tsx`. UCME stages `1A..1D-1` passed existing tests; `UCME-1D-2` & `1E.0..1H` remain `NOT_IMPLEMENTED` / `GATE_FAILED`. |
| **`CF-PR-03`** | Existing status & mapping vocabularies (`0.3.c`) | **`VERIFIED`** | Confirmed support ladder in `SKANDA_Framework_Support_Matrix.md:25-29` (`REGISTRY_ONLY`, `REQUIREMENTS_LOADED`, `MAPPED`, `WORKFLOW_SUPPORTED`, `TESTED`); UCME `types.ts` orthogonal statuses (`ApplicabilityStatus`, `ImplementationStatus`, `EffectivenessStatus`, `RelationshipType`, `MappingValidationStatus`); PPG traceability tiers (`DIRECT`, `SUPPORTING`, `RELATED`, `SUGGESTED`, `UNVERIFIED` in `PPG_002/FRAMEWORK_TRACEABILITY_REPORT.md` & `PolicyAiGeneratorService.ts`). |
| **`CF-PR-04`** | Cross-programme landing claims reconciliation (`0.3.d`) | **`CONTRADICTED_ACROSS_RECORDS`** | On the current workspace `src/components/landing/landingContent.ts:316-359` & `SKANDA_Public_Claims_Register.md:48-51`, `NIST-CSF` (NIST CSF 2.0, distinct from SP 800-53) is `AVAILABLE`, while `HIPAA`, `PCI-DSS`, `NIST-800-53`, and `CIS-CONTROLS` are `IN_DEVELOPMENT`. **However:** (1) `docs/landing-transformation/stage-1-5/SKANDA_STAGE_1_5_SECURITY_CLAIMS_REVIEW.md:40-42` erroneously records `FW-HIPAA-SEC` and `FW-PCI-DSS` as **`Available`** (`VERIFIED`); and (2) `src/data/frameworkMasterCatalogData.ts` & `FrameworkLibrary.ts:365-375` classify all four as **`ACTIVE`** (`LEVEL_5`/`LEVEL_6`) with placeholder `sourceHash` literals. Both overstate actual backend readiness and create cross-programme claim conflicts. |
| **`CF-PR-05`** | Database engine, migration numbering & tenant isolation (`0.3.e`) | **`VERIFIED`** | Runtime runs SQLite at `data/skanda.sqlite` (`SqliteManager` using `better-sqlite3` / `node:sqlite`, zero PostgreSQL RLS active in runtime SQLite). Applied migrations in `server/db/migrations/` run `001`–`016`. `017` is referenced in `docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql`; `018` collides across `tests/onboarding/migration-018-rehearsal.test.ts` and `docs/ai-guardian/proposed-migrations/018..021`. `SqliteManager.initialize()` & `ZtnaRepository` / `ZtnaDecisionRepository` use runtime `CREATE TABLE IF NOT EXISTS` / `ensureSchema()`. Tenant isolation relies on JWT token extraction (`authenticateTenant`) + explicit `WHERE tenant_id = ?` repository filters (no DB-enforced RLS on SQLite). |
| **`CF-PR-06`** | Existing connectors vs simulated telemetry (`0.3.f`) | **`VERIFIED` (MOSTLY SIMULATED)** | `server/connectors/GitHubMonitoringConnector.ts` implements real `fetch()` calls. By contrast, all 11 connectors in `server/connectors/TelemetryConnectors.ts` (`AWS_SECURITY_HUB`, `MICROSOFT_ENTRA_ID`, `GITHUB`, `AZURE_DEFENDER`, `JIRA`, `MICROSOFT_SENTINEL`, `OKTA`, `SERVICENOW_CMDB`, `QUALYS`, `TENABLE`, `DEFENDER_FOR_ENDPOINT`) contain zero `fetch()` calls and generate metrics with `Math.random()`. `IntegrationFabricService.ts` provides 9 structural adapter classes plus `UnimplementedFabricAdapter` stubs returning `NOT_IMPLEMENTED`. |
| **`CF-PR-07`** | AI provider live status & RAG doc authz (`0.3.g`) | **`VERIFIED`** | Per `PPG_004A/LIVE_AI_PROVIDER_EXECUTION_REPORT.md`, `GEMINI_API_KEY` is `UNSET` (`LIVE_PROVIDER_VERIFICATION: BLOCKED`; runtime falls back cleanly to `TEMPLATE_GENERATED`, refusing to fabricate `AI_GENERATED`). Backend routes (`geminiAiChatRoutes.ts`, `policyGenerationRoutes.ts`) enforce tenant-scoped middleware `authenticateAiTenant`, while client-side RAG services (`masRAGKnowledgeService.ts`) serve static knowledge without per-document authorization ACLs or licensed-content filtering. |
| **`CF-PR-08`** | Official regulatory version verification (`0.3.h`) | **`NOT_VERIFIABLE`** | Network fetching disallowed under §20 default (`none, sources supplied as files`). Live official versions (eCFR 45 CFR 160/164, PCI DSS v4.0.1, NIST SP 800-53 Rev. 5 / 5.2.0 OSCAL, 800-53A/B, CIS Controls v8.1) could not be fetched or hashed from issuing authorities in Phase 0. |
| **`CF-PR-09`** | ISO content licensing posture (`0.3.i`) | **`VERIFIED` (GAP RECORDED)** | ISO 27001/27701/42001 text/summaries exist in `src/data/` and `frameworkRequirementRepository.ts` (`RESTRICTED_COMMERCIAL`) with `"fair use"` metadata strings (`frameworkMasterCatalogData.ts:66`), but zero commercial ISO licence agreement artifact is on file. Logged for Owner legal disposition. |
| **`CF-PR-10`** | Shared RBAC unknown-role defect (`0.3.j`) | **`VERIFIED` (UNREMEDIATED)** | `server/rbac/permissions.ts:636-637` (`default: return ROLES.GRC_ANALYST;`) remains unpatched (`AIG-DEC-007` `PENDING_HUMAN_DECISION` in `PROD_001`). Blocks all tenant-isolation & authorization release gates. |
| **`CF-PR-11`** | Existing `docs/compliance-frameworks/` records (`0.3.k`) | **`VERIFIED`** | Directory did not exist prior to Phase 0 execution (`docs/compliance-frameworks exists: false`); zero prior records overwritten. |

---

## 2. Canonical Architecture & Global-vs-Tenant Data Split (§5.1, §5.2)

### 2.1 Canonical Dependency Chain (§5.1)
Reuses UCME (`cm_*`) as the single canonical control backbone without duplicating core engines:
1. **Global Authoritative Layer (Platform-Administered, Tenant Read-Only):**
   - `Framework` -> `FrameworkVersion` (immutable once published, historical preserved) -> `Requirement` / `Safeguard` (with source provenance: `sourceId`, `version`, `sourceSha256`, `sourceLocation`, `licenceClass`) -> `PlatformCuratedMapping` (`VALIDATED` four-eyes) -> `UnifiedControlObjective` (`UCF`).
2. **Tenant Operational Layer (Strictly `tenant_id`-Scoped, Isolated Per Tenant):**
   - `TenantFrameworkActivation` -> `ApplicabilityDecision` (e.g., HIPAA Addressable rationale / PCI CDE scope) -> `TenantControlOverride` / `TenantMappingOverlay` -> `Assessment` (separate `implementationStatus`, `effectivenessStatus`, `assessmentConclusion`) -> `Evidence` (with screening, expiry, WORM hash) -> `Finding` -> `Risk` -> `Policy`/`Procedure` -> `CAPA` -> `ContinuousMonitoringSignal` -> `ReadinessDashboard`.

---

## 3. Authoritative Vocabulary Crosswalks (§0.3.c & §16)

Existing platform vocabularies are preserved intact without renaming:

### 3.1 Framework Lifecycle & Support Ladder Crosswalk (§16 vs Stage 0 Ladder)

| Programme Framework Lifecycle (§16) | Who May Set | Existing Support Ladder (`SKANDA_Framework_Support_Matrix.md`) | Internal Catalog `status` (`frameworkMasterCatalogData.ts`) | Permitted Public Landing Label (`landingContent.ts`) |
| :--- | :--- | :--- | :--- | :--- |
| **`NOT_STARTED`** | System / Executor | *(Absent / Unregistered)* | Not present | Excluded / Not listed |
| **`IN_DEVELOPMENT`** | Executor | `REGISTRY_ONLY` -> `REQUIREMENTS_LOADED` -> `MAPPED` | Incorrectly marked `ACTIVE` today *(defect)* | **`IN_DEVELOPMENT`** (`In development`) / `ROADMAP` |
| **`IMPLEMENTATION_COMPLETE`** | Executor *(with tests)* | `WORKFLOW_SUPPORTED` | Structural target | **`IN_DEVELOPMENT`** *(until validated & approved)* |
| **`CONTENT_VALIDATED`** | **Human SME Only** (`SET_BY_EXECUTOR: NO`) | `MAPPED` (human-approved) | N/A | **`IN_DEVELOPMENT`** |
| **`QA_VERIFIED`** | Executor *(with evidence)* | `TESTED` | N/A | **`IN_DEVELOPMENT`** |
| **`SECURITY_VERIFIED`** | Security Review / Assessor | Gate prerequisite | N/A | **`IN_DEVELOPMENT`** |
| **`RELEASE_APPROVED`** | **Human Release Owner** (`SET_BY_EXECUTOR: NO`) | Approved for activation | `ACTIVE` (target rule) | Eligible pending prod deploy |
| **`PRODUCTION_AVAILABLE`** | **Human Release + Env Proof** (`SET_BY_EXECUTOR: NO`) | Production Verified | `ACTIVE` (only when live verified) | **`AVAILABLE`** (`Available`) |

### 3.2 Cross-Framework Mapping & Review Vocabulary Crosswalk (§0.3.c, §7.1)

| Target Unified Semantics (§7.1) | Existing UCME (`server/services/controlMapping/types.ts`) | Existing `frameworkMappingData.ts` | Policy Generation (`PPG_002/FRAMEWORK_TRACEABILITY_REPORT.md`) |
| :--- | :--- | :--- | :--- |
| **Relationship:** `EQUIVALENT` | `EQUIVALENT` (100% only after four-eyes) | `EXACT_EQUIVALENT` | `DIRECT` |
| **Relationship:** `SUBSET` / `SUPERSET` | `DIRECT_ALIGNMENT` / `DEPENDENT` | `SUBSET` / `SUPERSET` | `SUPPORTING` |
| **Relationship:** `PARTIAL_OVERLAP` | `PARTIAL_ALIGNMENT` (mandates gap & coverage band) | `RELATED_OVERLAP` | `SUPPORTING` / `RELATED` |
| **Relationship:** `RELATED` | `RELATED` (0% coverage) | `RELATED_OVERLAP` | `RELATED` |
| **Relationship:** `NO_RELATIONSHIP` | `NOT_EQUIVALENT` / `NOT_APPLICABLE` | *(Omitted)* | `UNVERIFIED` *(blocked at gate)* |
| **Review State:** `AI_RECOMMENDED` | `PROPOSED` (AI capped here) | N/A | `SUGGESTED` *(capped until human review)* |
| **Review State:** `HUMAN_REVIEW` | `UNDER_REVIEW` | N/A | Draft review |
| **Review State:** `APPROVED` / `PUBLISHED` | `VALIDATED` (four-eyes `approverId !== proposerId`; `STALE` on version bump) | `SEEDED_PENDING_VALIDATION` (tested in `seeded-attestations`) | `HUMAN_VALIDATED` |
