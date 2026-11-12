# SKANDA ZTNA — Zero Trust Access Intelligence, Policy Decision & Governance
## Phase 1: Existing Architecture Forensic Assessment & Architecture Decision Records (ADRs)

**Document Version:** 1.0.0  
**Status:** APPROVED FOR IMPLEMENTATION  
**Author:** Principal Enterprise SaaS & Zero Trust Architecture Team  
**Date:** 2026-11-12  
**Target Module:** SKANDA ZTNA (Zero Trust Network Access Management, PDP & Governance Layer)

---

## 1. EXECUTIVE SUMMARY & ARCHITECTURAL FOUNDATION

SKANDA operates as an enterprise-grade AI-Powered Governance, Risk, and Compliance (GRC) Implementation Platform. The objective of the **SKANDA ZTNA Module** is to deliver a centralized **Zero Trust Policy Decision Point (PDP), Access Intelligence, Session Governance, and Multi-Cloud Orchestration Engine** strictly compliant with **NIST SP 800-207** and **CISA Zero Trust Maturity Model v2.0**.

### Core Architectural Principle
SKANDA functions strictly as the **Management, Policy Decision, Governance, and Orchestration Plane**. Actual network packet-level and tunnel enforcement is executed by verified third-party Policy Enforcement Points (PEPs) — specifically **Microsoft Entra Private Access**, **Cloudflare Zero Trust (Access)**, **Zscaler Private Access (ZPA)**, **Palo Alto Prisma Access**, and **Twingate** — or a separately deployed, containerized, outbound-only **SKANDA Connector**. 

> **Non-Negotiable Rule:** SKANDA never presents simulated, pending, or unconfirmed access decisions as enforced. Access decisions transition to "Enforced" only upon cryptographic verification from the target PEP.

---

## 2. 16-AREA ARCHITECTURAL FORENSIC ASSESSMENT

A comprehensive audit of the active SKANDA production codebase was conducted across all 16 required dimensions:

| # | Architecture Dimension | Existing Subsystem & File References | Assessment & Reusability | Gaps Requiring Implementation |
|---|---|---|---|---|
| **1** | **Authentication & OAuth2/OIDC** | `server/middleware/authMiddleware.ts`<br>`server/authRoutes.ts`<br>`server/services/AuthSessionService.ts` | **HIGH REUSABILITY.** Server-authoritative JWT verification (HMAC-SHA256, Issuer, Audience, Expiry), cryptographic secret rotation (`data/.dev-jwt-secret`), active session validation, and step-up challenge scaffolding. | Need IdP risk event ingestion hooks, session revocation webhook receivers, and step-up MFA verification tokens for ZTNA administrative actions. |
| **2** | **Identity & User/Group Models** | `server/userManagementRoutes.ts`<br>`server/scimRoutes.ts`<br>`src/types/identityTypes.ts`<br>`server/db/grcDb.json` | **HIGH REUSABILITY.** SCIM 2.0 provisioning server (`/api/v1/scim/v2`), enterprise user roles, multi-tenant directory, and persona definitions (`CanonicalPersona`). | `IdentityLink` binding local user IDs to IdP immutable object IDs (e.g., Entra ID `oid`, Okta `id`), Authentication Context Class Reference (ACR/AMR) tracking, and live IdP risk scores. |
| **3** | **Authorization Model (RBAC/ABAC)** | `server/rbac/permissions.ts`<br>`server/rbac/authorizationService.ts`<br>`server/middleware/rbacMiddleware.ts` | **HIGH REUSABILITY.** Centralized `PERMISSIONS` dictionary, canonical 7 roles, fail-closed `requirePermission(perm)` middleware, and ABAC context resolution. | Registration of 6 canonical ZTNA permissions (`ztna.viewer`, `ztna.analyst`, `ztna.policy_admin`, `ztna.session_admin`, `ztna.approver`, `ztna.integration_admin`), Separation of Duties (SoD) engine, and policy publishing dual-control. |
| **4** | **Tenant & Data Isolation** | `server/repositories/SqliteGrcRepository.ts`<br>`server/repositories/PostgresGrcRepository.ts`<br>`server/middleware/authMiddleware.ts` | **HIGH REUSABILITY.** Tenant isolation enforced at both middleware (`req.tenantContext.tenantId`) and database layer (`tenant_id` on all tables, PostgreSQL Row-Level Security in `001_canonical_postgres.sql`). | All ZTNA domain entities must enforce immutable `tenant_id`, indexed isolation columns, and service-level cross-tenant access guards. |
| **5** | **Device, Asset & CMDB Inventory** | `server/canonicalGrcRoutes.ts`<br>`server/db/grcDb.json`<br>`src/types/canonicalGrcTypes.ts` | **HIGH REUSABILITY.** Asset inventory containing hardware, virtual systems, classifications, owners, and environments. | `DevicePostureRecord` linking to shared assets, tracking EDR agent health (CrowdStrike, Defender, Intune), OS version, disk encryption, patch level, and attribute freshness TTL. |
| **6** | **Risk & Threat Intelligence** | `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts`<br>`server/enterpriseRiskRoutes.ts` | **HIGH REUSABILITY.** 5×5 Risk Heatmap, inherent/residual scoring algorithms, risk tolerance monitoring, and CAPA remediation links. | Automated ingestion of ZTNA session anomalies, repeated access denials, impossible travel, and untrusted device events into the enterprise Risk Register. |
| **7** | **Policy Management** | `server/services/PolicyGovernanceEngine.ts`<br>`server/repositories/PolicyRepository.ts` | **HIGH REUSABILITY.** Document lifecycle (DRAFT, IN_REVIEW, APPROVED, PUBLISHED), version hash chaining, immutable published versions. | Declarative Policy Engine (NIST SP 800-207 PE) supporting contextual multi-attribute evaluation, deny-overrides combining algorithm, time-boxed exceptions, and what-if simulation. |
| **8** | **Security Event & Event Bus** | `src/services/canonical/DomainEventBus.ts`<br>`server/services/TelemetryIngestionPipeline.ts`<br>`server/services/OutboxBrokerService.ts` | **HIGH REUSABILITY.** In-memory `domainEventBus`, transactional outbox broker (`outboxBrokerService`), dead-letter queue (`DeadLetterRecord`), and telemetry stream. | Normalization pipeline for ZTNA events, cryptographic webhook signature verification, replay protection (nonce/timestamp window), and SSE real-time client feed. |
| **9** | **AI Gateway** | `server/services/geminiAiService.ts`<br>`server/geminiAiChatRoutes.ts`<br>`server/services/SsrfProtectionService.ts` | **HIGH REUSABILITY.** Prompt injection protection, SSRF protection (`SsrfProtectionService`), rate-limit circuit breakers. | ZTNA AI Copilot advisory wrapper: AI generates policy explanations, summarizes access risks, and suggests posture remediations; AI is strictly prohibited from executing access decisions. |
| **10** | **Audit Logging** | `server/services/EnterpriseAuditService.ts`<br>`recordAuditEvent` in `server/apiV1Routes.ts` | **HIGH REUSABILITY.** Cryptographically chained SHA-256 audit ledger, WORM-compatible structure. **Rule: No parallel audit store.** | Register ZTNA audit actions: `ZTNA_POLICY_PUBLISHED`, `ZTNA_SESSION_REVOKED`, `ZTNA_ACCESS_GRANTED`, `ZTNA_EXCEPTION_APPROVED`, `ZTNA_CONNECTOR_REGISTERED`. |
| **11** | **Integrations & Secrets Management** | `server/services/compliance/IntegrationFabricService.ts`<br>`server/config/environmentConfig.ts` | **HIGH REUSABILITY.** Adapter pattern (`BaseFabricIntegrationAdapter`), encrypted credential persistence, OAuth token management. | ZTNA Provider adapters (`EntraPrivateAccessAdapter`, `CloudflareAccessAdapter`, `ZscalerZpaAdapter`, `PrismaAccessAdapter`, `TwingateAdapter`) with verified capability manifests. |
| **12** | **API Architecture & Versioning** | `server.ts`<br>`server/apiV1Routes.ts` | **HIGH REUSABILITY.** Express REST sub-routers under `/api/v1/`, global rate limiters, structured API envelopes. | Dedicated `/api/v1/ztna` router with granular sub-routes (`/policies`, `/decisions`, `/sessions`, `/connectors`, `/applications`, `/requests`, `/events`, `/governance`). |
| **13** | **Background Jobs & Schedulers** | `server/services/compliance/CoreComplianceAutomationEngine.ts`<br>`ContinuousComplianceEngine` | **HIGH REUSABILITY.** 30s background scheduling loop, resilient job handlers, error recovery. | Continuous Access Evaluation (CAE) worker, connector heartbeat health monitor, and Just-in-Time (JIT) access auto-expiry scheduler. |
| **14** | **Notification Infrastructure** | `src/components/common/ToastContainer.tsx`<br>`server/services/TprmScheduledReminderService.ts` | **HIGH REUSABILITY.** Client-side toast dispatcher, alert banners, administrative notification channels. | ZTNA step-up alerts, break-glass notifications, and session termination alerts. |
| **15** | **Frontend Design System** | `src/components/dashboard/`<br>`src/components/layout/Header.tsx` | **HIGH REUSABILITY.** Dark enterprise theme (`#080E1B`, `#0E1726`, `#1F2B3F`, `#873BFF`), Lucide icons, Recharts visualizations, WCAG 2.2 AA compliant. | Complete ZTNA Command Center workspace with 14 functional views, real-time access telemetry feed, and session revocation drawer with step-up MFA challenge. |
| **16** | **Test & Feature Flag Infrastructure** | `tests/`<br>`package.json` (`tsx`) | **HIGH REUSABILITY.** Fast `tsx` test execution runner and existing test suite structure. | Centralized `ZtnaFeatureFlagService` managing flags (`ztna.enabled`, `ztna.cae.enabled`, `ztna.simulator.enabled`, `ztna.jit.enabled`), and comprehensive unit/integration test suites. |

---

## 3. IDENTIFIED GAPS & SUBSYSTEMS TO BE CONSTRUCTED

1. **ZTNA Domain Repositories & Data Models:**
   - ProviderConnections, Applications, Connectors, IdentityLinks, DevicePostureRecords, Policies, PolicyVersions, PolicyExceptions, AccessRequests, Approvals, AccessGrants, AccessDecisions, Sessions, EnforcementActions, Events, ControlEvidenceLinks.
2. **Deterministic Zero Trust Policy Decision Engine (PDP):**
   - Implements NIST SP 800-207 multi-attribute evaluation (Identity, Device, Network, Application, Session, Threat Context).
   - Combines rules using strict *deny-overrides*.
   - Emits explainable decision records with obligations, source freshness timestamps, and correlation IDs.
3. **Provider Adapter Abstraction Layer:**
   - Standardized `IZtnaProviderAdapter` contract with documented Capability Manifests, OAuth token rotation, rate-limiting circuit breakers, and webhook signature verification.
4. **Security Event Pipeline & Continuous Access Evaluation (CAE):**
   - High-throughput event normalizer, deduplicator, and state machine (`EVALUATION_STARTED` → `DECISION_ISSUED` → `ENFORCEMENT_REQUESTED` → `ENFORCEMENT_CONFIRMED`).
5. **Just-in-Time (JIT) Third-Party Access Engine:**
   - Sponsor approval workflow, time-boxed validity windows, automatic provider-level session revocation upon expiry.
6. **GRC Control Mapping & Evidence Fabric:**
   - Real-time mapping to ISO 27001:2022 (A.5.15, A.8.20, A.8.24), NIST SP 800-207, CISA ZTMM v2.0, SOC 2 (CC6.1, CC6.2, CC6.3), PCI DSS v4.0.1 (Req 7, 8), and DPDP Act 2023.

---

## 4. CONFLICTS WITH PROMPT & RESOLUTION STRATEGIES

| Conflict Area | Initial State / Risk | Architectural Resolution |
|---|---|---|
| **Audit Log Storage** | Risk of creating a parallel `ztna_audit_logs` table. | **RESOLVED:** All ZTNA audit entries are recorded directly into the existing `EnterpriseAuditService` and SQLite/Postgres `audit_trail` table. No separate audit store. |
| **Asset Duplication** | Applications and devices could inadvertently duplicate the CMDB `assets` table. | **RESOLVED:** Applications and Device Posture records maintain foreign key references (`assetId`) to shared assets. The Private Application Registry extends shared assets. |
| **Enforcement Claims** | Risk of marking access "Revoked" upon sending the command before confirmation. | **RESOLVED:** Distinct states: `ENFORCEMENT_REQUESTED` vs `ENFORCEMENT_CONFIRMED`. Status is confirmed only when the provider returns HTTP 200/204 or verified via follow-up polling. |
| **AI Decision Making** | Risk of using LLMs directly in access control decisions. | **RESOLVED:** Strict separation of concerns. AI Gateway provides natural language explanations and risk insights. Access decisions are 100% deterministic, executed by versioned JSON/TypeScript policies. |
| **Network Probing (SSRF)** | Health checks could probe private networks from SKANDA core servers. | **RESOLVED:** Health checks execute via external connectors or provider APIs. SKANDA core servers never initiate raw TCP/HTTP probes into private internal subnets. |

---

## 5. RISKS & ASSUMPTIONS

### Assumptions
- **A-01:** Organizations using ZTNA maintain at least one enterprise IdP (Microsoft Entra ID, Okta, or standard OIDC/SAML with SCIM).
- **A-02:** When live provider credentials are not yet provisioned by the tenant, the module remains in `INTEGRATION_READY` or `UNVERIFIED` state behind feature flags without generating mock data.
- **A-03:** The browser client is untrusted. All device posture claims must be attested by MDM/EDR telemetry sources (Intune, Defender, CrowdStrike).

### Risks & Mitigations
- **R-01 (Provider API Drift):** Cloudflare, Entra, or Zscaler may alter API schemas or rate limits.  
  *Mitigation:* Capability Manifests record documentation URLs and dates; adapters use defensive schema parsing and circuit breakers.
- **R-02 (Evaluation Latency):** Context enrichment (PIP calls) could introduce latency.  
  *Mitigation:* In-memory cached posture snapshots with strict TTLs; target PDP p95 evaluation latency < 25ms.
- **R-03 (Split-Brain Enforcement):** Network partitions between SKANDA and the provider during emergency revocation.  
  *Mitigation:* Exponential backoff with dead-letter queuing and immediate administrative alerting on `ENFORCEMENT_FAILED`.

---

## 6. ARCHITECTURE DECISION RECORDS (ADRs)

### ADR-001: Deterministic Policy Decision Engine Specification
- **Context:** Zero Trust access decisions require millisecond latency, deterministic evaluation, auditability, and mathematical explainability.
- **Decision:** Implement a native, type-safe, versioned JSON-rule Policy Decision Point (PDP) in TypeScript aligned with NIST SP 800-207, rather than requiring an external compiled WASM/OPA daemon for this module.
- **Status:** ACCEPTED.
- **Consequences:** Zero external binary runtime dependencies; native debugging; sub-10ms evaluation latency; 100% testable in CI.

### ADR-002: Security Event Pipeline & Outbox Architecture
- **Context:** State changes (session creation, posture drift, revocation) must reliably emit events without dual-write inconsistencies.
- **Decision:** Utilize SKANDA's existing `OutboxBrokerService` and `domainEventBus` with transactional persistence in SQLite/Postgres. All inbound provider webhooks must be verified with HMAC signatures, deduplicated with idempotency keys, and written to the transactional outbox before processing.
- **Status:** ACCEPTED.
- **Consequences:** Guarantees at-least-once delivery, zero event loss on process restart, and strictly ordered event processing per subject session.

### ADR-003: Provider Adapter Capability Manifest Pattern
- **Context:** Providers have differing capabilities (e.g., Entra ID supports continuous access evaluation; some legacy SAML IdPs do not support session termination).
- **Decision:** Every provider adapter must implement `IZtnaProviderAdapter` and declare an immutable `CapabilityManifest`. If an operation (e.g. `revokeSession`) is not supported, the adapter returns `ENFORCEMENT_UNSUPPORTED` rather than failing or simulating.
- **Status:** ACCEPTED.
- **Consequences:** Prevents false security claims; enables the UI to accurately reflect provider capabilities.

### ADR-004: Continuous Access Evaluation (CAE) State Machine
- **Context:** When a security event (e.g., device non-compliant, user terminated) occurs, active sessions must be re-evaluated.
- **Decision:** Implement an explicit state machine:
  `EVALUATION_STARTED` ➔ `DECISION_ISSUED` ➔ `ENFORCEMENT_REQUESTED` ➔ `ENFORCEMENT_CONFIRMED` | `ENFORCEMENT_FAILED` | `ENFORCEMENT_UNSUPPORTED`.
- **Status:** ACCEPTED.
- **Consequences:** Prevents race conditions; provides auditable telemetry for SLA/SLO verification.

### ADR-005: Separation of Duties (SoD) & Step-Up MFA
- **Context:** ZTNA administrative operations (policy publishing, session revocation, exception grants) carry severe security blast radiuses.
- **Decision:** Enforce Separation of Duties:
  1. A user cannot approve their own access request.
  2. A policy author cannot unilaterally publish a policy to production without secondary approval.
  3. High-impact operations require Step-Up MFA validation (`verifyStepUpMfaToken`).
- **Status:** ACCEPTED.
- **Consequences:** Eliminates insider threats and aligns directly with ISO 27001:2022 A.5.3 and SOC 2 CC6.2.

---

*Phase 1 Architecture Forensic Assessment complete. Proceeding to Phase 2 Domain Architecture & Phase 3 Foundation Implementation.*
