# D01 — Repository Baseline and Safety Report

| Field | Value |
|---|---|
| Deliverable | `D01` — Repository Baseline and Safety Report |
| Programme | `SKANDA-FRAMEWORK-001 · v2.0` (Stage S1: Discovery and Source Inventory) |
| Date | 2026-12-10 |
| Execution Mode | Read-only discovery on code, schema, migrations, and catalogues; documentation authored only in `docs/framework-intelligence/` |
| Author | Lead Architect & Engineering Agent (Stage S1) |
| Approval Status | `PENDING_HUMAN_REVIEW` (Stage S1 Exit Gate) |

---

## 1. Repository & Git Baseline (Pre-Run State)

Every Git check in Stage S1 was executed read-only with `git -c gc.auto=0 --no-optional-locks` and `GIT_OPTIONAL_LOCKS=0`.

| Property | Observed Value |
|---|---|
| Repository root | `c:\Users\karthikeyan.j\Downloads\Skandha` |
| Active branch | `ai-guardian/gate-3b` |
| HEAD commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| `.git/index` SHA-256 (pre-run) | `112e168b09bcea83723e7d81ebf7957f1a19d4a1fe6162c6518af183def64ed8` |
| Status entries (pre-run) | `443` total entries (`9` staged, `150` unstaged, `287` untracked, `3` mixed `MM` entries) |
| Mixed (`MM`) files | `package.json`, `server.ts`, `src/context/GRCContext.tsx` |
| Staged (`A`/`M`/`MM`) files | `9` entries including `server/lib/persistenceKeyGuard.ts`, `server/lib/tenantGuard.ts`, `server/middleware/aiAccess.ts`, `tests/ai-guardian/persistence-tenant-isolation.test.ts` |
| Active/registered worktrees (`6`) | Main checkout (`eaa2b34`), `scratch/skanda-aig-exec002` (`eaa2b34`, `aig-exec-002-integration`), `Skandha-worktrees/fw-eng-001` (`8f53e55`, `feature/fw-eng-001`), `Skandha-worktrees/eng-unblock-002` (`26344d8`, `integration/eng-unblock-002`), plus `2` prunable kilo pool entries |
| Registered branches | `ai-guardian/aig-0`, `ai-guardian/gate-3a`, `ai-guardian/gate-3b`, `aig-exec-002-integration`, `feat/control-mapping-engine`, `feature/fw-eng-001`, `integration/eng-unblock-002`, `master`, `phase-0/containment` |

**Unmerged Work Observation:** Substantial framework work (including NIST SP 800-53 Rev. 5, CIS Controls v8, landing catalogue updates, and onboarding/platform fixes) resides on sibling branches/worktrees (`feature/fw-eng-001` at `8f53e55`, `integration/eng-unblock-002` at `26344d8`) and in `docs/ssdf/`, `docs/compliance-frameworks/`, `docs/control-mapping/`, and `docs/ucme/`. None of that work has been merged to `ai-guardian/gate-3b`.

---

## 2. Current Platform Architecture (Section 5.1 Baseline)

### 2.1 Application Topology
- **Runtime & Stack:** Monolithic Node.js/TypeScript Express server (`server.ts`, `7,400+` lines) serving both `/api/*` + `/api/v1/*` + `/api/v2/*` routers (`36` route modules in `server/` and `server/routes/`) and a React/Vite/Tailwind SPA (`src/`, `58` component subdirectories, `59` modules in `src/components/modules/`), plus an optional Electron desktop build target (`electron/`).
- **Primary Dependencies (`package.json`):** `express`, `pg`, `mysql2`, `docx`, `jspdf`, `pptxgenjs`, `jszip`, `@google/genai`, `recharts`, `d3`, `i18next`, `react`, `react-dom`, `lucide-react`. Embedded `node:sqlite` (`DatabaseSync`) provides the default local relational store (`data/skanda.sqlite`).
- **Missing Ingestion/Cloud Libraries:** `package.json` contains **zero** PDF parsing/OCR packages (`pdf-parse`, `pdfjs-dist`, `@azure/ai-form-recognizer`), **zero** cloud SDKs (`@azure/*`, AWS/GCP SDKs), and **zero** message broker clients (`kafkajs`, `amqplib`). Note also a stray dependency key `"22"` listed in `package.json` `dependencies`.

### 2.2 Three Disconnected Compliance Engine Silos
Discovery revealed three parallel, unintegrated implementations for framework registries, controls, and crosswalks:
1. **`FrameworkFactoryEngine` (`server/services/regulatory/FrameworkFactoryEngine.ts`, `818` lines):**
   - Reads static TypeScript arrays in `src/data/frameworkMasterCatalogData.ts` (`26` frameworks, `1,695` lines) and `src/data/frameworkRequirementsMasterData.ts` (`63` sections across `10` frameworks, `485` lines).
   - Stores ingestion jobs strictly in an in-memory `Map` seeded with a single synthetic job (`JOB-INGEST-DORA-2025`, fake hash `d0a1b2c3...`).
   - Frontend component `FrameworkIngestionView.tsx` calls an in-browser instance of `FrameworkFactoryEngine` directly and generates fake `SHA256_` strings via `Math.random()`.
2. **`CrossFrameworkComplianceEngine` (`src/services/compliance/CrossFrameworkComplianceEngine.ts`, `1,321` lines):**
   - Maintains an in-memory `Map<string, TenantDataPartition>` pre-seeded with `15` mappings and `5` synthetic evidence artefacts per tenant (previously flagged as P0 finding `CM-P0-01` in `docs/control-mapping/01-existing-control-mapping-audit.md`), ignoring Postgres migration `009_cross_framework_compliance_engine.sql` + `014_fix_cross_framework_rls.sql`.
3. **Unified Control Mapping Engine — UCME (`server/services/controlMapping/`, `20` files):**
   - Backed by SQLite (`server/db/sqliteManager.ts`, `1,524` lines) with matching PostgreSQL schema migrations (`013_control_mapping_engine.sql`, `015_unified_control_mapping_foundation.sql`, `016_ucme_library_and_import_governance.sql`).
   - Implements a `12`-state governed import pipeline (`importJobRepository.ts`, `stateMachine.ts`, `validators.ts`, `fileSecurity.ts`, `canonicalHasher.ts`, `duplicateDetector.ts`), four-eyes approval bound to canonical SHA-256, `licenceClass` fields (`PUBLIC_DOMAIN`, `STATUTORY_PROTECTED`, `RESTRICTED_COMMERCIAL`, `IDENTIFIERS_ONLY`, `PARAPHRASE_ONLY`), and mathematical readiness scoring (`readinessEngine.ts`).
   - **Critical limitations:** Only seeds `4` frameworks (`iso-27001`, `soc-2`, `iso-42001`, `nist-csf`); accepts only `.json` and `.csv` (`FILE_SECURITY_CONSTRAINTS` max `10 MB` / `5,000` records, no PDF/OSCAL adapter); default `DefaultUnconfiguredScanner` returns `NOT_SCANNED`; disconnected from `FrameworkFactoryEngine` and `PostgresConnectionManager`.

### 2.3 Data Layer, Migrations & Multi-Tenancy Isolation
- **PostgreSQL vs JSON/SQLite Split:** `PostgresConnectionManager.ts` enforces fail-fast startup in `NODE_ENV=production` if Postgres is unavailable, yet `PostgresGrcRepository.ts` (`163` lines) does **not** execute `pg` queries (`pool` calls = `0`); every sub-repository delegates to `JsonGrcRepository` (`data/grc_database.json`) while checking `assertPersistenceMode()` only on `tenants`. Real `pg` imports exist solely in `server/lib/DbConnector.ts`, `server/lib/tenantGuard.ts`, `server/repositories/LiveMonitoringRepository.ts`, `PolicyRepository.ts`, `QuestionnaireRepository.ts`, and `tests/control-mapping/migration-013.pg.test.ts`.
- **SQL Migrations (`001`–`017`):**
  - Full `ENABLE` + `FORCE ROW LEVEL SECURITY` on `18` core tables in `002_rls_policies.sql`, plus `014` (`cross_framework_mappings` fix) and `015` (`cm_business_activities` only).
  - Partial/missing `FORCE RLS` in `003` (`7` tables, `0 FORCE`), `004` (`6` of `7` RLS, `0 FORCE`), `005` (`9` RLS, `0 FORCE`), `009` (`5` RLS, `0 FORCE`), `013` (`3` of `17` tables), `016` (`2` RLS, `0 FORCE`).
  - Zero Postgres RLS policies on `006`, `007`, `008` (partial), `010`, `011` (`soa_baselines`, `management_reviews`, `capa_*`), `012` (`11` `ztna_*` tables), and `017` (`11` `pci_*` / `hipaa_*` tables).
  - Rehearsal test `tests/onboarding/migration-018-rehearsal.test.ts` targets a future `018` migration not yet present in `server/db/migrations/`.

### 2.4 Security, IAM, RBAC & Secrets
- **API Auth Policy (`server/lib/apiAuthPolicy.ts`):** Secure-by-default unless `SKANDA_ENFORCE_AUTH=0` is explicitly set in non-production (`NODE_ENV=production` refuses opt-out).
- **JWT Tenant Context (`server/middleware/authMiddleware.ts`):** HMAC-SHA256 verification; production fails fast without `JWT_SECRET >= 32` chars; dev/test generates persistent `data/.dev-jwt-secret`.
- **RBAC (`server/rbac/permissions.ts`):** Defines `7` canonical roles: `SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER`.
- **Route Authorisation Gaps:** While `controlMappingRoutes.ts`, `apiV1Routes.ts`, `canonicalGrcRoutes.ts`, `enterpriseRiskRoutes.ts`, `hipaaRoutes.ts`, `iso42001Routes.ts`, `liveMonitoringRoutes.ts`, `pciDssRoutes.ts`, `questionnaireIntelligenceRoutes.ts`, `ztnaRoutes.ts`, and `ztnaDecisionRoutes.ts` invoke `requirePermission` / `PolicyRegistry`, several domain routers apply `authenticateTenant` without `requirePermission` (`frameworkFactoryRoutes.ts`, `crossFrameworkComplianceRoutes.ts`, `governanceFoundationRoutes.ts`, `policyGovernanceRoutes.ts`, `tprmRoutes.ts`, `discoveryRoutes.ts`, `implementationRoutes.ts`, `telemetryMonitoringRoutes.ts`), and `canonicalGrcRoutes.ts:37` retains a legacy `'tenant-acme-corp'` fallback when auth enforcement is off.
- **Secrets Management:** `EnterpriseSecretsManager.ts` and `AzureKeyVaultProviderContract.ts` define interfaces and local dev encryption, but no real `@azure/keyvault-secrets` SDK is installed.
- **Document Security:** `DocumentExtractionService.ts` checks `25 MB` max size, MIME allowlist (`PDF/PNG/JPEG/TIFF`), binary magic numbers, EICAR AV hook (`SecureEvidencePipelineService`), SHA-256 hashing, and `5` prompt-injection regexes — **however**, step 5 reads raw binary as UTF-8 (`buffer.toString('utf-8')`) without a PDF parser and returns hardcoded fake JSON (`CloudMetrics Global Analytics Inc`, `ISMS-2026-SG-9941`).

### 2.5 Operations & Quality Tooling
- **CI/CD & IaC:** `.github/workflows/` has `0` files; repository root contains `0` Dockerfiles, Bicep, Terraform, or Kubernetes manifests (`dockerIacFiles: []`).
- **Storage & Backup:** Evidence files are stored locally under `data/evidence_vault` via `SecureEvidenceService.ts`; zero object-storage SDKs (`@azure/storage-blob` / S3) are installed.
- **Test Suite Footprint:** `120` files exist under `tests/`, covering unit/integration/UI (`vitest run`, `tsx tests/...`) and AI Guardian / ZTNA / UCME (`8` files in `tests/control-mapping/`). Not re-executed during read-only S1.

---

## 3. Repository Protection & Non-Interference Rules (S1–S4)

1. **Preserve Dirty Working Tree (`443` entries):** Never run `git reset`, `git clean`, `git checkout --`, `git stash`, or alter `.git/index` (`112e168b...`). Any S3+ build work must occur in a newly approved isolated git worktree after human sign-off.
2. **AI Guardian & ZTNA Out of Scope for Modification:** Files under `server/services/aiGuardian/`, `tests/ai-guardian/`, `server/services/ztna/`, `server/ztna*`, and `src/components/ztna/` are strictly protected; integration occurs only via read/event contracts.
3. **Live Runtime Data Protection:** Never mutate `data/skanda.sqlite` or `data/*.json` during architecture/design phases (`S1`/`S2`) or test runs (use disposable SQLite / ephemeral Postgres DBs only).
4. **Migration Numbering Discipline:** Coordinate next sequential migration numbers (`018+`) with `tests/onboarding/migration-018-rehearsal.test.ts` and unmerged `feature/fw-eng-001` artefacts before proposing DDL.
