> **PROVISIONAL — PENDING CONFIRMATION AGAINST LICENSED ISO/IEC 26585:2026**
> *All `SSDF-*` identifiers in this blueprint are Skanda internal identifiers, not ISO identifiers.*

# SKD-SSDF-WRK-001 — Phase 0 Discovery, Verification & Reuse Analysis

| Field | Value |
|---|---|
| **Document ID** | `SKD-SSDF-WRK-001` |
| **Version** | `v0.9` *(Provisional Mode)* |
| **Prompt Reference** | `SKD-SSDF-PRM-001` v2.0 |
| **Prepared Date** | `2026-12-02` |
| **Operating Mode** | **Provisional Mode** *(No licensed ISO/IEC 26585:2026 PDF or human clause index provided)* |
| **Output Language Convention** | **British English** (`organisation`, `authorisation`, `standardised`, `practitioner` — consistent with Skanda UI copy) |
| **Repository Access** | Read-only inspection of `c:\Users\karthikeyan.j\Downloads\Skandha` (`HEAD: eaa2b34d3d93b146103a89ae620033d7f239e9f8`, `ai-guardian/gate-3b`); zero code edits made |

---

## 1. Operating Mode & Source Verification Results (§4.1, §4.4, §7.8)

### 1.1 ISO/IEC 26585:2026 Primary Source Status
- **Direct Check (`https://www.iso.org/standard/93532.html`, `2026-12-01T12:39:38Z`):** Blocked by Cloudflare managed anti-bot gate (`HTTP/1.1 403 Forbidden`, `Cf-Mitigated: challenge`; captured challenge HTML SHA-256 `108c6b560b0e23419f75f5a7e979274e82ac777ef7dae84640df1f9cb0f30f9f`).
- **Licensed Text / Clause Index:** None attached in this engagement.
- **Resulting Mode:** **Provisional Mode (`v0.9`)**. Every ISO-attributed item will carry `[ISO-CONFIRM]`, practices will be described as outcome-focused practices rather than mandatory `"shall"` requirements, no maturity or conformity claims will be attributed to ISO/IEC 26585, and every unverified clause/normative-verb/edition/stage item enters the **Confirmation Log (`CNF-*`)** below.

### 1.2 Supplementary & Crosswalk Framework Version Verification (`2026-12-02`)

| Framework | Prompt Baseline | Verified Current State (`2026-12-02`) | Evidence / Capture |
|---|---|---|---|
| **NIST SP 800-218 (SSDF)** | v1.1 final (Feb 2022); note v1.2 draft (Dec 2025) separately | **Verified:** v1.1 remains current official final baseline (`SP 800-218`); v1.2 (`SP 800-218r1` IPD released `2025-12-17`, comment window closed `2026-01-30`) remains unfinalised draft — excluded from ISO baseline, cited only as clearly labelled supplementary guidance. | Direct captures `nist_sp800_218_page.html` (`2f4c01a7...230f`) & `nist_ssdf_page.html` (`c3c1926d...224`) + web check |
| **NIST CSF** | 2.0 | **Verified:** `2.0` (February 2024; 6 functions incl. Govern). | Grounded `2026-12-02` |
| **ISO/IEC 27001 / 27002** | 27001:2022 (+ Amd 1:2024); 27002:2022 | **Verified:** `ISO/IEC 27001:2022` + `Amd 1:2024` (Feb 2024); `ISO/IEC 27002:2022`. | Grounded `2026-12-02` |
| **OWASP ASVS / Top 10 / SAMM** | ASVS 5.0; Top 10 2025; SAMM v2.x | **Verified:** `OWASP ASVS v5.0.0` (May 2025); `OWASP Top 10:2025`; `OWASP SAMM v2.1`. | Grounded `2026-12-02` |
| **CIS Controls** | v8.1 | **Verified:** `v8.1` (June 2024; aligns with NIST CSF 2.0; Control 16 Application Software Security). | Grounded `2026-12-02` |
| **SLSA** | v1.x | **Verified:** `SLSA v1.1` (stable specification approved April 2025; iterative v1.2 drafts tracked separately). Pin D05 strictly to **`SLSA v1.1`**. | Grounded `2026-12-02` |
| **PCI DSS / SOC 2 / CRA** | PCI DSS v4.0.1; SOC 2 TSC (2017, rev. 2022); EU CRA | **Verified:** `PCI DSS v4.0.1` (June 2024); **EU CRA Regulation (EU) 2024/2847** vulnerability reporting active since `2026-09-11` (full application `2027-12-11`). | Grounded `2026-12-02` |
| **OWASP Top 10 for LLM Apps** | 2025 | Pin as `v2025` for Copilot security assurance (§7.10) — confirm exact sub-version in Phase 1. | Tracked in `CNF-05` |

---

## 2. Current-State Skanda Repository Discovery (Read-Only Grounding, §6.3)

### 2.1 Technology Stack & Build Tooling (`package.json`, `tsconfig.json`, `vite.config.ts`)
- **Frontend:** React `^19.0.1`, Vite `^6.2.3` (`6.4.5` installed), TypeScript `~5.8.2` (`strict: false`, `noUnusedLocals: false` in `tsconfig.json`), Tailwind CSS `4.1.14`, `lucide-react ^0.546.0`, `motion ^12.23.24`, `recharts ^3.10.1`, `d3 ^7.9.0`, `i18next ^26.7.1`, `docx ^9.12.0`, `jspdf ^4.2.1`, `pptxgenjs ^4.0.1`, `@resvg/resvg-js ^2.6.2`.
- **Backend:** Node.js (`v26.13.0` active host), Express `^4.21.2`, `tsx ^4.21.0`, `esbuild ^0.25.0` (bundles `server.ts` -> `dist/server.cjs`), optional Electron `31.0.0` desktop runtime (`electron/sqlite-desktop.js`).
- **Database Drivers:** `pg ^8.23.0` (PostgreSQL primary multi-tenant store), `mysql2 ^3.24.6`, SQLite via `better-sqlite3` / Node `node:sqlite` (`server/db/sqliteManager.ts` WAL mode + ADR-007 fail-closed guard).
- **Tooling Note for Blueprint Packaging:** Python (`python.exe`) is not available on this host, while Node `docx` (`9.12.0`), `jszip` (`3.10.1`), and `@resvg/resvg-js` (`2.6.2`) are installed cleanly for generating Phase 2–4 `.docx`, `.xlsx`, and `.png` diagrams.
- **CI/CD & Testing:** No `.github/workflows/` pipeline exists (`GH_WORKFLOWS=NONE`). Test scripts cover `vitest run` (`test:ui`), `test:ztna`, `test:tenant`, `test:control-mapping`, `test:ai-guardian`, and standalone `tsx` regression suites (`package.json`).

### 2.2 Solution Structure & Navigation (`src/navigation/navConfig.ts`, `src/App.tsx`)
- **Single Navigation Config (`navConfig.ts`):** `10` top-level `NAV_DESTINATIONS` (`home`, `compliance`, `organisation`, `risks_controls`, `evidence`, `audits`, `ai_governance`, `monitoring`, `reports`, `admin`) mapped to workspace/module components via `src/App.tsx` lazy routes (`ComplianceWorkspace`, `GovernanceWorkspace`, `RiskWorkspace`, `ControlsEvidenceWorkspace`, `AuditAssuranceWorkspace`, `ThirdPartyAssetsWorkspace`, `SkandaIntelligenceWorkspace`, `ReportsIntelligenceWorkspace`, `LiveMonitoringWorkspace`, `PlatformSettingsWorkspace`).
- **Existing Framework Integrations:** Already integrated into generic compliance/crosswalk/evidence workspaces plus specialist sub-views (`ISO27001*`, `ISO42001*`, `MASTRM*`, `DPDPActComplianceModule`, `hipaaRoutes`, `pciDssRoutes`).

### 2.3 Multi-Tenancy, Data Storage & SQL Migrations (`server/db/`, `server/services/`)
- **Tenancy Model:** Shared-schema PostgreSQL **row-level multi-tenancy** enforced via PostgreSQL **Row-Level Security (`FORCE ROW LEVEL SECURITY` in `002_rls_policies.sql`, `014`, `015`)** keyed on session GUCs `app.current_tenant_id` (`get_current_tenant_id()`) and `app.is_platform_admin`. Desktop/local mode uses SQLite (`sqliteManager.ts`) or atomic JSON store (`grc_database.json`) with `isSqliteBackendAvailable()` fail-closed checks (`ADR-007`).
- **Existing Migrations (`001`–`017`):**
  - Core unified control & mapping schema ALREADY exists in `013_control_mapping_engine.sql` (`cm_*` tables), `015_unified_control_mapping_foundation.sql` (`cm_business_activities`, `cm_common_control_objectives`, 6-relationship `cm_requirement_mappings` [`EQUIVALENT`, `DIRECT_ALIGNMENT`, `PARTIAL_ALIGNMENT`, `RELATED`, `DEPENDENT`, `NOT_EQUIVALENT`], `cm_applicability_decisions`, `cm_tenant_control_overrides`, `cm_tenant_control_version_history`), and `016_ucme_library_and_import_governance.sql`.
  - Migration `017_pci_dss_and_hipaa_production.sql` is the latest SQL file on disk; next SSG migrations must use non-colliding `CF-DEC-07`-allocated slots (`>= 019`).
- **Note on Prompt Brief Assumptions (§7.13 vs Codebase):**
  - Already in use: REST Express APIs, PostgreSQL RLS, `pg`, React/TypeScript SPA.
  - Not present (evaluate via ADRs rather than assuming): Azure Key Vault, Entra ID native SDK (SCIM exists via `scimRoutes.ts`, custom HMAC-SHA256 JWT exists), Azure Monitor / Application Insights, formal CQRS / cloud message broker (`tenantSseHub.ts` provides in-memory tenant-scoped SSE).

### 2.4 Identity, Auth & RBAC (`server/middleware/authMiddleware.ts`, `server/rbac/permissions.ts`)
- **Authentication:** Stateless-plus-session HMAC-SHA256 JWT (`JWT_SECRET >= 32` chars in prod, `skanda-grc-auth` / `skanda-grc-api`), `AuthSessionService`, fail-closed `authenticateTenant` extracting `tenantId` & `orgId` strictly from verified token, `rejectTenantMismatch` blocking body/header tenant spoofing, SCIM provisioning (`scimRoutes.ts`), and `deviceAuthMiddleware.ts`.
- **Canonical RBAC (`7` Roles):** `SUPER_ADMINISTRATOR`, `CISO`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR` (scoped engagement read/observation/evidence download only), `GRC_ADMINISTRATOR`, `GRC_ANALYST`, `EXECUTIVE_VIEWER` with default-deny dotted permission identifiers (`PERMISSIONS`).
- **Gap Identified for Scope B:** No engineering persona permissions or application/repo-scoped ABAC filtering (`AppSec Engineer`, `Engineering Manager`, `Developer / Security Champion`, `Release Manager`) currently exist in `server/rbac/permissions.ts`.

### 2.5 Existing GRC, Integration, Evidence, Audit & AI Capabilities
- **Framework Factory & Cross-Mapping:** `FrameworkFactoryEngine.ts` + `frameworkFactoryRoutes.ts` (`/api/v1/frameworks/*`, including `versions`, `requirements`, `controls`, `mappings`, `applicability`, `coverage`, `changes`, `assurance`, `import`, `assess`), `controlMappingRoutes.ts`, `CrossFrameworkCrosswalkModule.tsx`. Currently `ISO/IEC 26585` / `SSDF` is **absent** from `frameworkMasterCatalogData.ts` (`HAS_26585_IN_CATALOG = false`).
- **Assessment, Risk, Governance, Evidence, Audit & CAPA:** `assessmentV2Routes.ts`, `onboardingV2Routes.ts`, `governanceFoundationRoutes.ts`, `enterpriseRiskRoutes.ts` / `EnterpriseRiskIntelligenceEngine.ts`, `policyGenerationRoutes.ts` / `policyGovernanceRoutes.ts`, `CapaLifecycleEngine.ts` / `FindingsCAPAModule.tsx` / `RemediationDeskModule.tsx`, `SecurityExceptionsModule.tsx`, `AuditorCleanRoomService.ts`, `AuditorDigitalBinderService.ts`.
- **Evidence Immutability & Audit Ledger:** `CryptographicWormLedger.ts` (RFC 6962 SHA-256 Merkle tree append-only WORM blocks) + `EnterpriseAuditService.ts` (`ADR-008` durable ledger) + `SecureEvidenceService.ts`.
- **Connectors & Real-Time Telemetry:** `ITelemetryConnector.ts` + `GitHubMonitoringConnector.ts` + `TelemetryIngestionPipeline.ts` + `liveMonitoringRoutes.ts` + `/webhooks/incoming` connector-signature route + `tenantSseHub.ts`. Missing today: **SARIF 2.1.0 parser**, **CycloneDX / SPDX SBOM normaliser**, **CSAF/OpenVEX consumer**, **Sigstore / in-toto provenance verifier**, and **NVD / CISA KEV / EPSS / OSV vulnerability intelligence sync**.
- **AI Copilot & Guardrails:** `@google/genai` routed via `server/services/ai/gateway/` (`ModelRegistry`, `OutboundDataProtection`, `ProviderRouter`, `QuotaManager`, `UsageAndCostLedger`), protected by `authenticateAiTenant`, `buildTenantScopedAiCacheKey`, and `tests/ai-guardian/*` (`no-fabricated-enforcement`, `no-ai-content-in-logs`, `tenant-db-guard`, `tenant-stream-isolation`).

### 2.6 API Conventions
- Versioned `/api/v1/*` mounts (mirrored at `/api/*` for backward compatibility), Express JSON `{ success: boolean, ... }` responses, router-level `authenticateTenant`, fail-closed HTTP `401`/`403` error codes (`AUTH_TOKEN_MISSING`, `INSUFFICIENT_PERMISSIONS`, `AI_ROUTE_TENANT_MISMATCH_BLOCKED`).

---

## 3. Reuse / Extend / New Matrix (`MOD-A` – `MOD-P`, §6.4 & §7.9)

| Module ID | Module Name | Decision | Existing Foundation Reused | Extension / Net-New Delta Required | Nav Placement Proposal |
|---|---|---|---|---|---|
| `MOD-A` | Framework Management | **REUSE** | `frameworkFactoryRoutes.ts`, `FrameworkFactoryEngine.ts`, `015`/`016` migrations | Seed `ISO/IEC 26585` (`LEVEL_0` metadata-only until licensing cleared) + version tracking | Inside `compliance -> frameworks` (No new nav item) |
| `MOD-B` | SSDF Control Library | **EXTEND** | `ControlLibraryModule.tsx`, `013`/`015` `cm_*` tables, `CrossFrameworkCrosswalkModule.tsx` | Seed 42 `SSDF-*` practices, child `-Rnn` rows, `cm_requirement_mappings` (NIST SSDF / 27001 / ASVS / CIS / SLSA) | Inside `compliance` / `risks_controls` (No new nav item) |
| `MOD-C` | Secure SDLC Assessment | **EXTEND** | `assessmentV2Routes.ts`, `RiskAssessmentModule.tsx`, `onboardingV2Routes.ts` | Add application/project criticality scoping & 15-stage SSDLC gate checklist runner (`SDLC-01..15`) | Under `compliance -> gap_assessment` or `My Compliance` sub-tab |
| `MOD-D` | Security Requirements Management | **NEW (Feature Tab)** | `governanceFoundationRoutes.ts`, `ControlLibraryModule.tsx` | Tenant-scoped SDLC security requirements catalogue (infra/process/product) & project baseline inheritance | Sub-view under `risks_controls` (No top-level nav item) |
| `MOD-E` | Security Architecture & Threat Modelling | **NEW** | `AssetsModule.tsx`, `EnterpriseDocumentationEngine.ts` | Structured Threat Model / ADR / Attack-Surface registry linked to `Application/Project` & `SSDF-PROD-001..004` | Under `risks_controls` (justified by `7.1.x`/`7.2.1`) |
| `MOD-F` | Secure Coding Governance | **EXTEND** | `policyGovernanceRoutes.ts`, `PoliciesModule.tsx`, `StandardsTrainingHubModule.tsx` | ASVS 5.0 / Top 10:2025 coding-standard templates, security-champion registry, developer training competency ledger, AI coding assistant rules | Inside `governance` / `PoliciesModule` |
| `MOD-G` | Software Supply Chain Security | **NEW (Core Service + View)** | `ThirdPartyAssetsWorkspace.tsx`, `GitHubMonitoringConnector.ts` | New `Application/Repository/Release/SBOM/Attestation` entities, **CycloneDX/SPDX** parser, **Sigstore/in-toto** verification, OpenSSF Scorecard signals | Under `monitoring` or `ThirdPartyAssetsWorkspace` |
| `MOD-H` | DevSecOps Security Assessment | **EXTEND** | `TelemetryIngestionPipeline.ts`, `LiveSecurityScannerModule.tsx`, `liveMonitoringRoutes.ts` | Inbound **SARIF 2.1.0** connector, CI/CD blocking vs advisory gate engine (`GATE-xx`), OIDC/toolchain hardening checks | Inside `monitoring -> LiveIntegrationsHubModule` |
| `MOD-I` | Vulnerability Management | **NEW (Core Entity + Feed)** | `FindingsCAPAModule.tsx`, `ThreatIntelWorkspace.tsx`, `CapaLifecycleEngine.ts` | Canonical `Vulnerability` + `VulnerabilityOccurrence` + NVD/KEV/EPSS/OSV sync, CVSS v4.0/SSVC triage, VEX (CSAF/OpenVEX) & disclosure SLA (`72h` KEV, `7d/30d/90d/180d`) | Under `monitoring` / `risks_controls` (`ThreatIntelWorkspace` extension) |
| `MOD-J` | Evidence Management | **EXTEND** | `EvidenceCentreModule.tsx`, `CryptographicWormLedger.ts`, `SecureEvidenceService.ts` | Enforce mandatory SHA-256 ingest check + download re-verification (`EVD-001..`), freshness SLA windows, AV/malware upload scan hook | Reuse `evidence` nav destination (`EvidenceCentreModule`) |
| `MOD-K` | Risk Management Integration | **EXTEND** | `enterpriseRiskRoutes.ts`, `RiskWorkspace.tsx`, `RiskAssessmentModule.tsx`, `SecurityExceptionsModule.tsx` | Link `SSDF-*` gaps, CVEs, & time-bound break-glass gate exceptions (`RSK-SC-01..08`) to `5x5` matrix + CISO acceptance rules | Reuse `risks_controls` (`RiskWorkspace`) |
| `MOD-L` | Audit Management | **EXTEND** | `AuditAssuranceWorkspace.tsx`, `AuditorCleanRoomService.ts`, `AuditorDigitalBinderService.ts` | Pre-configured ISO/IEC 26585 + NIST SSDF sample-pack exporter, external auditor time-boxing & app-scope filtering | Reuse `audits` nav destination |
| `MOD-M` | Maturity Assessment | **EXTEND** | `CompliancePostureCalculator.ts`, `predictiveMaturityService.ts`, `ReadinessCertModule.tsx` | Deterministic L0–L5 engine capping self-attestation at L1 without validated evidence; domain/BU/org min+distribution aggregation + disclaimer | Sub-tab inside `compliance` / `ReadinessCertModule` |
| `MOD-N` | Remediation Management | **EXTEND** | `RemediationDeskModule.tsx`, `CapaLifecycleEngine.ts` | Link Jira/Azure Boards/ServiceNow bidirectional tickets + mandatory §8.3 RCA (`5-Whys`/CWE pattern eradication) feedback to SDLC | Reuse `risks_controls` (`RemediationDeskModule`) |
| `MOD-O` | Management Dashboard | **EXTEND** | `dashboardRoutes.ts`, `ReportsIntelligenceWorkspace.tsx`, `ComplianceHeatmap.tsx` | Add the 9 SSDF dashboard views & `KPI-xx` snapshot tables (excluding N/A from denominators, dual partial=0/0.5 views) | Inside existing `home` & `reports` destinations |
| `MOD-P` | AI-Powered SSDF Copilot | **EXTEND** | `server/services/ai/gateway/*`, `AIRegulatoryCopilotService.ts`, `authenticateAiTenant` | Strict 4-class action policy (`Deterministic`, `AI-assisted`, `AI-drafted`, `Prohibited`), evidence sanitisation/redaction, tenant kill switch & gold-set eval harness | Inside existing `ai_governance` / `AICopilotWidget` |

---

## 4. Initial Registers (§6.5)

### 4.1 Assumptions Register (`ASM-*` — Initial Seed)
| ID | Assumption | Impact if Wrong | Validation Action / Phase |
|---|---|---|---|
| `ASM-01` | No licensed ISO/IEC 26585:2026 PDF or clause index is available in this engagement; the 42-subsection outline in §5 reflects the published structure. | High — Section counts, titles, or normative obligations could differ in the published edition. | Maintain Provisional Mode (`v0.9`, `[ISO-CONFIRM]`); log every clause in Confirmation Log (`CNF-*`). |
| `ASM-02` | British English is the intended writing standard across D00–D10 (`organisation`, `authorisation`). | Low — Editorial consistency only. | Confirm with operator at Checkpoint 0 review. |
| `ASM-03` | Primary enterprise deployment uses PostgreSQL with RLS (`002_rls_policies.sql`..`017`); SQLite serves local/Electron desktop parity (`ADR-007`). | High — Schema DDL, triggers, and vector/search isolation design depend on PostgreSQL target. | Verify production DB target & migration slot allocation (`>= 019` under `CF-DEC-07`). |
| `ASM-04` | Existing `server/services/ai/gateway/` (`@google/genai`) remains the sole sanctioned LLM gateway for `MOD-P`. | Medium — Guardrails, token metering, and prompt-injection filtering tie to AI Gateway hooks. | Confirm `ModelRegistry` & vector store plans with Skanda AI Governance owner. |
| `ASM-05` | Tenant RBAC can be extended with project/application-scoped roles (`AppSec Engineer`, `Engineering Manager`, `Developer / Security Champion`, `Release Manager`) without breaking existing 7 `ROLES`. | Medium — RACI, approval gates, and developer self-service rely on role granularity. | Confirm RBAC extension vs role-alias mapping with Security Architect (`AR-03` / `AR-06`). |
| `ASM-06` | Object/blob storage for heavy evidence artefacts (SBOMs, SARIF files, VEX bundles, provenance) sits outside JSON blobs in `grc_database.json` and requires malware scanning on upload. | High — Binary payload sizes & security controls for tenant uploads require dedicated object-store contracts. | Confirm cloud/on-prem object storage backend in `OQ-03`. |

### 4.2 Confirmation Log (`CNF-*` — For Licensed ISO/IEC 26585 Reviewer)
| ID | Item Requiring Confirmation Against Licensed ISO/IEC 26585:2026 | Provisional Treatment in `v0.9` |
|---|---|---|
| `CNF-01` | Official ISO catalogue metadata (Edition 1, stage `60.60`, publication date `5 November 2026`, page count `25`, ICS `35.030`) blocked behind `iso.org` Cloudflare `403`. | Recorded unverified; marked `[ISO-CONFIRM]` / operator confirmation required. |
| `CNF-02` | Exact numbering, titles, count (`42` across `5.1`–`8.3`), and clauses `1`–`4` (Scope, Normative references, Terms, Framework overview e.g. `4.3`) + any Annexes. | Uses §5 outline as `v0.9` baseline `[ISO-CONFIRM]`. |
| `CNF-03` | Normative verb usage (`"shall"` requirements vs `"should"` guidance vs informational text) and whether the standard states suitability for conformity assessment / certification. | Describes all practices neutrally as outcomes/practices; never uses `"shall"` or implies certifiability. |
| `CNF-04` | Direct relationship / acknowledgement between ISO/IEC 26585 and NIST SP 800-218 v1.1 (`PO`/`PS`/`PW`/`RV`). | Explicitly labelled as a provisional crosswalk `[ISO-CONFIRM]`. |
| `CNF-05` | Whether ISO/IEC 26585 defines any native maturity/capability/implementation-tier model. | Maturity scale (`L0–L5`) and implementation tiers explicitly attributed solely as `[SKANDA-REC]`. |

### 4.3 Open Questions (`OQ-*` — For Operator / Product & Architecture Owners)
| ID | Question | Target Owner |
|---|---|---|
| `OQ-01` | Will the licensed ISO/IEC 26585:2026 PDF (if AI-permitted) or human-prepared clause index be supplied before full generation, or should the run proceed through Phases 1–5 in Provisional Mode (`v0.9`)? | Operator / Legal (`AR-01` / `AR-02`) |
| `OQ-02` | Confirm **British English** (recommended, matching UI `"Set up my organisation"`) or switch to US English across D00–D10. | Operator |
| `OQ-03` | Confirm production binary artefact store (S3-compatible / Azure Blob / local encrypted filesystem) and vector store technology for Copilot RAG isolation (`MOD-J` / `MOD-P`). | Platform & Arch Owners (`AR-03`, `AR-05`) |
| `OQ-04` | Confirm next available SQL migration sequence under `CF-DEC-07` (`>= 019` suggested, since `017` is latest in `server/db/migrations/`) and whether `SSG` will ship behind a feature flag (`D-06`). | DB Arch (`AR-04`) / `CF-DEC-07` Owner |
| `OQ-05` | Should Phase 2 workbooks (`.xlsx`) use Node `jszip` OOXML generation (with `autoFilter`, Excel Tables, `dataValidations`, `conditionalFormatting`, live formulas) since Python/openpyxl is absent on this host, and are Skanda brand colours (`#0F2747` / `#0284C7` / `#1F3864`) or Section 8.4 default palette preferred? | Operator |

---

## 5. Checkpoint 0 Readiness

- **Phase 0 deliverables saved:** `SKD-SSDF-WRK-001_Phase0_Discovery.md` (strictly read-only; zero workspace code modified).
- **Next Phase Upon Approval:** **Phase 1 — Build Canonical Dataset `D00` (`SKD-SSDF-D00_Canonical-Dataset_v0.9.json`) + validation summary (Checkpoint 1)**, followed by Phases 2–5 (`D01`–`D10`).
