# SKANDA AI GUARDIAN — Domain Entity Reuse & Platform Integration Matrix

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Architectural Design Baseline |
| Scope | Domain Entity Reuse Across UCME, Evidence Hub, AuditLedger, ZTNA, and Core Platform |
| Objective | Prevent duplicative schemas, unify compliance reporting, eliminate legacy antipatterns |

---

## 1. Executive Summary & Design Principles

Enterprise GRC and security platforms frequently suffer from entity proliferation: multiple disjointed tables for "controls", "policies", "risks", and "audit events".

Skanda AI Guardian follows four strict integration principles:
1. **Reuse Existing Enterprise Core Entities:** Where Skanda already possesses a mature, tested domain service (e.g., UCME for controls, Evidence Hub for cryptographic artifacts, DurableAuditLedger for tamper-evident logging), AI Guardian attaches directly to that entity.
2. **Reuse Code Patterns, Not Incompatible Rows:** Where an existing service solves an identical algorithmic problem but operates on a different domain (e.g., ZTNA policy engine for network access vs AI Guardian for data classification), AI Guardian reuses the proven software design, state machine, and algorithms, but uses dedicated, schema-isolated tables.
3. **Single Source of Truth:** An AI system or risk registered in ISO 42001 must be identical to the AI system governed by AI Guardian DLP.
4. **Strict Exclusion of Legacy Antipatterns:** Prohibit the use of unisolated global persistence, raw payload logging, and mock generators.

---

## 2. Comprehensive Entity Reuse Register

| Domain Concept | Existing Skanda Service / Entity | Attachment Mode | Justification & Architectural Boundary |
|---|---|---|---|
| **Compliance Controls & Frameworks** | `cm_framework_versions`, `cm_requirements`, `cm_requirement_mappings` (UCME Phase 1) | **Direct Reference** | AI Guardian maps DLP controls directly to ISO 42001, NIST AI RMF, and EU AI Act requirements via UCME requirement IDs. Zero duplicative control tables. |
| **Audit Ledger & Action Logging** | `EnterpriseAuditService` $\rightarrow$ `DurableAuditLedger` (`server/services/audit/`) | **Direct Reuse** | AI Guardian emits events into the append-only, SHA-256 hash-chained ledger using dedicated action namespaces: `aig.decision`, `aig.reveal`, `aig.policy.*`, `aig.exception.*`, `aig.capture.*`. |
| **Evidence Artifacts & Attestations** | `SecureEvidenceService` / Canonical Evidence Pipeline | **Direct Reuse** | Generated compliance artifacts (policy version snapshots, simulation reports, coverage audits) are registered with SHA-256 digests in the central Evidence Hub. |
| **AI System Registry** | `AISystemRecord` (`server/iso42001Routes.ts:63-78`) | **Extend & Persist** | Extends the in-memory ISO 42001 AI system record into the persisted `aig_ai_applications` table. Adds discovery metadata, approval status, and permitted data classifications. |
| **AI System Impact Assessment (AI-SIA)** | `AISIARecord` (`server/iso42001Routes.ts:119-137`) | **Direct Reference** | Links governed AI applications directly to their formal AI-SIA. High-risk systems automatically inherit stricter DLP inspection policies. |
| **Risk Register & CAPA** | `EnterpriseRiskIntelligenceEngine` & `CapaLifecycleEngine` | **Direct Integration** | DLP security incidents and policy drift generate standard platform Findings and CAPA items, automatically updating the enterprise risk register. |
| **Policy Engine Pattern** | `ZtnaPolicyEngine.ts` (`server/services/ztna/`) | **Pattern Reuse (New Tables)** | Reuses the deterministic evaluation pattern: deny-by-default, most-restrictive-wins, decision trace, and simulation mode. Operates on dedicated `aig_policies` tables. |
| **Enforcement State Machine** | `ZtnaEnforcementService.ts` (`server/services/ztna/`) | **Pattern Reuse (New Tables)** | Reuses the truthful enforcement state machine: `REQUESTED` $\rightarrow$ `ACKNOWLEDGED` $\rightarrow$ `CONFIRMED` $\rightarrow$ `RECONCILED`. Prevents fake enforcement claims. |
| **Signed Ingestion Pipeline** | `ZtnaSecurityEventPipeline.ts` (`server/services/ztna/`) | **Pattern Reuse (Extended)** | Reuses HMAC-SHA256 signature verification and idempotency de-duplication, but replaces global shared secrets with per-tenant KMS-managed keys. |
| **Identity & Authorization** | `requestIdentity.ts`, `server/rbac/permissions.ts` | **Direct Extension** | Resolves tenant and actor context from authenticated session tokens; registers `ai_guardian.*` permissions in the unified platform RBAC registry. |
| **Feature Flagging** | `ZtnaFeatureFlagService` pattern | **Direct Extension** | Tenant-level feature flags (e.g. `ai_guardian.enabled`, `ai_guardian.capture.enabled`) managed via the platform feature governance engine. |
| **Navigation & UI Shell** | `src/navigation/navConfig.ts`, `PageLayout`, `StateView` | **Direct Extension** | AI Guardian registers workspaces under the existing "AI Governance" navigation destination using standard design tokens. |

---

## 3. Detailed Architectural Cross-References

### 3.1 UCME (Unified Control Mapping Engine) Integration
```mermaid
flowchart LR
    AIG_POL["AI Guardian DLP Policy\n(aig_policies)"]
    AIG_EVT["AI Guardian Incident\n(aig_events)"]
    UCME_REQ["UCME Requirement\n(cm_requirements)"]
    UCME_MAP["Control Mapping\n(cm_requirement_mappings)"]
    FW["Frameworks\n(ISO 42001 / NIST AI RMF / EU AI Act)"]

    AIG_POL -->|"Governs & Enforces"| UCME_REQ
    AIG_EVT -->|"Provides Verification Evidence"| UCME_REQ
    UCME_REQ --> UCME_MAP
    UCME_MAP --> FW
```
* **No Redundant Framework Data:** AI Guardian never stores separate copies of ISO/IEC 42001 or NIST AI RMF clauses. It queries `cm_requirements` by `requirement_id`.
* **Automated Audit Evidence:** When an auditor inspects an ISO 42001 control (e.g. Control B.7.2 - Data Protection for AI Systems), UCME links directly to AI Guardian policy version snapshots and confirmed enforcement statistics.

### 3.2 DurableAuditLedger Integration
* **Append-Only Hash Chaining:** Every administrative action, policy mutation, identity reveal, and configuration update is logged via `EnterpriseAuditService.log()`.
* **Namespace Standardization:**
  * `aig.policy.created` / `aig.policy.published` / `aig.policy.archived`
  * `aig.decision.inline_block` / `aig.decision.inline_warn`
  * `aig.reveal.requested` / `aig.reveal.approved` / `aig.reveal.executed`
  * `aig.integration.key_rotated`
  * `aig.charter.signed` / `aig.charter.suspended`
* **Zero Payload in Audit:** Audit entries store the actor, tenant ID, action, SHA-256 digest of modified entities, and client IP. No prompt contents are ever passed to the audit logger.

### 3.3 Evidence Hub Integration
* Policy simulation runs produce signed `SimulationReport` artifacts.
* Monthly coverage and monitoring posture assessments produce signed `CoverageAttestation` artifacts.
* Artifacts are registered with `SecureEvidenceService`, generating immutable SHA-256 digests verifiable by external auditors.

---

## 4. Strict Antipattern Exclusion Register

To maintain enterprise security, privacy, and performance standards, the following legacy codebase components and patterns are strictly barred from AI Guardian:

| Legacy Component / Pattern | Location in Codebase | Reason for Prohibition | AI Guardian Replacement |
|---|---|---|---|
| **Global Persistence Store** | `/api/persistence/*`, `server/persistenceRoutes.ts` | Allows unverified client-supplied tenant overrides (`G-01`); lacks schema validation and indexing. | Dedicated `aig_*` tables with `TenantDbGuard` and programmatic tenant scoping. |
| **Raw Payload Preservation** | `rawPayloadPreserved: true` (`LiveMonitoringPipeline.ts:349`) | Retains raw prompt texts and payloads indefinitely in SQLite, violating data minimisation (`G-13`). | Minimised `aig_events` schema storing metadata, labels, and match counts only. Content is volatile in memory. |
| **Hardcoded KMS Literals** | `'skanda-hsm-master-kms-cmk-2026'` (`EnterpriseSecretsManager.ts:58`) | Derives master keys from static string constants; lacks genuine HSM backing (`G-09`). | Standard cloud KMS integration (AWS/GCP/Azure) with per-tenant envelope encryption. |
| **Synthetic Boot Generator** | `TelemetryIngestionPipeline.ts` (`server.ts:7293`) | Boots background timer fabricating fake Microsoft telemetry and passes for `tenant-acme` (`AIG-F01`). | Authenticated, signed HMAC webhook receivers processing genuine external telemetry. |
| **Client-Supplied Tenant Fallback** | `req.query.tenantId || req.body.tenantId` (`telemetryMonitoringRoutes.ts:462`) | Vulnerable to cross-tenant spoofing and unauthorized data injection (`AIG-F02`). | Strict session derivation via `requestIdentity.ts`; client overrides rejected with `403 TENANT_MISMATCH`. |
| **Fabricated UI Enforcements** | `FEATGenAIRiskSentinel.tsx`, red-team wizard (`server/iso42001Routes.ts`) | Claims `BLOCKED` with fake SHA-256 hashes generated via `Math.random()` (`AIG-F03`). | Verifiable enforcement state machine backed by controlling PEP readback receipts. |
