# SKANDA 2.0 — Architecture Assessment
**Document Code:** SKD2-DOC-01-ARCH-ASSESSMENT  
**Gate:** Gate 1 (Existing Application Assessment)  
**Date:** 2026-11-12  
**Baseline Git Commit:** `43a5893`  
**Review Team:** Chief Enterprise SaaS Product Architect, CISO, Lead Auditor (ISO 27001/27701/42001), Senior Full-Stack Engineer  

---

## Document Metadata & Header
- **Purpose:** Comprehensive technical, security, multi-tenancy, and domain engine evaluation of the existing brownfield SKANDA codebase to establish an authoritative baseline for SKANDA 2.0 Guided Compliance transformation.
- **Sources Inspected:**
  - Runtime configurations: `package.json`, `tsconfig.json`, `vite.config.ts`, `server.ts`
  - SQL Schema Migrations: `server/db/migrations/001_canonical_schema.sql` through `012_ztna_foundation.sql`
  - Database Managers: `server/db/sqliteManager.ts`, `server/repositories/SqliteGrcRepository.ts`, `server/repositories/PostgresGrcRepository.ts`
  - Authentication & Authorization: `server/middleware/authMiddleware.ts`, `server/rbac/permissions.ts`, `server/rbac/authorizationService.ts`, `src/services/auth/identityGatewayService.ts`
  - Backend Routers: All 31 Express route controllers mounted in `server.ts`
  - Frontend Application Shell: `src/App.tsx`, `src/context/GRCContext.tsx`, `src/components/layout/Header.tsx`, `src/components/layout/Sidebar.tsx`
  - Domain Data Catalogs: `src/data/iso27001_2022_masterControls.ts`, `src/data/iso42001MasterData.ts`, `src/data/frameworkRequirementsMasterData.ts`, `src/data/tprmMasterData.ts`
- **Key Findings:**
  1. Brownfield architecture is functional and robust (448/448 automated test assertions passing; clean production build with Vite and esbuild).
  2. Normative compliance catalogs for ISO 27001 (93 controls), ISO 42001 (38 controls), SOC 2, NIST CSF 2.0, CIS Controls v8, and MAS TRM are 100% authentic with zero fabricated standard requirements.
  3. Platform contains significant modular fragmentation: 54 component directories, over 120 switch cases in `src/App.tsx`, and parallel/duplicate implementations for risk heatmaps, executive dashboards, onboarding wizards, and policy generators.
  4. Tenancy isolation has been hardened server-side with fail-closed cryptographic JWT enforcement, but legacy frontend services lack a centralized HTTP interceptor to automatically attach bearer tokens.
- **Open Questions:**
  1. Should desktop packaging via Electron (`dist/electron/main.cjs`) remain an active target for SKANDA 2.0, or should the roadmap prioritize cloud-hosted multi-tenant SaaS?
  2. For the PostgreSQL migration path, should tenant isolation rely purely on the application repository layer or enforce PostgreSQL Row-Level Security (`002_rls_policies.sql`) with dedicated pooled session context (`SET LOCAL app.current_tenant_id`)?

---

## 1. System Context Diagram (C4 Level 1)

```mermaid
flowchart TD
    subgraph Users["Enterprise Actors & Stakeholders"]
        Admin["Org Administrator"]
        CISO["CISO / Executive Sponsor"]
        GRC["GRC Manager / Lead Implementer"]
        DeptHead["Department Head / Process Owner"]
        Auditor["External / Internal Auditor"]
        Customer["Prospective Customer (Trust Center)"]
    end

    subgraph SKANDA["SKANDA Platform Boundary"]
        SPA["SKANDA Frontend SPA\n(React 19 + Vite + Tailwind v4)"]
        API["SKANDA API & Policy Gateway\n(Express 4.21 + Node.js 22/26)"]
        DB[(Primary Datastore\nSQLite WAL / PostgreSQL 14+)]
        WORM[(Cryptographic WORM Ledger\nSHA-256 Merkle Hash Chain)]
    end

    subgraph External["External Services & Identity Providers"]
        IdP["Enterprise IdPs\n(Microsoft Entra ID, Okta, OIDC)"]
        GenAI["Google Gemini API\n(1.5 Pro / Flash Model Gateway)"]
        ZTNA["ZTNA Enforcement Providers\n(Cloudflare, Prisma, Zscaler, Twingate)"]
        Telemetry["Telemetry Ingestion\n(AWS GuardDuty, GitHub, WAF Logs)"]
    end

    Admin -->|Administers Tenant & Users| SPA
    CISO -->|Reviews Posture & Accepts Risks| SPA
    GRC -->|Conducts Assessments & Manages Controls| SPA
    DeptHead -->|Submits Evidence & Responds to Tasks| SPA
    Auditor -->|Inspects Evidence in Clean Room| SPA
    Customer -->|Views NDA Gated Portal| SPA

    SPA -->|HTTPS / WSS + Bearer JWT| API
    API -->|Session Auth & SCIM 2.0| IdP
    API -->|Prompt & Scoping Synthesis| GenAI
    API -->|Policy Decisions & Revocations| ZTNA
    Telemetry -->|Webhooks & Ingestion Signals| API
    API -->|ACID Relational Queries| DB
    API -->|Tamper-Evident Attestation Blocks| WORM
```

---

## 2. Container & Component Architecture Diagram (C4 Level 2)

```mermaid
flowchart TB
    subgraph ClientContainer["Client Tier (Browser & Desktop)"]
        Router["Module Router & Switch\n(src/App.tsx)"]
        Context["GRC State Context\n(src/context/GRCContext.tsx)"]
        Identity["Identity Gateway Client\n(src/services/auth/identityGatewayService.ts)"]
        Workspaces["Domain Workspaces\n(Executive, Governance, Risk, Controls, Audit, ZTNA, AI)"]
    end

    subgraph APIContainer["Application Tier (Express 4.21.2)"]
        Gate["Global Auth Gate & Middleware\n(server/middleware/authMiddleware.ts)"]
        RBACService["Centralized Authorization & RBAC Engine\n(server/rbac/authorizationService.ts)"]
        
        subgraph RouteControllers["31 Domain Route Controllers"]
            AuthRoutes["authRoutes.ts\nscimRoutes.ts"]
            GrcRoutes["canonicalGrcRoutes.ts\ngovernanceFoundationRoutes.ts"]
            RiskRoutes["enterpriseRiskRoutes.ts"]
            TprmRoutes["tprmRoutes.ts"]
            ZtnaRoutes["ztnaRoutes.ts"]
            IsoRoutes["iso42001Routes.ts"]
            AiRoutes["policyGenerationRoutes.ts\ngeminiAiChatRoutes.ts"]
        end

        subgraph CoreEngines["Core Domain Business Services"]
            RiskEngine["EnterpriseRiskIntelligenceEngine.ts"]
            SoAEngine["SoAGovernanceEngine.ts"]
            WormLedger["CryptographicWormLedger.ts"]
            CcmEngine["ContinuousComplianceEngine.ts"]
            ZtnaEngine["ZtnaPolicyEngine.ts"]
            SsrfService["SsrfProtectionService.ts"]
        end
    end

    subgraph DataTier["Data & Persistence Tier"]
        SqliteMgr["SqliteManager.ts\n(node:sqlite in WAL Mode)"]
        PostgresMgr["PostgresConnectionManager.ts\n(pg v8.23 + RLS Policies)"]
        SQLiteFile[("data/skanda.sqlite\n(12 Migration Tables)")]
        AuditFile[("data/security_audit_log.jsonl\n(Immutable Audit Log)")]
    end

    Router --> Workspaces
    Workspaces --> Context
    Context --> Identity
    Identity -->|Bearer Token HTTP| Gate
    
    Gate --> RBACService
    RBACService --> RouteControllers
    RouteControllers --> CoreEngines
    CoreEngines --> SqliteMgr
    CoreEngines --> PostgresMgr
    SqliteMgr --> SQLiteFile
    RBACService --> AuditFile
    CoreEngines --> WormLedger
```

---

## 3. Technology Stack & Verification Table

| Tier / Component | Technology & Library | Configured Version | Verification Evidence (`file:line`) | Operational Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **Runtime Engine** | Node.js | `v26.13.0` | `node -v` | Core server execution runtime |
| **Package Manager** | npm | `v12.0.2` | `package.json:1-83` | Dependency resolution & script orchestration |
| **Frontend Framework** | React | `^19.0.1` | `package.json:54` | Component tree & reactive state rendering |
| **Frontend Build Tool** | Vite | `^6.2.3` | `package.json:78`, `vite.config.ts:1` | Dev server HMR and production roll-up bundling |
| **CSS & Design Tokens** | Tailwind CSS | `4.1.14` | `package.json:33`, `package.json:75` | Utility-first styling & dark enterprise palette |
| **Motion & Animation** | Motion (Framer Motion) | `^12.23.24` | `package.json:49` | Drawer slides, micro-interactions, modal transitions |
| **Data Visualizations** | Recharts & D3 | `^3.10.1` / `^7.9.0` | `package.json:58`, `package.json:38` | Risk 5x5 heatmap, telemetry sparklines, radar charts |
| **Geospatial Basemap** | TopoJSON & World Atlas | `^3.1.0` / `^2.0.2` | `package.json:59`, `package.json:60` | BrandGuard 3D global threat sphere visualization |
| **Backend Framework** | Express | `^4.21.2` | `package.json:41`, `server.ts:30` | HTTP REST API router & middleware chain |
| **Backend Bundler** | esbuild | `^0.25.0` | `package.json:12`, `package.json:74` | Bundles `server.ts` to `dist/server.cjs` (4.7 MB) |
| **Primary Database** | Native SQLite (`node:sqlite`) | Node 22+ built-in | `server/db/sqliteManager.ts:23-25` | In-process ACID relational datastore in WAL mode |
| **Secondary Database** | PostgreSQL (`pg`) | `^8.23.0` | `package.json:51`, `server/db/migrations/002_rls_policies.sql` | Enterprise RDS / Cloud SQL cluster integration with RLS |
| **Secondary Database** | MySQL (`mysql2`) | `^3.24.6` | `package.json:50` | Supported external enterprise relational datastore |
| **AI / Foundation Model** | Google GenAI SDK | `^2.4.0` | `package.json:31`, `server.ts:38` | Gemini 1.5 Pro / Flash policy synthesis & copilot |
| **Document Generation** | docx / jsPDF / pptxgenjs | `^9.12` / `^4.2` / `^4.0` | `package.json:39`, `package.json:46`, `package.json:53` | Statutory export of policies, PDF binders, and decks |
| **Desktop Wrapper** | Electron & Builder | `^31.0.0` / `^25.1.8` | `package.json:72`, `package.json:73` | Packaged desktop application build pipeline |
| **Test Runner** | tsx | `^4.21.0` | `package.json:17`, `package.json:76` | Direct TypeScript execution for 9 test suites |

---

## 4. Runtime Topology & System Boundaries

SKANDA operates as an integrated multi-tier enterprise GRC application:

```
[ Ingress Reverse Proxy / Cloudflare / Nginx (Port 80/443) ]
                           │
                           ▼
          [ Express API Server (server.ts / Port 3000) ]
       ┌───────────────────┼───────────────────┐
       ▼                   ▼                   ▼
[ Static React SPA ] [ REST API Controllers ] [ Outbox Worker & CCM ]
(Vite 4,228 modules)  (31 Route Controllers)   (In-Process Schedulers)
                           │
       ┌───────────────────┼───────────────────┐
       ▼                   ▼                   ▼
[ SQLite (WAL) ]      [ PostgreSQL (RLS) ]  [ Gemini AI Gateway ]
data/skanda.sqlite     pg driver / Cloud SQL  Google GenAI SDK (ZDR)
```

1. **Frontend Tier:** Single Page Application (SPA) loading modular components dynamically via `React.lazy`. Entry point at `index.html` mounted to `src/main.tsx` and orchestrated by `src/App.tsx`.
2. **Backend API Tier:** Express HTTP server handling over 180 endpoints across `/api/v1/*` and `/api/*`. Implements global security headers (CSP, HSTS, X-Content-Type-Options) via `ProductionReadinessService.ts`.
3. **Storage Tier:**
   - Local relational database at `data/skanda.sqlite` managed by `SqliteManager.ts`.
   - Security audit log at `data/security_audit_log.jsonl` managed by `authorizationService.ts`.
   - Durable WORM audit ledger at `data/worm_audit_ledger.jsonl`.
   - Uploaded evidence artifacts stored locally with SHA-256 hashes.
4. **AI & Copilot Tier:** Stateless requests proxied through `server/geminiAiChatRoutes.ts`, `server/policyGenerationRoutes.ts`, and `server/iso42001Routes.ts` with Zero Data Retention parameters.

---

## 5. Tenancy & Data Isolation Model

| Dimension | Implementation Details | Evidence | Evaluation |
| :--- | :--- | :--- | :---: |
| **Tenancy Architecture** | Shared database with row-level `tenant_id` column across all tables. | `server/db/migrations/001_canonical_schema.sql` | **Standard Multi-Tenant SaaS** |
| **Tenant Context Resolution** | Derived exclusively from verified HMAC-SHA256 JWT claims (`req.tenantContext.tenantId`). | `server/middleware/authMiddleware.ts:476-486` | **Fail-Closed & Secure** |
| **Tenant Spoofing Prevention** | Requests passing mismatched `x-tenant-id` or `?tenantId` are blocked with HTTP 403 `TENANT_SPOOFING_BLOCKED`. | `server/middleware/authMiddleware.ts:499-516` | **Enforced** |
| **Database Row-Level Security** | PostgreSQL migrations define strict RLS policies: `USING (tenant_id = get_current_tenant_id() OR is_platform_admin())`. | `server/db/migrations/002_rls_policies.sql:67-99` | **Implemented for PostgreSQL** |
| **SQLite Isolation Enforcement** | All queries in `SqliteGrcRepository.ts` and `LiveMonitoringRepository.ts` append explicit `WHERE tenant_id = ?` parameter. | `server/repositories/SqliteGrcRepository.ts:162-310` | **Enforced in Queries** |
| **Background Jobs & Schedulers** | CCM polling daemon and scheduled TPRM reminder jobs explicitly loop over isolated tenant IDs. | `server/services/TprmScheduledReminderService.ts` | **Tenant-Scoped** |
| **Evidence & File Paths** | Evidence vault indexes files by SHA-256 and records tenant owner in `evidence` and `governed_evidence_vault` tables. | `server/db/migrations/009_cross_framework_compliance_engine.sql` | **Tenant-Isolated** |
| **AI Retrieval Scoping** | RAG retrieval queries require `tenantId` parameter; foundation models receive zero cross-tenant context. | `server/services/PolicyAiGeneratorService.ts` | **Isolated** |

---

## 6. Authentication, Session & Authorization (AuthN/AuthZ) Model

### 6.1 Authentication (AuthN)
- **Token Mechanism:** Stateless JSON Web Tokens (JWT) signed with HMAC-SHA256 (`HS256`).
- **Signature Verification:** Constant-time buffer comparison `crypto.timingSafeEqual` prevents timing side-channel attacks (`server/middleware/authMiddleware.ts:196`).
- **Token Claims:** `iss` (`skanda-grc-auth`), `aud` (`skanda-grc-api`), `sub` (user UUID), `tenantId`, `role`, `permissions[]`, `exp`, `nbf` (with 5-second clock skew tolerance).
- **Session Revocation:** Every issued token carries an optional `sid` (session ID). `authMiddleware.ts` queries `AuthSessionService.isSessionActive(sid)`; revoked sessions return HTTP 401 `SESSION_REVOKED` (`server/middleware/authMiddleware.ts:464`).
- **Identity Federation:** Supports SCIM 2.0 provisioning (`server/scimRoutes.ts`) and OIDC/SAML IdP federation (`src/services/auth/identityGatewayService.ts`).

### 6.2 Authorization (AuthZ) & RBAC Matrix
The platform defines 11 canonical enterprise roles mapped to 62 granular permissions (`server/rbac/permissions.ts:12-85`):
1. `SUPER_ADMINISTRATOR` (Platform Admin / multi-tenant maintenance)
2. `CHIEF_EXECUTIVE_OFFICER` (Executive viewer)
3. `CHIEF_INFORMATION_SECURITY_OFFICER` (Full approval authority, risk appetite, policy ratification)
4. `HEAD_OF_INFORMATION_SECURITY` (ISMS Lead Implementer)
5. `GRC_MANAGER` (Full operational compliance management)
6. `COMPLIANCE_ANALYST` (Drafting, task execution, evidence submission)
7. `LEAD_AUDITOR` (Internal audit execution and CAPA verification)
8. `INTERNAL_AUDITOR` (Independent control testing)
9. `EXTERNAL_AUDITOR` (Read-only engagement clean room; denied evidence mutation)
10. `BUSINESS_OWNER` (Process ownership, departmental approvals)
11. `CONTROL_OWNER` (Control testing execution, technical evidence provision)

### 6.3 Separation of Duties (SoD) Enforcement
- **Evidence Verification:** Submitter cannot verify own evidence; `CANNOT_APPROVE_OWN_EVIDENCE` enforced.
- **AI-SIA Impact Assessment:** Assessor cannot self-approve; returns HTTP 422 (`tests/iso42001-compliance-revalidation.test.ts:TEST 67`).
- **ZTNA JIT Grants:** Applicant cannot act as internal sponsor; sponsor cannot act as security approver (`tests/ztna-security-verification.test.ts:TEST 9-13`).
- **Policy Ratification:** Policy author cannot self-publish; dual-key signoff required (`server/services/PolicyGovernanceEngine.ts`).

---

## 7. Data Flow Diagrams

### 7.1 Evidence Ingestion & Cryptographic Sealing Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Compliance Contributor
    participant UI as Smart Evidence Hub (Frontend)
    participant Auth as Auth & Tenant Middleware
    participant API as Evidence API (/api/v1/canonical/evidence)
    participant Hash as SHA-256 Checksum Engine
    participant DB as Relational SQLite/Postgres
    participant WORM as Cryptographic WORM Ledger

    User->>UI: Uploads audit evidence file (e.g. AWS KMS config)
    UI->>Hash: Calculates client-side SHA-256 pre-check
    UI->>API: POST /evidence/upload-secure (Multipart + Bearer Token)
    API->>Auth: Validates JWT signature, expiry, and tenantContext
    Auth-->>API: Tenant verified (req.tenantContext.tenantId)
    API->>Hash: Calculates authoritative server-side SHA-256 hash
    API->>DB: INSERT into evidence (id, tenant_id, file_path, sha256_hash, status='Pending Review')
    API->>WORM: Commits evidence record to Merkle batch block
    WORM-->>API: Returns blockHeight and Merkle root hash
    API->>DB: INSERT into audit_logs (actor, action='evidence.upload', hash)
    API-->>UI: HTTP 201 Created (Evidence record sealed with SHA-256)
    UI-->>User: Displays green tamper-evident badge & lineage link
```

### 7.2 AI Copilot & Policy Drafting Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as GRC Officer
    participant Copilot as AI Copilot Panel (UI)
    participant Auth as Auth & Tenant Guard
    participant AiRouter as AI Router (/api/v1/ai/policy)
    participant ContextBuilder as Tenant Context & Scope Builder
    participant Sanitizer as Prompt Injection Guardrail
    participant Gemini as Google Gemini 1.5 Pro (ZDR)

    User->>Copilot: "Draft an Access Control Policy for Cloud Services"
    Copilot->>AiRouter: POST /api/v1/ai/policy/draft (Bearer Token)
    AiRouter->>Auth: Validates session & tenantContext
    Auth-->>AiRouter: Context verified (tenant-acme)
    AiRouter->>ContextBuilder: Fetches tenant industry, scope statement, and ISO 27001 A.5.15 mapping
    AiRouter->>Sanitizer: Inspects prompt for jailbreaks & instruction injection
    Sanitizer-->>AiRouter: Prompt verified sanitized
    AiRouter->>Gemini: generateContent(systemDirective, contextData, userGoal)
    Note over Gemini: Executed with Zero Data Retention (no customer data training)
    Gemini-->>AiRouter: Emits structured policy draft markdown + metadata
    AiRouter->>AiRouter: Stamps draft status: 'DRAFT_AI_PENDING_HUMAN_REVIEW'
    AiRouter-->>Copilot: HTTP 200 (Policy draft returned)
    Copilot-->>User: Renders draft in Policy Studio with mandatory human approval workflow
```

---

## 8. Domain Engines Audit (11 Core Areas)

| # | Domain Engine | Implementation Architecture | Strengths | Vulnerabilities & Gaps |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **Framework Catalog** | Relational `frameworks` & `requirements` tables; static master files in `src/data/` | 100% authentic normative standards; 93 ISO 27001 controls; 38 ISO 42001 controls; SOC 2 CC1–CC9. | Framework definitions reside in static TypeScript files rather than fully dynamic database migrations. |
| **2** | **Risk Management (OS)** | `003_enterprise_risk_os.sql`, `EnterpriseRiskIntelligenceEngine.ts`, `EnterpriseRiskHeatmap.tsx` | Deterministic 5x5 matrix ($L \times I$); appetite boundary ceiling; treatment verification ledger. | Duplicate legacy heatmap components exist in `src/components/analytics/` and `src/components/dashboard/`. |
| **3** | **Control Management** | `001_canonical_schema.sql`, `ControlTestingService.ts`, `ControlLibraryModule.tsx` | Separation of global catalog definitions vs tenant implementations; operational effectiveness tracking. | Over 15 different control listing views across separate module pages create user confusion. |
| **4** | **Statement of Applicability** | `011_governance_foundation.sql`, `SoAGovernanceEngine.ts`, `StatementOfApplicabilityModule.tsx` | Cryptographic Merkle baseline freezing; mandatory statutory justification for excluded controls. | SoA generation can be accessed before conducting risk treatment in unguided navigation modes. |
| **5** | **Evidence Vault** | `009_cross_framework_compliance_engine.sql`, `CryptographicWormLedger.ts`, `SecureEvidenceService.ts` | SHA-256 hashing; qualification evaluations across multiple frameworks; WORM batch commits. | UI lacks drag-and-drop batch upload folder hierarchy. |
| **6** | **Audit Management** | `AuditorInspectionPortal.tsx`, `AuditorCleanRoom.tsx`, `ISO19011SamplingCalculator.tsx` | Segregated read-only auditor clean room; statistical sample size calculator conforming to ISO 19011. | Auditor engagement expiry is enforced in service layer but lacks automated email notification dispatch. |
| **7** | **Policy Governance** | `005_enterprise_policy_governance.sql`, `PolicyGovernanceEngine.ts`, `PolicyGovernanceWorkspace.tsx` | Semantic versioning; mandatory dual-key executive approvals; staff acknowledgement campaigns. | Standalone `AIPolicyGeneratorModule.tsx` exists as a detached prototype separate from the main workspace. |
| **8** | **Workflow & Approvals** | `001_canonical_schema.sql` (`workflow_tasks`), `WorkflowService.ts`, `universalWorkflowService.ts` | Multi-stage state machine (`Pending` $\rightarrow$ `Under Review` $\rightarrow$ `Approved` $\rightarrow$ `Completed`); SoD check. | Task notifications do not yet support inbound Slack/Teams interactive action buttons. |
| **9** | **Reporting & Dashboards** | `ExecutiveCommandCentre.tsx`, `ExecutiveMetricsService.ts`, `ReportsAnalyticsModule.tsx` | Deterministic 5-pillar formula; Zero Fake Data Protocol; live telemetry streaming; draggable widgets. | Multiple competing dashboards exist (`CommandCenterDashboard.tsx`, `ExecutiveOverviewDashboard.tsx`). |
| **10** | **Continuous Monitoring** | `007_live_monitoring_pipeline.sql`, `ContinuousComplianceEngine.ts`, `LiveMonitoringPipeline.ts` | Signal normalization; deduplicated findings generation; control state transition logging. | Requires active connector credentials to run in real time; mock fallbacks can obscure disconnected state. |
| **11** | **Billing & Entitlements** | `server/billingRoutes.ts`, `BillingEntitlementsService.ts`, `enterpriseSaaSService.ts` | Stripe webhook signature parsing; seat quotas, AI generation limits, and storage tier gates. | Stripe signature check is skipped in dev mode; needs production webhook secret enforcement. |

---

## 9. Comprehensive Findings Register

| ID | Domain Area | Severity | Defect / Architectural Gap Description | Evidence (`file:line`) | Strategic Recommendation |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **AR-01** | **Navigation & UX** | **HIGH** | Fragmented monolith navigation with > 120 switch cases in `App.tsx`; duplicate heatmap and dashboard views confuse first-time users. | `src/App.tsx:636-850`, `docs/verification/01-application-inventory.md:65-110` | Implement 3 Experience Modes (A/B/C) with consolidated 10-item navigation shell and legacy URL redirects. |
| **AR-02** | **Frontend Auth** | **HIGH** | React SPA lacks a centralized Axios/Fetch HTTP interceptor; legacy client services call `fetch()` without injecting the bearer token. | `src/services/continuousComplianceService.ts:27-140`, `src/context/GRCContext.tsx:861` | Build a unified `httpClient.ts` that automatically reads session token from storage and injects `Authorization: Bearer <token>`. |
| **AR-03** | **Workflow Dependency** | **HIGH** | No strict dependency-aware DAG gating; users can jump to SoA (Stage 7) before completing Risk Treatment (Stage 6) or Scope (Stage 2). | `src/App.tsx:710-720`, `src/components/layout/Sidebar.tsx:120-250` | Implement a Directed Acyclic Graph (DAG) roadmap engine that marks downstream activities as blocked until prerequisites are met. |
| **AR-04** | **Jargon & Guidance** | **MEDIUM** | Advanced normative ISO clauses (e.g. "Clause 4.2 Stakeholder Matrix", "Annex A.8.24 Cryptography") exposed to novice users without contextual explanation. | `src/components/governance/Clause42StakeholderObligations.tsx:45`, `src/components/modules/ISO27001ClausesModule.tsx:88` | Introduce Mode A plain-language translation layer with contextual tooltips powered by `glossary.md`. |
| **AR-05** | **AI Integration** | **MEDIUM** | Copilot widget acts as a floating chat box rather than an in-context action facilitator embedded directly inside activity workspaces. | `src/components/ai/AICopilotWidget.tsx:1-180`, `server/geminiAiChatRoutes.ts:45` | Transform Copilot into a workspace-embedded assistant capable of executing user-authorized tool calls and drafting inputs. |
| **AR-06** | **Database Scale** | **MEDIUM** | Default runtime relies on in-process SQLite (`node:sqlite`). While fast (<1ms latency), write concurrency is serialized across a single node. | `server/db/sqliteManager.ts:18-45`, `docs/verification/07-performance-reliability.md:40` | Formalize production deployment runbook targeting PostgreSQL 14+ RDS with connection pooling for high-concurrency SaaS. |
| **AR-07** | **Bundle Sizing** | **LOW** | Vite bundles exceed 2,000 KB (`dist/assets/index-*.js` 7.0 MB minified) due to Three.js, Lucide, and Framer Motion in the primary chunk. | `npm run build` output, `vite.config.ts:1-40` | Configure `manualChunks` in `vite.config.ts` to split vendor dependencies (`vendor-three`, `vendor-motion`, `vendor-icons`). |
| **AR-08** | **Activity States** | **MEDIUM** | Control implementation does not cleanly separate *evidence submitted*, *evidence verified*, and *control operating effectively*. | `src/db/enterpriseSchema.ts:9-11`, `src/components/modules/ControlLibraryModule.tsx:140` | Implement explicit 4-state control lifecycle in the Guided Implementation Workspace. |
| **AR-09** | **Onboarding Gap** | **HIGH** | First-time login dumps users into the complex Executive Command Center instead of a guided welcome and discovery questionnaire. | `src/App.tsx:260-268`, `src/components/dashboard/ExecutiveCommandCentre.tsx:40` | Implement Mode A Welcome Gate and 4-tier Discovery Questionnaire (Organization, Technology, Operations, Security). |
| **AR-10** | **Rate Limiting** | **MEDIUM** | Express server lacks an in-process sliding-window rate limiter on `/api/v1/auth/login`, depending on upstream proxy telemetry. | `server.ts:380-385`, `docs/verification/03-security-and-tenancy.md:35` | Add Express token-bucket rate limiter middleware on authentication endpoints. |

---

## 10. Top 10 Architectural & Security Risks (Executive Summary for Gate 1)

1. **Risk 1 (Cognitive Overload & Drop-off):** Without a guided compliance experience, non-technical founders and small teams facing their first ISO 27001 audit become overwhelmed by 54 unstructured modules and abandon the platform.
2. **Risk 2 (Premature / Out-of-Order Execution):** The lack of DAG workflow enforcement permits users to publish an SoA before identifying risks or establishing organizational scope, creating non-conformities during formal certification audits.
3. **Risk 3 (Client-Side Auth Token Disconnect):** The backend strictly enforces fail-closed JWT authentication, but legacy frontend services lack a centralized HTTP client interceptor, creating fragile query-parameter workarounds in dev mode.
4. **Risk 4 (Duplicate Feature Maintenance):** Maintaining 3 separate risk heatmap components and multiple executive dashboards inflates bundle size, dilutes test coverage, and risks diverging business calculations.
5. **Risk 5 (AI Autonomous Action Boundary):** Expanding AI capabilities into workflow triggers risks accidental non-compliance unless strict code-level guardrails continue to prohibit autonomous approvals.
6. **Risk 6 (Single-Node Concurrency Ceiling):** Local SQLite WAL mode provides exceptional read performance but limits enterprise horizontal scaling across multi-pod Kubernetes clusters.
7. **Risk 7 (Unscoped Third-Party Telemetry):** Inbound webhooks from integrations (GitHub, Cloudflare, AWS) must maintain strict HMAC signature verification and replay prevention to avoid signal injection.
8. **Risk 8 (Evidence Freshness Decay):** Controls marked "Implemented" can silently drift into non-compliance if evidence documents expire without automated SLA alerts and escalation workflows.
9. **Risk 9 (Oversized Initial Bundle Payload):** Minified JavaScript chunks exceeding 7 MB degrade initial page load times on bandwidth-constrained mobile or branch connections.
10. **Risk 10 (Non-Standard Development Directory):** Operating the codebase from a local user Downloads directory poses accidental deletion and file permission hazards.
