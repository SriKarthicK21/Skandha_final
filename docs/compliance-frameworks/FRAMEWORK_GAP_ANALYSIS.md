# SKANDA — ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE
## PHASE 0: FRAMEWORK GAP ANALYSIS & CROSS-PROGRAMME FINDINGS

**Document Identifier:** `SKD-CF-DOC-003`  
**Directive:** `SKANDA – ENTERPRISE REGULATORY COMPLIANCE FRAMEWORK ENGINE (v2)` (§0.3, §1.3, §4.3, §6–§15)  
**Operating Mode:** `MODE D (Phase 0 — Read-Only Source)`  
**Authoritative Database SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (UNMODIFIED)

---

## 1. Critical Cross-Programme & Integrity Findings (§1.3)

| Finding ID | Severity | Programme / Location | Direct Empirical Evidence & Impact |
| :--- | :---: | :--- | :--- |
| **`CF-F-01`** | **CRITICAL** | Catalog Fabrication / Traceability (`src/data/frameworkMasterCatalogData.ts:120,305,378,452,826`) | Static TS catalog marks `HIPAA_SECURITY_PRIVACY`, `PCI_DSS_V4_0_1`, `NIST_SP_800_53_R5`, and `CIS_CONTROLS_V8` as `status: 'ACTIVE'` (`LEVEL_5_CONTINUOUSLY_ASSURED` / `LEVEL_6_PRODUCTION_VERIFIED`) with synthetic/placeholder hexadecimal `sourceHash` values (e.g., `1234567890abcdef...`, `8f7e6d5c4b3a...`, `a1b2c3d4e5f6...`) that trace to no verified retrieved source file. |
| **`CF-F-02`** | **CRITICAL** | Licensed Content Governance (`src/data/frameworkMasterCatalogData.ts`, `src/data/iso27001_2022_masterControls.ts`, `server/services/controlMapping/frameworkRequirementRepository.ts:75`) | Commercial/licensed framework metadata/summaries (PCI DSS, CIS Controls, ISO 27001/27701/42001) are bundled in `src/data/` and seeded without recorded commercial licence agreements (`PCI_DSS` & `CIS_CONTROLS` remain **`BLOCKED_ON_LICENSED_SOURCE`** under §3.2). |
| **`CF-F-03`** | **CRITICAL** | Shared RBAC Escalation (`server/rbac/permissions.ts:636-637`, tracked in `PROD_001` / `HR01`) | `mapLegacyRoleToCanonical()` defaults unknown roles to `ROLES.GRC_ANALYST` (`24` permissions including `12` write/operational rights; explicitly tested as expected in `tests/rbac-authorization.test.ts`). Blocks all tenant-isolation and authorization release gates until `AIG-DEC-007` is resolved. |
| **`CF-F-04`** | **CRITICAL** | Cross-Programme Claim Contradiction (`docs/landing-transformation/stage-1-5/SKANDA_STAGE_1_5_SECURITY_CLAIMS_REVIEW.md:40-42` vs `src/components/landing/landingContent.ts:325-359`) | Stage 1.5 claims review lists `FW-HIPAA-SEC` and `FW-PCI-DSS` as **`Available`** (`VERIFIED`), directly contradicting the active landing page `landingContent.ts` (`IN_DEVELOPMENT`), `SKANDA_Framework_Support_Matrix.md` (`IN_DEVELOPMENT`), and actual codebase state (`PARTIALLY_IMPLEMENTED` / catalog stub only). Landing claim correction owner is unassigned (§20). |
| **`CF-F-05`** | **HIGH** | Simulated Continuous Connectors (`server/connectors/TelemetryConnectors.ts`) | All 11 enterprise connectors (`AwsSecurityHubConnector`, `MicrosoftEntraIdConnector`, `AzureDefenderConnector`, `MicrosoftSentinelConnector`, `OktaScimConnector`, `ServiceNowCmdbConnector`, `QualysVulnerabilityConnector`, `TenableIoConnector`, `DefenderForEndpointConnector`, `JiraServiceDeskConnector`, `GitHubGateConnector`) lack real HTTP `fetch()` calls and generate simulated responses with `Math.random()`. Only `GitHubMonitoringConnector.ts` uses `fetch()`. Automated continuous compliance claims for HIPAA/PCI/800-53/CIS lack validated signals today (§10). |
| **`CF-F-06`** | **HIGH** | Database Migration Collision & Runtime DDL (`server/db/migrations/`, `server/db/sqliteManager.ts`, `ZtnaRepository.ts`) | Applied migrations end at `016`. Migration `017` is used by PPG (`docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql`) unapplied to `server/db/migrations/`; `018` collides between `tests/onboarding/migration-018-rehearsal.test.ts` and `docs/ai-guardian/proposed-migrations/018..021`. `SqliteManager` + ZTNA repos use runtime `CREATE TABLE IF NOT EXISTS` / `ensureSchema()`, and SQLite provides zero database-enforced PostgreSQL RLS. |
| **`CF-F-07`** | **HIGH** | Client RAG Authorization & Live LLM Gaps (`src/services/masRAGKnowledgeService.ts`, `PPG_004A/LIVE_AI_PROVIDER_EXECUTION_REPORT.md`) | `GEMINI_API_KEY` is `UNSET` (`LIVE_PROVIDER_VERIFICATION: BLOCKED`). Static client RAG services lack document-level tenant ACLs or licence-tier retrieval filtering (§3.4, §11). |
| **`CF-F-08`** | **HIGH** | Unblocked Predecessor TypeScript Failure (`npm run lint` / `tsc --noEmit`) | Baseline `tsc --noEmit` fails with pre-existing type errors in unrelated test files (`tests/live-monitoring-data-integrity.test.ts`, `tests/map-visualization.test.ts`, `tests/policy-procedure-completion.test.ts`). |

---

## 2. Domain-Specific Functional Gaps (Per Programme Scope §5–§15)

### 2.1 Global Registry & Versioning Gaps (Sprint 2)
- `src/data/frameworkMasterCatalogData.ts` is hardcoded frontend TypeScript with blended readiness percentages (`evidenceCoveragePercent`, `automationCoveragePercent`), disconnected from UCME `cm_framework_versions` (`server/services/controlMapping/frameworkRequirementRepository.ts`).
- No end-to-end 14-step regulatory change workflow UI/service binding publication, effective, and compliance dates separately or auto-flagging impacted tenant assessments, mappings (`STALE`), and policies on version upgrade (§13).
- `UCME-1D-2` (Catalogue Governance & Association Model) and `UCME-1E.0` (`Onboarding`) remain unimplemented / `GATE_FAILED` in `docs/ucme/phase1/PHASE_STATUS.md`.

### 2.2 Framework Module Gaps (Sprints 3–6)
- **HIPAA (Sprint 3):** Zero Privacy Rule / Security Rule / Breach Notification / HITECH CFR-hashed import (`SRC-HIPAA-01` not fetched), no Required vs. Addressable documented rationale workflow, no HHS risk-factor breach assessment workflow, no 10 healthcare risk scenario catalog wired to UCME controls, and zero state-law jurisdiction layer (`SRC-HIPAA-STATE` not provided).
- **PCI DSS (Sprint 4):** Zero licensed v4.0.1 hierarchy/testing-procedure import (`BLOCKED_ON_LICENSED_SOURCE`), no Defined vs. Customized Approach / Compensating Controls / Targeted Risk Analysis workflow, no SAQ/ROC/AOC owner-template workflow, no CDE scoping & segmentation validation workflow, and compliance scoring lacks PCI's pass/fail-per-requirement model (`readinessEngine.ts` uses percentage readiness).
- **NIST SP 800-53 (Sprint 5):** Zero machine-readable OSCAL SP 800-53 Rev. 5 / 5.2.0 / 800-53B / 800-53A import/export pipeline or schema validator (no approved OSCAL tooling in `package.json`), no tailoring / parameter (ODP) / inheritance model (common/system-specific/hybrid), and no 7-step RMF workflow with SSP/SAP/SAR/POA&M generators.
- **CIS Controls (Sprint 6):** Zero licensed v8.1 safeguards import (`BLOCKED_ON_LICENSED_SOURCE`), no IG1/IG2/IG3 asset-class profiling recommendation workflow, and no safeguard-level evidence/maturity tracker separated by real vs. manual telemetry.

### 2.3 Cross-Framework Mapping, Unified Assessment, Evidence & Regulated Data (Sprints 7–9)
- **Mapping Engine:** UCME `types.ts` lacks explicit `SUPERSET` / `SUBSET` NIST IR 8278 semantics and `STALE`-on-import cascade triggers across UI (`MappingExplorer.tsx` displays mock static columns from `MappingExplorerEngine.ts`).
- **Evidence Hub & Regulated Data Screening (§9):** `SecureEvidencePipelineService.ts` performs MIME sniffing, 50 MB size checks, extension blocklist, and EICAR antivirus signature checks, **but has zero PHI / PAN / SAD upload screening (Luhn card check / PHI detector) to reject, redact, or quarantine regulated data** per the default stance (`not accepted, with screening`).
- **Compliance UI (§12):** Hardcoded UI percentages and catalog coverage metrics appear in static TypeScript files (`frameworkMasterCatalogData.ts`, `FrameworkReadinessTable.tsx`, `ComplianceHealthService.ts`) rather than live persisted `readinessEngine.ts` calculations bound to tenant scope and framework version.
