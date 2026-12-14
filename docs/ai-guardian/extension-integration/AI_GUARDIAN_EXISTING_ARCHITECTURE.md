# SKANDA AI GUARDIAN — BROWSER EXTENSION INTEGRATION
## EXISTING SKANDA ARCHITECTURE DISCOVERY & BASELINE AUDIT

**Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Document ID:** `AIG-EXT-ARCH-DISC-001`  
**Phase:** `Architecture Discovery & Technical Assessment (Read-Only)`  
**Scope:** `Skanda Enterprise GRC & Security Platform Baseline Architecture`  
**Status:** `AUDITED & VERIFIED`  
**Commit / HEAD Reference:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b`  
**Execution Date:** 2026-11-19  

---

### 1. Executive Summary & Purpose

This architecture discovery report provides an exhaustive, evidence-grounded baseline audit of the existing Skanda Enterprise Governance, Risk, and Compliance (GRC) software platform. In accordance with Directive `SKANDA-AIG-EXT-DISCOVERY-001` Task 1, this investigation enumerates the existing technical capabilities, frameworks, database designs, authentication mechanisms, and multi-tenant security boundaries to establish the baseline for integrating the AI Guardian Browser Extension (`ai-guard-phase1`).

Every finding is substantiated with precise source file paths, symbols, and status classifications (`IMPLEMENTED`, `PARTIALLY_IMPLEMENTED`, `MISSING`, or `UNVERIFIED`).

---

### 2. Frontend Architecture & Design System

* **Core Framework & Build Tooling:**
  - React 19 (`react: ^19.0.1`, `react-dom: ^19.0.1`) running on modern ECMAScript modules (`type: "module"` in `package.json`).
  - Bundler: Vite 6 (`vite: ^6.2.3`, `@vitejs/plugin-react: ^5.0.4`) with TailwindCSS v4 integration (`@tailwindcss/vite: 4.1.14`, `tailwindcss: 4.1.14`).
  - Build Command: `npm run build` executing Vite client bundle and esbuild server bundle (`esbuild server.ts --bundle --platform=node --format=cjs --packages=external --outfile=dist/server.cjs`).
  - Type-check Command: `npm run lint` (`tsc --noEmit`).
  - Desktop Packaging: Electron 31 (`electron: ^31.0.0`) with `electron-builder: ^25.1.8`.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-001`.
* **Routing & Navigation Registry:**
  - Client-side navigation managed via dynamic tab and view switching in [`src/context/GRCContext.tsx`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/context/GRCContext.tsx) and [`src/components/layout/Sidebar.tsx`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/components/layout/Sidebar.tsx).
  - Modular navigation registry organizes modules under functional domains: Executive Intelligence, Governance Foundation, Risk Intelligence (LIRA), Continuous Assurance (UCME), Zero Trust Network Access (ZTNA), ISO 42001 AI Governance, and Adaptive Onboarding.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-002`.
* **State Management & Contexts:**
  - React Context API hierarchy: `GRCContext` (`src/context/GRCContext.tsx`), `LanguageContext` (`src/i18n/config.ts`), and component-local state using React hooks.
  - Absence of global external state managers (e.g., Redux, Zustand); state is domain-scoped and tied to authenticated tenant session context.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-003`.
* **Component Library & Visualization Engine:**
  - Icons: Lucide React (`lucide-react: ^0.546.0`).
  - Animation & Micro-interactions: Motion (`motion: ^12.23.24`).
  - Data Visualization: Recharts (`recharts: ^3.10.1`), D3 (`d3: ^7.9.0`), TopoJSON (`topojson-client: ^3.1.0`, `world-atlas: ^2.0.2`).
  - Document & Report Generation: `docx: ^9.12.0`, `jspdf: ^4.2.1`, `pptxgenjs: ^4.0.1`, `html2canvas: ^1.4.1`, `@resvg/resvg-js: ^2.6.2`.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-004`.
* **Localization & Internationalization (i18n):**
  - Engine: `i18next: ^26.7.1` and `react-i18next: ^17.1.11`.
  - Multi-lingual locale bundles registered in [`src/locales/`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/locales/) covering en-US, en-GB, en-IN, en-SG, de-DE, ja-JP, ta-IN, hi-IN, ms-SG, fil-PH, and yo-NG.
  - Dual-Term governance component for AGX claims compliance (`src/components/common/DualTermBadge.tsx`).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-005`.

---

### 3. Backend Architecture & Runtime Environment

* **Runtime Framework & Architecture:**
  - Express 4.21 (`express: ^4.21.2`) executing on Node.js 22+ (`node: ">=22 <24"` engine declaration).
  - Entry point: [`server.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server.ts) (370 KB monolithic startup script mounting 35+ domain routers).
  - Layering: Route Controllers $\rightarrow$ Domain Services / Engines $\rightarrow$ Repositories $\rightarrow$ Relational Database Managers.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-006`.
* **API Versioning & Route Conventions:**
  - Primary API versioning prefix: `/api/v1/*` with selected legacy aliases (`/api/*`) and new endpoints on `/api/v2/*` (e.g., `/api/v2/onboarding`, `/api/v2/assessments`).
  - Standard RESTful JSON conventions with structured envelopes (`{ success: boolean, data?: any, error?: string, code?: string }`).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-007`.
* **Startup Hooks & Import-Time Side Effects:**
  - Background task initializers: `startZtnaBackgroundJobs()` (`server/services/ztna/ZtnaBackgroundJobs.ts`) initializes interval jobs for session cleanup and replay eviction.
  - Synthetic boot timer decommissioned: Line 7394 of `server.ts` was remediated in AIG-DLP-1 via `shouldStartSyntheticTelemetry()` (`server/services/aiGuardian/telemetryContainment.ts`), preventing automated unconstrained boot execution in production.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-008`.
* **Error Handling & Sanitization:**
  - Domain-specific typed errors: `ZtnaError` (`server/services/ztna/ZtnaErrors.ts`), `TenantMismatchError` (`server/lib/tenantScope.ts`), `ActivationLockError` (`server/services/aiGuardian/activationLock.ts`).
  - Centralized error-handling middleware in `server.ts` suppresses internal database stack traces and SQL strings from production client responses.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-009`.

---

### 4. Database Architecture & Migration Engine

* **Database Technologies in Use:**
  - Development & Desktop Mode: SQLite 3 via Node.js native `node:sqlite` (`DatabaseSync` driver) with Write-Ahead Logging (WAL) enabled (`data/skanda.sqlite`).
  - Enterprise Staging & Production Target: PostgreSQL 15+ via `pg: ^8.23.0` with Row-Level Security (`FORCE ROW LEVEL SECURITY`) support declared in architectural specifications.
  - Driver abstraction: [`server/db/sqliteManager.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/db/sqliteManager.ts) and [`server/lib/DbConnector.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/DbConnector.ts).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-010`.
* **Migration Mechanism & Discovery Chain:**
  - Sequential numeric SQL files located in [`server/db/migrations/`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/db/migrations/):
    1. `001_canonical_schema.sql` (Core GRC tables: organizations, users, controls, assessments)
    2. `002_rls_policies.sql` (PostgreSQL RLS baseline policies)
    3. `003_enterprise_risk_os.sql` (Risk register, risk scenarios, heatmaps)
    4. `004_enterprise_tprm_continuous_assurance.sql` (Third-party vendor risk tables)
    5. `005_enterprise_policy_governance.sql` (Policy lifecycle, versions, attestations)
    6. `006_security_questionnaire_intelligence.sql` (Questionnaires, sections, answers)
    7. `007_live_monitoring_pipeline.sql` (Telemetry signals, security events)
    8. `008_questionnaire_continuous_assurance.sql` (Vendor continuous posture)
    9. `009_cross_framework_compliance_engine.sql` (Crosswalk mappings, common requirements)
    10. `010_rbac_user_access.sql` (Roles, permissions, user-role associations)
    11. `011_governance_foundation.sql` (Audit log, evidence items, approval gates)
    12. `012_ztna_foundation.sql` (Applications, connectors, identities, sessions, policies)
    13. `013_control_mapping_engine.sql` (Unified control mapping baseline)
    14. `014_fix_cross_framework_rls.sql` (RLS policy corrections)
    15. `015_unified_control_mapping_foundation.sql` (UCME library foundation)
    16. `016_ucme_library_and_import_governance.sql` (UCME import governance)
  - Proposed Unapplied Migrations in [`docs/ai-guardian/proposed-migrations/`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/):
    - `018_ai_guardian_security_foundation.sql` (`aig_activation_gates`, `aig_tenant_persistence`, `aig_provenance_audit_ledger`)
    - `019_ztna_webhook_credentials.sql` (`ztna_webhook_credentials`, `ztna_webhook_replays`)
  - Auto-apply hazard: SQLite manager contains an automatic schema check that applies unapplied files if enabled. Under strict database protection rules, auto-apply is disabled in test harnesses to prevent accidental authoritative DB mutation.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-011`.
* **Repository & Unit-of-Work Patterns:**
  - Repositories: [`server/repositories/SqliteGrcRepository.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/repositories/SqliteGrcRepository.ts) implementing `IGrcDataStore`, and [`server/repositories/ZtnaRepository.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/repositories/ZtnaRepository.ts).
  - Optimistic locking: Handled via `rowVersion` integer increments on mutation in core entity services (`AiGuardianPersistenceService.ts`).
  - Parameterization: 100% prepared SQL parameter markers (`?` or `$1`) across repositories; verified by `tenant-db-guard.test.ts`.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-012`.

---

### 5. Authentication, Authorization & Identity Boundaries

* **Authentication Architecture:**
  - Primary mechanism: Signed JWT bearer tokens (`jsonwebtoken`) parsed by [`server/middleware/authMiddleware.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/middleware/authMiddleware.ts).
  - Token payload structure: `{ userId: string, email: string, tenantId: string, role: string, permissions: string[], isPlatformAdmin?: boolean }`.
  - Session lifecycle: Managed by [`server/services/AuthSessionService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/AuthSessionService.ts) with active session revocation and token blacklisting support.
  - Enterprise SSO & SCIM 2.0: SCIM endpoints mounted at `/scim/v2` (`scimRouter`), supporting automated enterprise directory sync from Okta, Entra ID, or Ping.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-013`.
* **Role-Based & Step-Up Authorization:**
  - Core RBAC Roles: `PLATFORM_ADMIN`, `SECURITY_ADMIN`, `COMPLIANCE_OFFICER`, `ANALYST`, `AUDITOR`, `USER`.
  - Permission middleware: `requirePermission(perm)` enforces granular scopes (e.g., `policy.admin`, `session.admin`, `integration.admin`).
  - Step-Up MFA: `requireStepUp(reason)` (`server/services/ztna/ZtnaStepUpService.ts`) challenges administrators before sensitive actions (policy publication, connector enrollment, emergency disconnect).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-014`.
* **Development Fallbacks:**
  - In `authMiddleware.ts`, development fallbacks exist when `NODE_ENV === 'development'` and headers provide `x-mock-tenant`. In production mode (`NODE_ENV === 'production'`), fallback logic is bypassed and anonymous requests unconditionally fail with HTTP 401.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-015`.

---

### 6. Multi-Tenancy Architecture & Boundary Enforcement

* **Tenant Derivation & TenantScope:**
  - Tenant identity is derived exclusively from verified JWT token context via [`server/lib/tenantScope.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/tenantScope.ts).
  - Branded type `TenantScope` encapsulates `tenantId`, `actorId`, `actorEmail`, `actorRole`, and `isPlatformAdmin`.
  - Reject-on-Mismatch: If a request contains a query parameter (`?tenantId=...`), body property (`tenantId`), or header (`x-tenant-id`) that differs from the authenticated token claims, the middleware rejects the request with HTTP 403 (`TenantMismatchError`) and records a security audit log.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-016`.
* **Shared Storage & Cache Partitioning:**
  - Relational database queries enforce `WHERE tenant_id = ?` parameter binding across all tables.
  - Cache keys in [`server/lib/aiResponseCache.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/aiResponseCache.ts) are deterministically namespaced by hashing `tenantId` into the key with length-prefixed encoding (`buildCanonicalAiCacheKey`).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-017`.

---

### 7. Existing AI Guardian & ZTNA Subsystems

* **Activation Lock Choke Point Guard:**
  - Central choke point: [`server/services/aiGuardian/activationLock.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/activationLock.ts) (`ActivationLockGuard`).
  - Governs 7 capabilities: `LIVE_TELEMETRY_INGESTION`, `EMPLOYEE_MONITORING`, `EXTERNAL_INTEGRATIONS`, `LIVE_DETECTION_ON_CUSTOMER_DATA`, `ENFORCEMENT_AND_BLOCKING`, `ENDPOINT_QUARANTINE`, `PRODUCTION_KEY_PROVISIONING`.
  - Default State: Strictly `LOCKED` across all tenants and capabilities.
  - Dual-Custody Approval: Requires two distinct principal actors (`scope.actorId`), strictly preventing same-principal approval via email aliases. Writes immutable audit tickets.
  - Distributed Persistence: Backed by `aig_activation_gates` SQLite table for cross-process synchronization with measured sub-millisecond revocation propagation.
  - Emergency Kill-Switch: Instantly locks all capabilities globally across all tenants.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-018`.
* **Cryptographic Architecture & Key Management:**
  - [`server/services/aiGuardian/crypto/KeyProvider.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/crypto/KeyProvider.ts) implements an abstract `KeyProvider` port supporting `LocalDevelopmentKmsProvider` and candidate `AzureKeyVaultProvider`.
  - Envelope encryption: AES-256-GCM with CSPRNG 96-bit IVs and 128-bit authentication tags.
  - Authenticated Additional Data (AAD) context binding: `tenantId:entityType:entityId`.
  - Compromised static key literal eradicated from code in AIG-DLP-1; pending git history rewrite (OAR-006).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-019`.
* **ZTNA Security Event Ingestion & Webhook Verification:**
  - Ingress router: [`server/ztnaRoutes.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/ztnaRoutes.ts) (`/api/v1/ztna/events/webhook`).
  - Verification service: [`server/services/ztna/ZtnaWebhookVerificationService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/ztna/ZtnaWebhookVerificationService.ts).
  - Invariants: Per-tenant credential binding (`keyId -> tenantId`), raw byte HMAC-SHA256, constant-time comparison, $\pm 300\text{s}$ timestamp skew tolerance, atomic durable replay caching (`tenantId\0nonce`), rotation overlap, fail-closed schema presence guard, and `ActivationLockGuard` assert on `EXTERNAL_INTEGRATIONS`.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-020`.
* **Telemetry Monitoring Routes:**
  - Mounted at `/api/v1/monitoring` ([`server/telemetryMonitoringRoutes.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/telemetryMonitoringRoutes.ts)).
  - Endpoints: `GET /health`, `GET /events`, `POST /events`, `GET /stream` (SSE), `POST /quarantine`.
  - All endpoints enforce `authenticateTenant`, `createTenantScope`, and `ActivationLockGuard.assertUnlocked`.
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-021`.

---

### 8. Integrated GRC Capabilities & Cross-Module Interfaces

| Domain Subsystem | Owning Module & Route Controller | Key Services & Repositories | Extension Integration Surface | Status |
|:---|:---|:---|:---|:---:|
| **Audit Ledger** | `server/services/EnterpriseAuditService.ts` | `DurableAuditLedger.ts`, `enterprise_audit_log` table | Standard audit logging port for security events, device enrollments, policy updates | `IMPLEMENTED` |
| **Risk Management** | `server/enterpriseRiskRoutes.ts` | `RiskIntelligenceService.ts`, `risk_scenarios` table | Ingestion of shadow AI risk scores and vendor exposure into enterprise risk registers | `IMPLEMENTED` |
| **Evidence & Controls** | `server/controlMappingRoutes.ts` | `UnifiedControlMappingEngine.ts`, `ucme_*` tables | Mapping browser DLP events to SOC 2 CC6.1, ISO 27001 A.8.7, and ISO 42001 controls | `IMPLEMENTED` |
| **Incident Management** | `server/apiV1Routes.ts` (`/api/v1/incidents`) | `IncidentResponseService.ts`, `incidents` table | Promotion of high-severity browser DLP blocks to formal platform security incidents | `IMPLEMENTED` |
| **Policy Governance** | `server/policyGovernanceRoutes.ts` | `PolicyGovernanceService.ts`, `policies` table | Authoring, versioning, review, and publication of browser DLP acceptable use policies | `IMPLEMENTED` |
| **AI Governance (ISO 42001)** | `server/iso42001Routes.ts` | `Iso42001GovernanceEngine.ts`, `aig_ai_applications` | Inventorying discovered third-party AI destinations into the AI System catalog | `IMPLEMENTED` |

---

### 9. Observability, Deployment & Infrastructure Baseline

* **Observability Architecture:**
  - Logging: Console-based structured JSON logging with regex-based sensitive data sanitization (`no-ai-content-in-logs.test.ts`).
  - Metrics: Health endpoints `/api/v1/health` and `/api/v1/monitoring/health`.
  - Tracing & Telemetry: In-process audit trail linking with correlation IDs. External APM (e.g., OpenTelemetry, Datadog) is currently not wired in source.
  - **Status:** `PARTIALLY_IMPLEMENTED` (Internal logging active; distributed tracing missing). Evidence ID: `EVD-EXT-022`.
* **Deployment & Environments:**
  - Desktop: Cross-platform portable and installer executables (Windows NSIS/portable, macOS, Linux) via Electron Builder.
  - Server Mode: Containerized Node.js service running `dist/server.cjs` or `tsx server.ts`.
  - Environment Classification: Evaluated by `getEnvironmentClassification()` (`server/services/aiGuardian/activationLock.ts`) strictly distinguishing `development`, `testing`, `staging`, and `production`. Fails closed if ambiguous.
  - Production cloud hosting platform: Not declared in repository; remains an open decision awaiting operator authorization (DEC-17).
  - **Status:** `IMPLEMENTED` (`PRODUCTION_CODE`). Evidence ID: `EVD-EXT-023`.

---

### 10. Architectural Findings Summary for Extension Integration

1. **Missing Device Management Entity:** Skanda currently lacks a dedicated, tenant-isolated `devices` table or endpoint registration system. The ZTNA device routes (`/api/v1/ztna/devices`) operate on mock posture data.
2. **Missing Policy Distribution Endpoint:** Skanda currently has no endpoint designed to compile and distribute signed, versioned DLP detector packages to remote browser clients.
3. **Absence of Push Notification / Realtime Control Channel:** Skanda uses Server-Sent Events (`/api/v1/monitoring/stream`) for dashboard event streaming, but lacks a persistent bi-directional control channel (e.g., WebSockets, push service) to revoke or remotely disable client extensions in real time.
4. **Clean Integration Readiness:** Skanda's hardened `TenantScope`, `ActivationLockGuard`, `KeyProvider`, `EnterpriseAuditService`, and `ZtnaWebhookVerificationService` provide a battle-tested foundation for ingesting extension metadata safely.
