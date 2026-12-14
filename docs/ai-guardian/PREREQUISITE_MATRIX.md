# SKANDA AI GUARDIAN — Platform Prerequisite Matrix (PG-1 to PG-6)

| Field | Value |
|---|---|
| Phase | AIG-DLP-0 (Architecture & Feasibility Gate) |
| Version | 2.0.0 |
| Date | 2026-11-18 |
| Status | Approved Gating Policy Baseline |
| Scope | Platform Prerequisites Gating Real Telemetry, Employee Data Ingestion, and Enforcement Execution |
| Enforcement | Fail-Closed Architecture — Zero Telemetry or Enforcement Enabled Until Gates Pass |

---

## 1. Executive Summary

Enterprise AI DLP cannot operate safely or legally on top of an unverified multi-tenant platform. Ingesting employee prompts, monitoring web traffic, and executing policy blocks without rigorous controls risks severe data leakage, regulatory penalties (GDPR/EU AI Act), and operational disruption.

Skanda establishes **six mandatory Platform Prerequisites (PG-1 through PG-6)** that strictly gate the transition from design to live operations:

```mermaid
graph TD
    PG1["PG-1: Tenant Data Isolation & Isolation Guards"] --> GATE["Live Product Code & Telemetry Gating"]
    PG2["PG-2: Enterprise KMS & Secret Management"] --> GATE
    PG3["PG-3: Employee Monitoring Charter & Legal Basis"] --> GATE
    PG4["PG-4: Cryptographic Pseudonymisation Engine"] --> GATE
    PG5["PG-5: Authenticated Telemetry & De-mocking"] --> GATE
    PG6["PG-6: Vendor Readback Confirmation Protocol"] --> GATE

    GATE --> PROD["AIG-DLP-1+ Live Implementation"]
```

---

## 2. Detailed Prerequisite Register

### PG-1: Tenant Data Isolation & Zero-Cross-Tenant Guarantees
* **Prerequisite Description:** Verification that multi-tenant isolation is cryptographically and programmatically enforced across database repositories, AI response caches, streaming endpoints, and request identity context.
* **Current Platform Status:** 
  * Verified in AIG-1 prerequisite test baseline: 8 test suites pass (100%), including `tenantIsolation.test.ts`, `tenantDbGuard.test.ts`, `tenantStreamIsolation.test.ts`.
  * Note: Legacy routers identified in `docs/skanda-2.0/10-api-impact-assessment.md` require ongoing auditing to ensure no query param fallback persists on AI Guardian routes.
* **Gating Conditions for Live Data:**
  1. All database queries accessing `aig_*` tables must include `tenant_id` predicate and pass through `TenantDbGuard`.
  2. Multi-tenant AI response cache keys must strictly incorporate `tenant_id` (`T-28`, `T-29`).
  3. No cross-tenant data aggregation in metrics or reporting APIs (`T-33`).
* **Failure Mode (Fail-Closed):**
  * Missing or mismatched `tenant_id` immediately rejects request with `403 TENANT_MISMATCH` and emits audit alert.
* **Verification Criteria & Test IDs:**
  * Tests: `ISO-01` through `ISO-28`, `tenantIsolation.test.ts`, `tenantDbGuard.test.ts`.

---

### PG-2: Secret Management & Enterprise KMS Integration
* **Prerequisite Description:** Decommissioning of all hardcoded fallback keys (`'skanda-hsm-master-kms-cmk-2026'`) and integration with genuine cloud KMS providers (AWS KMS, GCP KMS, Azure Key Vault) via authenticated envelope encryption.
* **Current Platform Status:** 
  * Finding `AIG-F04` / `G-09` documented. AIG-1 verified `EnterpriseSecretsManager` envelope pattern. AIG-DLP-1 migration will replace dev fallback with strict cloud KMS provider enforcement.
* **Gating Conditions for Live Data:**
  1. `NODE_ENV=production` must refuse startup if cloud KMS credentials or provider configuration are missing.
  2. Data Encryption Keys (DEKs) must be wrapped by Customer Managed Keys (CMK) using authenticated AES-256-GCM.
  3. Integration signing keys and webhook secrets must be stored encrypted at rest.
* **Failure Mode (Fail-Closed):**
  * Startup panic or HTTP 500 `KMS_UNAVAILABLE`; zero fallback to unencrypted local storage in production.
* **Verification Criteria & Test IDs:**
  * Tests: `SEC-12`, `SEC-13`, `SEC-14`, `SEC-15`.

---

### PG-3: Employee Monitoring Charter & Legal Basis Gate
* **Prerequisite Description:** Compliance gate requiring each tenant to upload an authorized Employee AI Monitoring Charter and designate an official Data Protection Officer (DPO) before any employee telemetry can be ingested or observed.
* **Current Platform Status:** 
  * Specification complete in `EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`. Charter state machine designed (`NOT_CONFIGURED`, `DRAFT`, `PENDING_LEGAL_REVIEW`, `ACTIVE`, `SUSPENDED`).
* **Gating Conditions for Live Data:**
  1. Tenant must have an `ACTIVE` monitoring charter signed by designated DPO/Legal Officer.
  2. Stated legal basis (e.g. GDPR Art. 6(1)(f) Legitimate Interests with documented LIA, or Art. 6(1)(c) Legal Obligation).
  3. Works council / employee notification proof uploaded and referenced.
* **Failure Mode (Fail-Closed):**
  * Ingestion pipeline drops incoming employee telemetry with `403 MONITORING_CHARTER_REQUIRED` if charter is absent or expired.
* **Verification Criteria & Test IDs:**
  * Tests: `PRIV-01`, `PRIV-03`, `EMPLOYEE_MONITORING_PRIVACY_STANDARD.md` compliance gate.

---

### PG-4: Pseudonymisation & Cryptographic Identity Hashing Engine
* **Prerequisite Description:** Guaranteed pseudonymisation of all employee identifiers (UPN, email, username) at the moment of ingestion using a tenant-specific, KMS-managed HMAC-SHA256 salt.
* **Current Platform Status:** 
  * Specification complete. Standard algorithms defined in `EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`. Separation of duties workflow designed for investigator unmasking.
* **Gating Conditions for Live Data:**
  1. Raw email/username never written to `aig_events` or telemetry logs.
  2. Pseudonymisation salt generated per tenant and stored in KMS; inaccessible to standard application queries.
  3. Two-person authorization (Separation of Duties) required for any re-identification workflow.
* **Failure Mode (Fail-Closed):**
  * Normalisation engine halts event ingestion if tenant salt resolution fails; events rejected with 500 `PSEUDONYMISATION_UNAVAILABLE`.
* **Verification Criteria & Test IDs:**
  * Tests: `PRIV-01`, `PRIV-02`, `PRIV-07`, `ENF-11`.

---

### PG-5: Real Telemetry Ingestion Pipeline & De-Mocking
* **Prerequisite Description:** Total elimination of synthetic/mock telemetry generators (`TelemetryIngestionPipeline.ts` boot job in `server.ts:7293`) and deployment of authenticated, signed HMAC ingestion receivers with per-tenant keys.
* **Current Platform Status:** 
  * Finding `AIG-F01` identified: `server.ts:7293` boots fake Microsoft telemetry generator creating fake `tenant-acme` events. Must be decommissioned in AIG-DLP-1.
* **Gating Conditions for Live Data:**
  1. Boot-time synthetic telemetry generator removed or strictly disabled in production.
  2. Every external webhook endpoint enforces per-tenant HMAC verification (`aig_integration_keys`).
  3. Replay attack protection with timestamp freshness window ($\pm 300\text{ s}$) and idempotency keys.
* **Failure Mode (Fail-Closed):**
  * Unauthenticated, unsigned, or replayed webhooks rejected with 401/403/409; unmapped telemetry dropped.
* **Verification Criteria & Test IDs:**
  * Tests: `SEC-03`, `SEC-04`, `SEC-05`, `SEC-06`, `SEC-18`.

---

### PG-6: Vendor Readback Confirmation Protocol
* **Prerequisite Description:** Strict enforcement state machine preventing the platform from claiming an enforcement action is `CONFIRMED_BLOCKED` without authenticated readback proof from the controlling PEP or gateway.
* **Current Platform Status:** 
  * State machine specified in `AI_ENFORCEMENT_ARCHITECTURE.md`. Antipatterns in legacy UI (`FEATGenAIRiskSentinel.tsx`, red-team wizard) catalogued in `AIG-F03`.
* **Gating Conditions for Live Data:**
  1. External integration signals default to `ENFORCEMENT_REQUESTED_UNCONFIRMED`.
  2. Transition to `CONFIRMED_BLOCKED` requires authenticated readback event or gateway socket drop proof.
  3. Discrepancies between requests and confirmations trigger drift alerts and CAPA findings.
* **Failure Mode (Fail-Closed):**
  * Status remains `ENFORCEMENT_REQUESTED_UNCONFIRMED` or transitions to `ENFORCEMENT_FAILED` on timeout (30 seconds).
* **Verification Criteria & Test IDs:**
  * Tests: `ENF-01`, `ENF-02`, `ENF-03`, `ENF-04`.

---

## 3. Prerequisite Governance Matrix

| Prerequisite ID | Gate Name | Target Sub-Stage for Activation | Mandatory Sign-Off Authority | Blocking Risk if Bypassed |
|---|---|---|---|---|
| **PG-1** | Tenant Isolation | AIG-DLP-1 (Schema & DB) | Principal Enterprise Architect | Cross-tenant data spill; catastrophic regulatory violation |
| **PG-2** | KMS Integration | AIG-DLP-1 (Schema & DB) | Chief Security Officer / SecArch | Credential compromise across all integrated tenants |
| **PG-3** | Monitoring Charter | AIG-DLP-2 (Classifier & Ingestion) | Data Protection Officer (DPO) | Unlawful surveillance liability; GDPR fines up to €20M / 4% |
| **PG-4** | Pseudonymisation | AIG-DLP-2 (Classifier & Ingestion) | Privacy Architect / DPO | Insider snooping on employee private browsing |
| **PG-5** | Real Ingestion | AIG-DLP-2 (Classifier & Ingestion) | Lead Integration Engineer | Falsified compliance audits based on synthetic events |
| **PG-6** | Readback Protocol | AIG-DLP-4 (Enforcement & Gateway) | GRC Architect & SecOps Lead | "Paper-tiger" security: claiming blocking when data leaked |
