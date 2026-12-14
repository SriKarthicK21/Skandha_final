> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *Programme: SKD-SSDF-PRG-001 | Execution: SKD-SSDF-EXEC-002*

# Claim Verification Register (`CLAIM_VERIFICATION_REGISTER`)

| Control field | Value |
|---|---|
| Document ID | `SKD-SSDF-REG-CVR` |
| Version | `1.0` |
| Status | `FOR REVIEW` |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |
| Source Audited | `SKD-SSDF-WRK-001_Phase0_Discovery.md` `v0.9` (SHA-256 `42057205bf74cb26407032bbd66ce0b8ad7a745ee426f5c176509f545b29e1d5`) |

## Revision History

| Version | Date | Author | Summary |
|---|---|---|---|
| `1.0` | `2026-12-02` | Skanda SSDG Programme | Extracted and verified 30 repository/external claims from Phase 0 Discovery `v0.9`. |

---

## Verification Register (`CVR-001` – `CVR-030`)

| CVR ID | Phase 0 Claim (from `SKD-SSDF-WRK-001` v0.9) | Status | Repository / Source Evidence | Notes & Discrepancy Ref |
|---|---|---|---|---|
| `CVR-001` | `https://www.iso.org/standard/93532.html` blocked by Cloudflare `403 Cf-Mitigated: challenge`; no licensed PDF/clause index attached | `CONFIRMED` | `iso_93532_page.html` (SHA-256 `108c6b560b0e23419f75f5a7e979274e82ac777ef7dae84640df1f9cb0f30f9f`); `HTTP/1.1 403 Forbidden` | Provisional Mode mandatory |
| `CVR-002` | NIST SP 800-218 v1.1 final baseline; v1.2 (`SP 800-218r1` IPD Dec 2025) unfinalised | `CONFIRMED` | `nist_sp800_218_page.html` (`2f4c01a7...230f`) & `nist_ssdf_page.html` (`c3c1926d...224`) | Grounded |
| `CVR-003` | Crosswalk versions: CSF 2.0, 27001:2022 + Amd 1:2024, 27002:2022, ASVS 5.0.0, Top 10:2025, SAMM v2.1, CIS v8.1, SLSA v1.1, PCI DSS v4.0.1, EU CRA 2024/2847 | `CONFIRMED` | Grounded external lookups `2026-12-02` | Version pinning verified |
| `CVR-004` | Frontend stack: React `^19.0.1`, Vite `^6.2.3` (`6.4.5` installed), TypeScript `~5.8.2` (`strict: false`), Tailwind CSS `4.1.14` | `CONFIRMED` | `package.json`, `tsconfig.json` | Grounded |
| `CVR-005` | Tooling libraries installed: `docx` `^9.12.0` (`9.15.0` installed), `jszip` `^3.10.1` (`3.10.2` installed), `@resvg/resvg-js ^2.6.2`; `python.exe` absent | `CONFIRMED` | `package.json`, `node_modules/jszip/package.json`, `node_modules/docx/package.json`, Python check exit 1 | JSZip available in repo dependency tree (§5.2 unblocked) |
| `CVR-006` | Backend stack: Express `^4.21.2`, `tsx ^4.21.0`, `esbuild ^0.25.0`, Node v26.13.0, Electron `31.0.0`, `pg ^8.23.0`, `mysql2 ^3.24.6` | `CONFIRMED` | `package.json`, `server.ts`, `electron/` | Grounded |
| `CVR-007` | CI/CD & tests: No `.github/workflows/` (`GH_WORKFLOWS=NONE`); `vitest` (`test:ui`) + `tsx` scripts exist | `CONFIRMED` | Directory check `.github/workflows`, `package.json` `scripts` | Grounded |
| `CVR-008` | `src/navigation/navConfig.ts` defines 10 top-level `NAV_DESTINATIONS` mapped to lazy workspaces in `src/App.tsx` | `CONFIRMED` | `src/navigation/navConfig.ts:60-226`, `src/App.tsx:44-53` | Re-verified in full |
| `CVR-009` | PostgreSQL shared-schema row-level tenancy enforced with `FORCE ROW LEVEL SECURITY` using `app.current_tenant_id` (`002`, `014`, `015`) | `CHANGED` | `server/db/migrations/002_rls_policies.sql`..`017` | **Nuance/Gap (`DSC-02`):** `003` and `004` enable RLS WITHOUT `FORCE ROW LEVEL SECURITY`; `002`/`003` use `::UUID` while `013`–`017` use `TEXT` (`app.current_tenant_id`). No `CREATE ROLE`/`BYPASSRLS` in DDL (`UNVERIFIABLE` at DB runtime). |
| `CVR-010` | Tenant context propagation uses `SET LOCAL` / `set_config` for pooled connections | `CONFIRMED` | `server/lib/tenantGuard.ts:173-187`, `server/lib/DbConnector.ts` (`withTransaction`) | `withTenantScope` runs transaction-local `set_config('app.tenant_id', $1, true)` + `set_config('app.current_tenant_id', $1, true)`. |
| `CVR-011` | `PostgresConnectionManager.ts` tracks health & production fail-fast rules | `CHANGED` | `server/services/PostgresConnectionManager.ts:57-69` | Manages connectivity evaluation (`currentSchemaVersion = '003_enterprise_risk_os'`); actual `pg.Pool` queries live in `server/lib/DbConnector.ts` (`DSC-03`). |
| `CVR-012` | Migrations `001`–`017` exist; `017_pci_dss_and_hipaa_production.sql` is latest | `CONFIRMED` | `server/db/migrations/` listing (`001`..`017` + `rollback/`) | Grounded |
| `CVR-013` | `cm_business_activities`, `cm_common_control_objectives`, `cm_requirement_mappings` (6 relationship types) exist in `013`/`015`/`016` | `CONFIRMED` | `server/db/migrations/013`, `015`, `016` | Grounded |
| `CVR-014` | Local/desktop parity uses `server/db/sqliteManager.ts` (`better-sqlite3` / `node:sqlite`) and `grc_database.json` fallback with `ADR-007` fail-closed guard and zero RLS | `CONFIRMED` | `server/db/sqliteManager.ts:19-87`, `server/lib/tenantGuard.ts:11-15` | Requires explicit isolation design (`§12`). |
| `CVR-015` | No formal CQRS or message broker exists (`tenantSseHub.ts` provides in-memory SSE) | `CHANGED` | `server/db/migrations/001_canonical_schema.sql`, `002_rls_policies.sql:230`, `server/lib/tenantSseHub.ts` | **Important addition (`DSC-04`):** `outbox_events` PostgreSQL table ALREADY exists in `001`/`002` with `FORCE ROW LEVEL SECURITY`! |
| `CVR-016` | Auth uses HMAC-SHA256 JWT (`JWT_SECRET >= 32` in prod), `AuthSessionService`, `authenticateTenant`, `rejectTenantMismatch`, `scimRoutes.ts` | `CONFIRMED` | `server/middleware/authMiddleware.ts:14-99`, `server/lib/tenantGuard.ts:110-165` | Grounded |
| `CVR-017` | RBAC defines 7 canonical `ROLES` (`SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`, `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER`), lacking engineering personas | `CONFIRMED` | `server/rbac/permissions.ts:156-166` | Also note legacy UI code checks `SUPER_ADMIN` / `PLATFORM_AUDITOR` in `FindingsCAPAModule.tsx:54-56` (`DSC-05`). |
| `CVR-018` | `FrameworkFactoryEngine.ts`, `frameworkFactoryRoutes.ts`, `controlMappingRoutes.ts` exist; ISO/IEC 26585 absent from `frameworkMasterCatalogData.ts` | `CONFIRMED` | `server/frameworkFactoryRoutes.ts`, `server/controlMappingRoutes.ts`, `src/data/frameworkMasterCatalogData.ts` | Grounded |
| `CVR-019` | Governance, Assessment, Risk, Policy, CAPA, Exceptions, Audit Clean Room & Binder exist | `CONFIRMED` | `governanceFoundationRoutes.ts`, `assessmentV2Routes.ts`, `enterpriseRiskRoutes.ts`, `policyGovernanceRoutes.ts`, `CapaLifecycleEngine.ts`, `SecurityExceptionsModule.tsx`, `AuditorCleanRoomService.ts`, `AuditorDigitalBinderService.ts`, `WorkflowsModule.tsx` | Note `WorkflowsModule.tsx:54` sends `x-tenant-id` header client-side while `authenticateTenant` ignores headers (`DSC-06`). |
| `CVR-020` | `CryptographicWormLedger.ts` implements RFC 6962 SHA-256 Merkle tree append-only blocks; `EnterpriseAuditService.ts` implements `ADR-008` ledger | `CONFIRMED` | `server/services/CryptographicWormLedger.ts:1-80`, `server.ts:100` | Currently singleton in-memory `blocks[]` over `CanonicalComplianceEvidence[]` (`DSC-07` — verify persistence backing before relying on it for D06!). |
| `CVR-021` | `ITelemetryConnector.ts`, `GitHubMonitoringConnector.ts`, `TelemetryIngestionPipeline.ts`, `tenantSseHub.ts` exist; SARIF/SBOM/VEX/Sigstore/KEV missing | `CONFIRMED` | `server/connectors/`, `server/services/TelemetryIngestionPipeline.ts`, `server/lib/tenantSseHub.ts` | Verified absent from codebase |
| `CVR-022` | `server/services/masRAGKnowledgeService.ts` referenced in earlier assumptions | `NOT FOUND` | Node filesystem check + recursive search across `server/` | Confirmed absent (`DSC-01`); AI regulatory grounding lives in `AIRegulatoryCopilotService.ts` |
| `CVR-023` | AI Gateway (`ModelRegistry.ts`, `OutboundDataProtection.ts`, `ProviderRouter.ts`, `QuotaManager.ts`, `UsageAndCostLedger.ts`) & `@google/genai` exist with `authenticateAiTenant` | `CONFIRMED` | `server/services/ai/gateway/*`, `server/middleware/aiAccess.ts`, `tests/ai-guardian/*` | Notice `ModelRegistry.ts:52-78` marks `gemini-3.1-pro-preview` & `gemini-3.8-flash` `PENDING_APPROVAL` for `PUBLIC`/`INTERNAL` only, and **no `pgvector`/vector store exists** (`DSC-08`). |
| `CVR-024` | `MOD-D` (Security Requirements Management) classified as `NEW` | `CHANGED` | `src/components/modules/SupportingModules.tsx` (`RequirementsModule`), `src/data/frameworkRequirementsMasterData.ts`, `server/db/migrations/013`/`015` | Propose reclassifying **`MOD-D` -> `EXTEND`** (`RequirementsModule` / `cm_common_control_objectives` UI extension, avoiding duplicate requirements engine). |
| `CVR-025` | `MOD-E` (Security Architecture & Threat Modelling) classified as `NEW` | `CONFIRMED` | Search confirms zero Threat Model / STRIDE / Attack-Surface / ADR registry in `src/`/`server/` | Confirmed `NEW` service/entity under existing `risks_controls` nav |
| `CVR-026` | `MOD-G` (Software Supply Chain Security) classified as `NEW` | `CONFIRMED` | Search confirms zero CycloneDX/SPDX/Sigstore/in-toto parsers in `server/` | Confirmed `NEW` service under existing `monitoring` / `ThirdPartyAssetsWorkspace` |
| `CVR-027` | `MOD-I` (Vulnerability Management) classified as `NEW` | `CONFIRMED` *(with UI clarification)* | Zero canonical `Vulnerability` / CVE/KEV/EPSS/VEX store in `server/` (`ThreatIntelWorkspace.tsx` wraps `SkandaIntelligenceWorkspace`, `FindingsCAPAModule.tsx` handles audit findings) | Core Vulnerability service/repo is `NEW`; surfaced inside existing `ThreatIntelWorkspace` / `FindingsCAPAModule` navigation |
| `CVR-028` | All other 12 modules (`MOD-A` REUSE; `MOD-B,C,F,H,J,K,L,M,N,O,P` EXTEND) reuse existing Skanda foundations | `CONFIRMED` | Verified across `server/` and `src/components/` | Grounded |
| `CVR-029` | Azure Key Vault, Entra ID native SDK, Azure Monitor / Application Insights not present in repo | `CONFIRMED` | `package.json` dependencies & `server/` search | Evaluate via ADRs in D08 rather than assuming |
| `CVR-030` | PostgreSQL `BYPASSRLS` privilege and database role ownership in runtime DB | `UNVERIFIABLE` | `server/db/migrations/*.sql` contain zero `CREATE ROLE` / `BYPASSRLS` DDL | Must be enforced explicitly as non-negotiable deployment/ADR requirement in D08 & D10 |
