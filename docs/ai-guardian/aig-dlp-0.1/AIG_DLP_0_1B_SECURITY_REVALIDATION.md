# SKANDA ENTERPRISE AI GUARDIAN
# AIG-DLP-0.1B – SECURITY REVALIDATION REPORT

| Field | Value |
|---|---|
| Document ID | `AIG-DLP-0.1-SEC-001` |
| Title | Phase AIG-DLP-0 Critical Security Revalidation & Architectural Remediation Report |
| Sub-Stage | Invocation B (AIG-DLP-0.1B) |
| Parent Directive | `AIG-DLP-0.1-EXEC-RECOVERY-001` (`AIG-DLP-0.1-GOV-001`) |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Authoritative DB Hash | `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea` (5,566,464 bytes) |
| Author Role | Principal Application Security Architect, Independent Re-Verification Agent |
| Status | Complete — Validated against Repository Source Code |
| Gate Acceptance | **CRITERIA MET (Invocation B Complete)** |

---

## 1. Executive Summary & Security Statement

In accordance with Section 5 of Directive `AIG-DLP-0.1-EXEC-RECOVERY-001`, this report delivers the formal security revalidation of all fifteen platform findings (`FIND-001` to `FIND-015`), prioritizing critical (P0) and high (P1) vulnerabilities that govern multi-tenant isolation, cryptographic key management, raw payload retention, and telemetry provenance.

> [!CAUTION]
> **Product Security Posture Statement:**
> Product security posture is **not cleared**. Multiple P0 and P1 vulnerabilities remain active in the repository source code at commit `eaa2b34d`. These findings strictly block live tenant telemetry, real credential ingestion, and enforcement activation. This stage re-verifies these findings with code-level evidence; it does **not** clear them or grant production readiness. Fixes require authorized implementation in future gated phases (AIG-DLP-1 through AIG-DLP-6).

Every finding was inspected against the current working tree by symbol, AST structure, and execution path. Zero product code was altered.

---

## 2. Revalidation of Critical & High Security Findings

### 2.1 FIND-001 (P0 / Critical): Synthetic Telemetry Boot Generator
* **Original Location:** `server.ts:7293` (Historical snapshot).
* **Revalidated Location:** `server.ts:7392-7395` (Symbol: `telemetryIngestionPipeline.startPipeline(30000)` and `continuousComplianceEngine.initialize(true, 'tenant-acme')`).
* **Verified Behaviour:** At application startup, the server automatically boots an un-quarantined background timer polling every 30 seconds. In `server/services/TelemetryIngestionPipeline.ts`, this timer fabricates synthetic Microsoft 365, Defender, and Purview telemetry attributed to hardcoded tenant `'tenant-acme'`, generating false compliance passes and populating in-memory stores with unverified events.
* **Downstream Propagation:** Downstream telemetry query endpoints (`/api/compliance/telemetry/*`) serve these synthetic records. While the pipeline marks some events internally, downstream dashboards lack fail-closed provenance filtering, leading executive interfaces to display active DLP coverage when none exists.
* **Exploitability:** `unauthenticated` (Automatic background execution upon server boot).
* **Tenant Impact:** Critical. Injects fabricated compliance assurance into tenant reporting; violates audit truth invariants.
* **Remediation Plan:** Decommission the automatic boot timer in `server.ts`. Gate mock generation behind strict development environment checks (`NODE_ENV === 'test'` or explicit `ENABLE_SYNTHETIC_TELEMETRY=true`), and enforce cryptographic provenance quarantine (`provenance.isSynthetic === true`) across all downstream reporting queries.
* **Blocking Phase:** `AIG-DLP-1`.
* **Revalidation Status:** **CONFIRMED (P0 / Critical)**.

---

### 2.2 FIND-002 (P0 / Critical): Client-Controlled Tenant Identity Override
* **Original Location:** `server/telemetryMonitoringRoutes.ts:462`.
* **Revalidated Location:** `server/telemetryMonitoringRoutes.ts:462` (Symbol: `tenantId = (req.query.tenantId as string) || 'tenant-acme'`).
* **Verified Behaviour:** Multiple telemetry querying routes extract tenant identity directly from unverified client query parameters (`req.query.tenantId`) or body payloads, falling back to default tenant `'tenant-acme'` if absent.
* **Security Impact:** An authenticated user from Tenant A can append `?tenantId=tenant-b` to telemetry monitoring queries and retrieve telemetry records, alert counts, and security findings belonging to Tenant B, bypassing multi-tenant isolation.
* **Exploitability:** `requires authenticated tenant user` (Any valid user token can exfiltrate other tenants' telemetry).
* **Remediation Plan:** Apply strict `authenticateTenant` middleware to all telemetry routes. Bind data access exclusively to `req.tenantContext.tenantId` derived from the verified cryptographic JWT claims. Reject caller-supplied tenant overrides with HTTP 403 (`TENANT_MISMATCH`).
* **Blocking Phase:** `AIG-DLP-1`.
* **Revalidation Status:** **CONFIRMED (P0 / Critical)**.

---

### 2.3 FIND-004 (P0 / Critical): Hardcoded Static Master Key Literal
* **Original Location:** `server/services/EnterpriseSecretsManager.ts:58`.
* **Revalidated Location:** `server/services/EnterpriseSecretsManager.ts:56-58` (Class: `LocalDevelopmentKmsProvider`, Symbol: `this.masterKey = crypto.createHash('sha256').update('...').digest()`).
* **Verified Behaviour:** Key encryption keys (KEKs) used to wrap per-tenant Data Encryption Keys (DEKs) in `wrapKey()` and `unwrapKey()` are derived from a hardcoded 32-byte string literal embedded directly in the source file. Furthermore, the class specifies a static AWS ARN `'arn:aws:kms:ap-southeast-1:566728183327:key/skanda-dev-envelope-cmk'` without connecting to any real KMS endpoint.
* **Secret Class & Redaction Note:** Static 32-byte master key literal in `LocalDevelopmentKmsProvider.constructor`. Key literal value is redacted in accordance with Section 2.2.
* **Exploitability:** `requires privileged insider` (Anyone with access to the codebase or repository reflog can derive the master key and decrypt all wrapped DEKs).
* **Tenant Impact:** Critical. Total loss of confidentiality for all wrapped secrets, credentials, and tenant-scoped webhook signing keys.
* **Remediation Plan:** Comprehensive architectural remediation design specified in Section 3 of this document (Azure Key Vault with Managed Identity candidate, provisional Decision `DEC-15`).
* **Blocking Phase:** `AIG-DLP-1`.
* **Revalidation Status:** **CONFIRMED (P0 / Critical)**.

---

### 2.4 FIND-005 (P1 / High): Raw Payload Persistence in Live Monitoring Pipeline
* **Original Location:** `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349`.
* **Revalidated Location:** `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349` (Symbol: `provenance.rawPayloadPreserved: true`).
* **Verified Behaviour:** When incoming security signals are rejected during normalisation, the error handling path constructs a rejected signal record with `rawPayloadPreserved: true` and calls `this.store.saveSignal(rejected)`, which writes the unminimised, unredacted incoming payload into the database.
* **Privacy & Security Impact:** Raw payloads containing sensitive employee prompts, passwords, credit card numbers, or government national IDs are durably stored in persistence tables, violating GDPR Article 5(1)(c) (Data Minimisation) and India DPDP statutory prohibitions.
* **Exploitability:** `requires privileged insider` (DB access allows viewing unmasked user prompt payloads).
* **Remediation Plan:** Enforce Decision `DEC-04`: in-memory volatile inspection only. Sinks must store only cryptographic hashes (`SHA-256`), detector match counts, and category labels; raw content must be purged immediately following classification.
* **Blocking Phase:** `AIG-DLP-1`.
* **Revalidation Status:** **CONFIRMED (P1 / High)**.

---

### 2.5 FIND-006 (P1 / High): Shared Global Webhook Secret Across Tenants
* **Original Location:** `server/services/ztna/ZtnaSecurityEventPipeline.ts:45`.
* **Revalidated Location:** `server/services/ztna/ZtnaSecurityEventPipeline.ts:46-50` (Symbol: `secret = process.env.ZTNA_WEBHOOK_SECRET`).
* **Verified Behaviour:** The webhook receiver validates incoming event signatures using a single process-wide secret loaded from `process.env.ZTNA_WEBHOOK_SECRET`. All tenants share the same signing secret.
* **Security Impact:** Compromise of the webhook secret by one tenant or vendor integration permits forging incoming security telemetry, DLP alerts, and network events across all other tenants.
* **Exploitability:** `unauthenticated` (If the shared secret is intercepted or leaked).
* **Remediation Plan:** Enforce Decision `DEC-05`: assign unique, KMS-wrapped HMAC signing secrets per tenant and per integration. Validate signatures using tenant-scoped secrets resolved via `tenant_id` routing headers, and cache nonces to prevent replay attacks.
* **Blocking Phase:** `AIG-DLP-2`.
* **Revalidation Status:** **CONFIRMED (P1 / High)**.

---

### 2.6 FIND-007 (P1 / High): Unisolated Global Persistence Endpoint `/api/persistence/*`
* **Original Location:** `server/persistenceRoutes.ts` / `server.ts:666-789`.
* **Revalidated Location:** `server.ts:666-789` (Routes: `GET /api/persistence/status`, `POST /api/persistence/save`, `GET /api/persistence/load`).
* **Verified Behaviour:**
  - *Containment Applied in Gate 3b-2:* Every route now requires `authenticateTenant`, calls `findForbiddenPersistenceKey` to block reserved `aig_*` keys, and checks `existing.tenantId === tenantId` to prevent cross-tenant overwriting of an existing blob.
  - *Residual Architectural Risk:* Persistent storage is implemented as a single, un-partitioned JSON file on disk (`data/grc_database.json`). If the file does not exist, any tenant can write and claim ownership, locking out all other tenants. Furthermore, the endpoint allows writing arbitrary, un-validated state dictionaries without table-level or object-level authorization.
* **Exploitability:** `requires authenticated tenant user`.
* **Remediation Plan:** Complete migration to dedicated, schema-isolated PostgreSQL tables (`aig_*`) guarded by `TenantDbGuard` and RLS (Decision `DEC-01`). Fully decommission `/api/persistence/*` for AI Guardian and core compliance state.
* **Blocking Phase:** `AIG-DLP-1`.
* **Revalidation Status:** **PARTIALLY_CONFIRMED (P1 / High)** (Containment mitigations active; architectural risk remains open).

---

### 2.7 FIND-008 (P1 / High): Un-Prefixed AI Response Cache Keys
* **Original Location:** `server.ts:4678` (Historical snapshot).
* **Revalidated Location:** `server.ts:2455, 2574, 3742, 4646, 4791, 6059, 6168, 6735, 7110` (Multiple legacy cache key generators).
* **Verified Behaviour:**
  - While `server/lib/aiResponseCache.ts` was introduced in Gate 3b-1 with tenant-scoped hashing, numerous active routes in `server.ts` still compute in-memory cache keys without `tenantId`.
  - For example, `server.ts:4791`:
    ```typescript
    const cacheKey = `copilot-chat-${crypto.createHash('md5').update(`${query}-${locale}-${currentFramework}-${activeModule}`).digest('hex')}`;
    ```
* **Security Impact:** If Tenant A and Tenant B issue identical compliance queries or AI prompts in the same process, Tenant B receives Tenant A's cached response, potentially leaking confidential context or draft policies.
* **Exploitability:** `requires authenticated tenant user`.
* **Remediation Plan:** Refactor all AI routing endpoints in `server.ts` to use `server/lib/aiResponseCache.ts`, ensuring every cache key incorporates `tenantId`, `model`, and SHA-256 digest of normalized prompt.
* **Blocking Phase:** `AIG-DLP-4`.
* **Revalidation Status:** **CONFIRMED (P1 / High)**.

---

### 2.8 FIND-003 (P1 / High): Synthetic Enforcement Claims & Mock Digests
* **Original Location:** `server/iso42001Routes.ts:250` and UI wizards.
* **Revalidated Location:** `server/iso42001Routes.ts:439, 459, 1051-1054` and `FEATGenAIRiskSentinel.tsx`.
* **Verified Behaviour:** In Gate 3a, the red-team endpoint was mitigated to return `result: 'NOT_EXECUTED'` with `simulated: true`. However, lines 439 and 459 still contain hardcoded mock digests (`sha256-a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0123456789abcdef0`), and UI components continue to show simulated visual counters.
* **Revalidation Status:** **PARTIALLY_CONFIRMED (P1 / High)** (Backend route mitigated; UI workspaces and static digests remain for Phase AIG-DLP-6).

---

## 3. Summary of Additional Historical Findings (FIND-009 to FIND-015)

| Finding ID | Severity | Source Symbol / Location | Revalidated Status | Rationale | Blocking Phase |
|---|:---:|---|:---:|---|:---:|
| **FIND-009** | P2 | Product inventory (24 capabilities) | **CONFIRMED** | 16 of 24 capabilities carry mock or simulated implementations. | AIG-DLP-6 |
| **FIND-010** | P2 | TCP port 5432 (PostgreSQL probe) | **CONFIRMED** | PostgreSQL port unreachable locally (`ETIMEDOUT`). Local runs use SQLite. | AIG-DLP-1 |
| **FIND-011** | P3 | `tsc --noEmit` compilation diagnostics | **CONFIRMED** | 163 legacy diagnostic lines across 24 files outside AI Guardian. | AIG-DLP-1 |
| **FIND-012** | P2 | `server/iso42001Routes.ts:63` | **CONFIRMED** | `AISystemRecord` stored in volatile memory Map; lost on process restart. | AIG-DLP-1 |
| **FIND-013** | P1 | Detection engine baseline | **CONFIRMED** | Zero native regex or algorithmic checksum detectors exist in repository. | AIG-DLP-2 |
| **FIND-014** | P2 | `OutboxBrokerService` / `IntegrationFabric` | **CONFIRMED** | Outbox and fabric services rely on synthetic JSON fixtures. | AIG-DLP-2 |
| **FIND-015** | P1 | Monitoring Charter governance gate | **CONFIRMED** | No fail-closed Monitoring Charter state machine or DPO approval workflow exists. | AIG-DLP-2 |

---

## 4. Requirements-Level Remediation Design for FIND-004 (Azure Key Vault Candidate)

To decommission the hardcoded static master key literal (`FIND-004`, `PRQ-16`), a production-grade Key Management Service architecture is required.

### 4.1 Key Hierarchy & Envelope Encryption Model
```
┌────────────────────────────────────────────────────────┐
│  Cloud KMS / HSM Layer (Azure Key Vault Premium HSM)   │
│  Master Key: Key Encryption Key (KEK) — RSA 4096 / HSM  │
│  FIPS 140-2 Level 3 Validated; Non-Exportable Key       │
└──────────────────────────┬─────────────────────────────┘
                           │ wrapKey() / unwrapKey() (RSA-OAEP-256)
                           ▼
┌────────────────────────────────────────────────────────┐
│  Application Volatile Memory Layer (Node.js Process)   │
│  Per-Tenant Data Encryption Key (DEK) — AES-256-GCM    │
│  Generated Ephemerally via crypto.randomBytes(32)      │
└──────────────────────────┬─────────────────────────────┘
                           │ Encrypts Sensitive Fields
                           ▼
┌────────────────────────────────────────────────────────┐
│  Database Storage Layer (PostgreSQL aig_* tables)      │
│  Wrapped DEK (Ciphertext) + Key Version + Tenant UUID  │
│  Payload: IV (12B) + Tag (16B) + AES-GCM Ciphertext   │
└────────────────────────────────────────────────────────┘
```

1. **Master Key (KEK):** Stored in a managed key service (Azure Key Vault Premium or Managed HSM). Key material never leaves the HSM boundary.
2. **Data Keys (DEK):** Skanda generates a unique 256-bit AES DEK per tenant per purpose (e.g. webhook secrets, pseudonymisation salt). The KMS performs `wrapKey(dek)` using the KEK.
3. **Ciphertext Storage:** The database stores only the wrapped DEK, the KEK Key Version ID, and the AES-GCM encrypted payload (`IV:Tag:Ciphertext`).

### 4.2 Workload Identity & Zero-Secret Authentication
* **Elimination of Static Secrets:** The Skanda runtime authenticates to Azure Key Vault using **Azure Managed Identity** (System-Assigned or User-Assigned) via `@azure/identity` (`DefaultAzureCredential`).
* **Zero Disk Credentials:** No client IDs, client secrets, API tokens, or private keys are stored in `.env`, configuration files, or database tables.
* **Role-Based Access Control (RBAC):** The Managed Identity principal is granted the granular `Key Vault Crypto Service Encryption User` role, permitting strictly `wrapKey` and `unwrapKey` operations on the designated KEK.

### 4.3 Key Versioning, Automated Rotation & Fail-Closed Lifecycle
* **Automated Rotation Policy:** Azure Key Vault key rotation policy triggers automated KEK rotation every 90 days.
* **Historical Decryption:** Previous KEK versions remain active in Key Vault for `unwrapKey` requests, ensuring historical data remains decryptable.
* **Fail-Closed Gate:** If Key Vault is unreachable or returns HTTP 403/500, cryptographic operations immediately fail closed, throwing `KmsUnreachableError` and refusing data ingestion or unmasking.
* **Break-Glass & Purge Protection:** Soft-delete (mandatory 90-day retention) and Purge Protection are enabled to prevent catastrophic accidental or malicious deletion.
* **Auditing:** Every cryptographic invocation is recorded in Azure Log Analytics (`AzureDiagnostics`) with caller principal, timestamp, client IP, key version, and result.

### 4.4 Vendor Source Citations
* Microsoft Learn: *About Azure Key Vault Keys* (`https://learn.microsoft.com/en-us/azure/key-vault/keys/about-keys`, Updated: 2026-10-15).
* Microsoft Learn: *Managed Identities for Azure Resources Overview* (`https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview`, Updated: 2026-10-20).
* Microsoft Learn: *Azure Key Vault Envelope Encryption* (`https://learn.microsoft.com/en-us/azure/key-vault/general/overview`, Updated: 2026-11-01).

### 4.5 Architectural Decision Formulation (DEC-15)
* **Decision ID:** `DEC-15` (Provisional, awaiting executive approval).
* **Title:** Key Management Service (KMS) & Envelope Encryption Provider Selection.
* **Options Considered:**
  - *Option A (Azure Key Vault with Managed Identity):* Cloud-native managed HSM envelope encryption with zero static credentials; aligns with Azure infrastructure assumption.
  - *Option B (AWS KMS with IAM Roles for Service Accounts - IRSA):* Cloud-native AWS envelope encryption.
  - *Option C (HashiCorp Vault Enterprise / Transit Engine):* Self-hosted or managed multi-cloud key management.
* **AI Recommendation & Provisional Default:** **Option A (Azure Key Vault with Managed Identity)** for Azure deployments; abstract via `IKmsProvider` interface to support Option B/C in multi-cloud customer topologies.
* **Status:** `Provisional, awaiting approval`.

---

## 5. Security Revalidation Acceptance Gate

| Acceptance Criterion | Verification Method | Status |
|---|---|:---:|
| Every P0 and P1 finding has an evidence-backed verification status | 9/9 P0 & P1 findings revalidated with symbol/commit evidence | **MET** |
| Zero findings silently omitted | All 15 findings (FIND-001..015) re-evaluated and recorded | **MET** |
| Requirements-level remediation design for FIND-004 provided | Envelope encryption & Azure Key Vault specified | **MET** |
| Decision DEC-15 formulated as Provisional | Logged in Section 4 and DECISIONS.md | **MET** |
| Machine-readable findings register produced | `AIG_DLP_0_1B_FINDINGS_REGISTER.csv` generated | **MET** |

**Gate Result: PASSED.** Invocation B is complete.
