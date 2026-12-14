# SKANDA ENTERPRISE AI GUARDIAN — AIG-DLP-1 EXECUTION PLAN
# Security Foundation, Multi-Tenant Boundary Hardening and Activation Lock

| Metadata Field | Value |
|---|---|
| Program | SKANDA AI GUARDIAN: Enterprise AI DLP & Governance (v2) |
| Directive ID | `SKANDA-AIG-DLP-1-EXEC-001` |
| Governing Documents | `docs/ai-guardian/AIG_GUARDIAN_MASTER_EXECUTION_DIRECTIVE.md`, `docs/ai-guardian/aig-dlp-1/AIG_DLP_1_DIRECTIVE.md` |
| Execution Phase | `AIG-DLP-1` (Security Foundation and Activation Lock) |
| Target Branch | `ai-guardian/gate-3b` |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| Commit Authorization | `none, working tree only` (No git commits; changes remain in working tree) |
| Authoritative Database | `data/skanda.sqlite` (5,566,464 bytes, SHA-256 `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`) |
| In-Scope Findings | `FIND-001`, `FIND-002`, `FIND-004`, `FIND-005`, `FIND-007`, `FIND-008` |
| Status | **AUTHORITATIVE PHASE EXECUTION PLAN & ARCHITECTURAL BLUEPRINT** |

---

## 1. Phase-Level Architectural Overview

### 1.1 Scope
Establish the zero-trust security foundation, tenant boundary isolation, cryptographic key management architecture, payload privacy containment, persistence and cache boundary, and fail-closed activation lock for the Skanda Enterprise AI Guardian program. No detection, monitoring, or enforcement capabilities are activated during this phase.

### 1.2 Objectives
1. Eliminate automatic boot-time synthetic telemetry generation (`FIND-001`).
2. Enforce server-authoritative tenant derivation, preventing caller query/body tenant overrides (`FIND-002`).
3. Remediate hardcoded cryptographic master key literals via decoupled `KeyProvider` port, fail-closed production KMS guards, and authenticated envelope encryption (`FIND-004`).
4. Prevent raw prompt and document retention in persistent tables (`FIND-005`).
5. Partition AI Guardian persistence and AI cache keys by tenant, preventing cross-tenant leakage (`FIND-007`, `FIND-008`).
6. Author additive schema migration proposals under `docs/ai-guardian/proposed-migrations/` with zero mutation to `data/skanda.sqlite`.
7. Deliver a server-enforced `ActivationLockGuard` defaulting to `LOCKED` across all 7 governed capabilities.

### 1.3 Dependencies
* Node.js v22.23.5 LTS runtime.
* Verified cryptographic JWT authentication middleware (`server/middleware/authMiddleware.ts`).
* Durable Audit Ledger (`server/services/EnterpriseAuditService.ts`).
* In-memory test doubles and ephemeral SQLite test databases.
* Azure Key Vault Managed Identity candidate specification (design and mock only; zero external cloud SDK added).

### 1.4 Deliverables
* `server/lib/tenantScope.ts`: Trusted branded tenant scope abstraction.
* `server/services/aiGuardian/telemetryContainment.ts`: Pure environment classification and synthetic telemetry startup evaluator.
* `server/services/aiGuardian/crypto/KeyProvider.ts`: Cryptographic KeyProvider port, LocalDevelopmentKmsProvider, AzureKeyVaultCandidateProvider mock, envelope encryption engine.
* `server/services/aiGuardian/payloadPrivacy.ts`: Payload privacy and allowlist-based redaction engine.
* `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts`: Tenant-scoped domain persistence service.
* `server/lib/aiResponseCache.ts`: Hardened length-prefixed canonical tenant cache key generator.
* `server/services/aiGuardian/activationLock.ts`: Server-side Activation Lock guard and choke point.
* Proposed migrations in `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`.
* Test suites in `tests/ai-guardian/`.
* Complete suite of 10 formal governance reports in `docs/ai-guardian/aig-dlp-1/`.

### 1.5 Files Affected
* `server.ts`: Decommission automatic boot timer; wire synthetic generator through `shouldStartSyntheticTelemetry`.
* `server/telemetryMonitoringRoutes.ts`: Derive tenant strictly from `req.tenantContext`; reject client overrides.
* `server/services/EnterpriseSecretsManager.ts`: Refactor to consume `KeyProvider` port; isolate legacy fallback.
* `server/services/liveMonitoring/LiveMonitoringPipeline.ts`: Force `rawPayloadPreserved: false` on core tables.
* `server/lib/aiResponseCache.ts`: Canonical length-prefixed encoding and per-tenant bounds.
* `docs/ai-guardian/*`: Governance registers, phase reports, execution evidence.

### 1.6 Security Requirements
* Deny-by-default on all routes and capabilities.
* Zero trust: client-supplied tenant identifiers in headers, query, or body are rejected or ignored.
* AES-256-GCM authenticated encryption with 96-bit CSPRNG nonces and tenant+purpose AAD.
* Zero plaintext credentials, master keys, or raw prompt content in logs, error handlers, traces, queues, or disk.

### 1.7 Database Impact
* **Authoritative Database (`data/skanda.sqlite`):** ZERO impact. Read-only file byte verification enforced at preflight and postflight.
* **Proposed Schemas:** Additive DDL proposed under `docs/ai-guardian/proposed-migrations/` isolated from runner discovery.

### 1.8 API Impact
* No breaking changes to existing valid client workflows.
* Malicious cross-tenant override queries (`GET /api/v1/monitoring?tenantId=victim`) are rejected.
* Generic `/api/persistence/*` rejects reserved AI Guardian keys.
* Stage 8 provisioning / live activation returns `LOCKED` (HTTP 423 / 503).

### 1.9 Acceptance Criteria
* All 6 named findings (`FIND-001`, `002`, `004`, `005`, `007`, `008`) remediated and verified with red-then-green tests.
* 100% pass rate across all new and existing AI Guardian test suites.
* TypeScript diagnostics error delta remains 0 in all modified and new files.
* Authoritative database SHA-256 remains bit-for-bit identical (`995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`).

### 1.10 Automated Tests
* `tests/ai-guardian/ws1-telemetry-containment.test.ts`
* `tests/ai-guardian/ws2-tenant-isolation.test.ts`
* `tests/ai-guardian/ws3-cryptographic-architecture.test.ts`
* `tests/ai-guardian/ws4-payload-privacy.test.ts`
* `tests/ai-guardian/ws5-persistence-cache.test.ts`
* `tests/ai-guardian/ws7-activation-lock.test.ts`
* `tests/ai-guardian/aig-dlp-1-regression-all.ts`

### 1.11 Exit Conditions
* Acceptance Gate criteria (Section 7 of Directive) fully satisfied.
* Completion report delivered with all evidence identifiers.
* Execution halted immediately at Gate 1 boundary; AIG-DLP-2 not started.

### 1.12 Rollback Strategy
* All modifications remain within the local working tree on branch `ai-guardian/gate-3b`.
* Rollback is executed cleanly by reverting uncommitted working tree changes (`git checkout -- <paths>`).

---

## 2. In-Scope Findings Register

| Finding ID | Severity | File / Symbol | Threat Description | Remediating Workstream | Target Status |
|---|:---:|---|---|:---:|:---:|
| **FIND-001** | P0 | `server.ts:7394` (`telemetryIngestionPipeline.startPipeline`) | Unauthenticated boot timer injects fake telemetry for `tenant-acme` into runtime state. | **WS-1** | `REMEDIATED_VERIFIED` |
| **FIND-002** | P0 | `server/telemetryMonitoringRoutes.ts:462` (`req.query.tenantId`) | Client query parameter overrides verified tenant identity, enabling cross-tenant data exfiltration. | **WS-2** | `REMEDIATED_VERIFIED` |
| **FIND-004** | P0 | `server/services/EnterpriseSecretsManager.ts:58` | Hardcoded static master key string literal compromises all wrapped tenant data keys. | **WS-3** | `REMEDIATED_VERIFIED` |
| **FIND-005** | P1 | `server/services/liveMonitoring/LiveMonitoringPipeline.ts:349` | Flag `rawPayloadPreserved: true` stores unminimised prompt content in core SQLite tables. | **WS-4** | `REMEDIATED_VERIFIED` |
| **FIND-007** | P1 | `server.ts:666-789` (`/api/persistence/*`) | Single shared un-partitioned JSON disk file allows race conditions and arbitrary state writes. | **WS-5** | `REMEDIATED_VERIFIED` |
| **FIND-008** | P1 | `server.ts:2455..7110` (AI response cache) | Legacy human-readable cache keys lack tenant scoping, risking cross-tenant response leakage. | **WS-5** | `REMEDIATED_VERIFIED` |

---

## 3. Workstream Execution Plans

### 3.1 Workstream 2 (WS-2): Tenant Identity & Scope
* **Scope:** Universal tenant context verification and compile-time `TenantScope` enforcement.
* **Objectives:** Establish `TenantScope` branded type; enforce strict derivation from JWT; reject query/body overrides; add object-level authorization checks.
* **Dependencies:** `server/middleware/authMiddleware.ts`, `server/lib/tenantGuard.ts`.
* **Deliverables:** `server/lib/tenantScope.ts`, patched `server/telemetryMonitoringRoutes.ts`.
* **Tests:** `tests/ai-guardian/ws2-tenant-isolation.test.ts` (query override rejection, body spoofing, forged tokens, cross-tenant object access).

### 3.2 Workstream 1 (WS-1): Synthetic Telemetry Containment
* **Scope:** Automatic boot timer decommissioning and provenance quarantine.
* **Objectives:** Extract startup decision into pure function `shouldStartSyntheticTelemetry`; fail closed on ambiguous environments; enforce immutable `ProvenanceEnum` at application level.
* **Dependencies:** `WS-2` (Tenant Scope).
* **Deliverables:** `server/services/aiGuardian/telemetryContainment.ts`, patched `server.ts`.
* **Tests:** `tests/ai-guardian/ws1-telemetry-containment.test.ts` (pure function truth tables, generator refusal, provenance immutability, fixture rejection in production).

### 3.3 Workstream 7 (WS-7): Activation Lock
* **Scope:** Centralized fail-closed choke point across all live AI Guardian capabilities.
* **Objectives:** Govern 7 independent capabilities (`LIVE_TELEMETRY_INGESTION`, `EMPLOYEE_MONITORING`, `EXTERNAL_INTEGRATIONS`, `LIVE_DETECTION_ON_CUSTOMER_DATA`, `ENFORCEMENT_AND_BLOCKING`, `ENDPOINT_QUARANTINE`, `PRODUCTION_KEY_PROVISIONING`). Default state `LOCKED`. Require two-person approval and prerequisite verification to unlock.
* **Dependencies:** `WS-2`, `EnterpriseAuditService`.
* **Deliverables:** `server/services/aiGuardian/activationLock.ts`.
* **Tests:** `tests/ai-guardian/ws7-activation-lock.test.ts` (default locked, independent capabilities, ambiguous env locking, store unavailable, same-actor rejection, kill switch).

### 3.4 Workstream 4 (WS-4): Payload Privacy
* **Scope:** Content minimization and canary verification across all observation sinks.
* **Objectives:** Enforce metadata-only persistence defaults; eliminate `rawPayloadPreserved: true`; implement allowlist-based redaction boundary.
* **Dependencies:** `WS-2`, `WS-1`.
* **Deliverables:** `server/services/aiGuardian/payloadPrivacy.ts`, patched `LiveMonitoringPipeline.ts`.
* **Tests:** `tests/ai-guardian/ws4-payload-privacy.test.ts` (canary strings in plain, hex, base64, URL-encoded verified absent from logs, traces, caches, and test DBs).

### 3.5 Workstream 5 (WS-5): Persistence and Cache Isolation
* **Scope:** Partitioning of persistence endpoints and canonical AI cache keys.
* **Objectives:** Provide dedicated `AiGuardianPersistenceService` with strict DTO allowlists; harden `/api/persistence/*`; implement length-prefixed canonical encoding `(tenant, purpose, model, version, inputDigest)` for AI cache.
* **Dependencies:** `WS-2`.
* **Deliverables:** `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts`, patched `server/lib/aiResponseCache.ts`.
* **Tests:** `tests/ai-guardian/ws5-persistence-cache.test.ts` (cache collision defense, length prefixing, cross-tenant eviction limits, persistence authorization).

### 3.6 Workstream 3 (WS-3): Cryptographic Key Architecture
* **Scope:** Decoupled `KeyProvider` port, envelope encryption, and legacy key compatibility.
* **Objectives:** Isolate static master key literal; implement `KeyProvider` port; create `LocalDevelopmentKmsProvider` (strictly dev/test only) and Azure Key Vault mock adapter; implement AES-256-GCM envelope encryption with 96-bit CSPRNG nonces and tenant+purpose AAD; implement legacy dual-read with config fallback (`SKANDA_LEGACY_KMS_KEY`).
* **Dependencies:** `WS-2`, `WS-7`.
* **Deliverables:** `server/services/aiGuardian/crypto/KeyProvider.ts`, patched `EnterpriseSecretsManager.ts`.
* **Tests:** `tests/ai-guardian/ws3-cryptographic-architecture.test.ts` (provider contract, fail-closed production check, AEAD tampering/wrong AAD, dual-read compatibility, static literal absence).

### 3.7 Workstream 6 (WS-6): Database Design (Proposals Only)
* **Scope:** Additive schema proposals and migration protocol rehearsals.
* **Objectives:** Author proposed migration `018_ai_guardian_security_foundation.sql` under `docs/ai-guardian/proposed-migrations/`; specify PostgreSQL RLS queries; implement `SchemaPresenceGuard` for AI Guardian tables.
* **Dependencies:** `WS-2`, `WS-7`.
* **Deliverables:** `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`, `server/services/aiGuardian/SchemaPresenceGuard.ts`.
* **Tests:** Migration rehearsal test against temporary SQLite database (6-step protocol).

---

## 4. Entity Reuse Matrix & Schema Fit Assessment

### 4.1 Entity Reuse Matrix

| Proposed Functional Entity | Existing Platform Entity | Reuse Strategy | Rationale & Architectural Invariant |
|---|---|:---:|---|
| **Tenant Identity Scope** | `RequestContext.tenantContext` | Direct Reuse | Reuses verified JWT tenant context; wraps in branded `TenantScope`. |
| **Audit Events** | `EnterpriseAuditService` / `DurableAuditLedger` | Direct Reuse | All cryptographic, activation lock, and security events emit to existing audit ledger. |
| **Secrets & Keys** | `EnterpriseSecretsManager` | Refactored Core | Secrets manager refactored to consume pluggable `KeyProvider` port without breaking public contracts. |
| **AI Cache** | `server/lib/aiResponseCache.ts` | In-Place Hardening | Upgrades hashing function to length-prefixed canonical encoding with per-tenant quotas. |
| **Activation Lock State** | `aig_activation_gates` (Proposed) | Proposed Additive Table | Isolated state store; guarded by `SchemaPresenceGuard` so missing table fails closed to `LOCKED`. |
| **Domain Persistence** | `aig_tenant_kv_store` (Proposed) | Proposed Additive Table | Replaces generic `/api/persistence/*` JSON blob with tenant-partitioned SQL store. |

### 4.2 Schema Fit Assessment (Proposed Additive Tables)

```sql
-- Proposed Migration: docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql
-- Status: PROPOSED ONLY (Zero application to data/skanda.sqlite)

-- 1. AI Guardian Capability Activation Registry
CREATE TABLE IF NOT EXISTS aig_activation_gates (
  id                          TEXT PRIMARY KEY,
  tenant_id                   TEXT NOT NULL,
  capability                  TEXT NOT NULL, -- LIVE_TELEMETRY_INGESTION, EMPLOYEE_MONITORING, etc.
  status                      TEXT NOT NULL DEFAULT 'LOCKED', -- LOCKED, UNLOCK_REQUESTED, UNLOCKED
  requested_by                TEXT,
  requested_at                TEXT,
  approved_by                 TEXT,
  approved_at                 TEXT,
  approval_basis              TEXT,
  prerequisite_evidence_json  TEXT,
  row_version                 INTEGER NOT NULL DEFAULT 1,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  UNIQUE(tenant_id, capability)
);
CREATE INDEX IF NOT EXISTS idx_aig_gates_tenant ON aig_activation_gates(tenant_id);

-- 2. AI Guardian Domain-Specific Persistence Table
CREATE TABLE IF NOT EXISTS aig_tenant_persistence (
  id                          TEXT PRIMARY KEY,
  tenant_id                   TEXT NOT NULL,
  namespace                   TEXT NOT NULL,
  entry_key                   TEXT NOT NULL,
  entry_value_json            TEXT NOT NULL,
  row_version                 INTEGER NOT NULL DEFAULT 1,
  created_at                  TEXT NOT NULL,
  updated_at                  TEXT NOT NULL,
  UNIQUE(tenant_id, namespace, entry_key)
);
CREATE INDEX IF NOT EXISTS idx_aig_persistence_tenant ON aig_tenant_persistence(tenant_id);
```

---

## 5. Execution Order and Schedule

```
┌────────────────────────────────────────────────────────────────────────┐
│                      AIG-DLP-1 EXECUTION SEQUENCE                      │
├───────┬──────────────────────────────────┬─────────────────────────────┤
│ Step  │ Workstream                       │ Primary Invariant Enforced  │
├───────┼──────────────────────────────────┼─────────────────────────────┤
│ 1     │ WS-3 Exposure Analysis (Reported)│ Immediate-exposure rule     │
│ 2     │ WS-2 Tenant Identity             │ Compile-time TenantScope    │
│ 3     │ WS-1 Synthetic Containment       │ Decommission boot timer     │
│ 4     │ WS-7 Activation Lock             │ Choke point default LOCKED  │
│ 5     │ WS-4 Payload Privacy             │ Zero raw prompt persistence │
│ 6     │ WS-5 Persistence and Cache       │ Tenant-partitioned stores   │
│ 7     │ WS-3 Cryptographic Architecture  │ KeyProvider & AEAD envelope │
│ 8     │ WS-6 Database Proposals          │ Additive DDL & rehearsals   │
│ 9     │ Test Reconciliation & Gate Report│ 10 formal governance docs   │
└───────┴──────────────────────────────────┴─────────────────────────────┘
```
