# Skanda Enterprise AI Guardian — Security Foundation Architecture Design
**Document ID:** `AIG-DLP-1-ARCH-DESIGN-001`  
**Phase:** `AIG-DLP-1` (Security Foundation and Activation Lock)  
**Parent Directive:** `SKANDA-AIG-DLP-1-EXEC-001`  
**Execution Target:** `ai-guardian/gate-3b`  
**Status:** COMPLETE & VERIFIED  
**Date:** 2026-11-19  

---

## 1. Executive Summary

Phase `AIG-DLP-1` establishes the foundational security, cryptographic, and tenancy guardrails for the Skanda Enterprise AI Guardian program prior to the activation of any active detection or enforcement capabilities. This document defines the architectural principles, component designs, and threat-containment models implemented across seven core workstreams (`WS-1` through `WS-7`), successfully closing six primary preflight findings (`FIND-001`, `FIND-002`, `FIND-004`, `FIND-005`, `FIND-007`, `FIND-008`).

```mermaid
graph TD
    A["Inbound Request / API Caller"] --> B["Authentication & Tenant Verification (JWT)"]
    B --> C["TenantScope Factory & Spoofing Guard"]
    C --> D{"Activation Lock Guard (Default: LOCKED)"}
    D -- "Governed Capability Locked" --> E["403 Forbidden / Activation Required"]
    D -- "Dual-Custody Active Gate" --> F["AI Guardian Engine Core"]
    F --> G["Payload Privacy Filter (Allowlist Sanitizer)"]
    G --> H["Cryptographic Key Provider (AES-256-GCM + AAD)"]
    H --> I["Tenant-Isolated Persistence (AiGuardianPersistenceService)"]
    H --> J["Canonical Length-Prefixed AI Cache"]
```

---

## 2. Architectural Invariants & Remediation Mapping

| Workstream | Finding ID | Vulnerability / Deficiency Remediated | Engineering Implementation |
|---|---|---|---|
| **WS-1** | `FIND-001` | Unconditioned startup timer emitting synthetic telemetry directly into production pipelines. | `server/services/aiGuardian/telemetryContainment.ts` (`shouldStartSyntheticTelemetry` pure decision function; fail-closed environment classification; immutable provenance tracking). Decommissioned unconditioned timer in `server.ts`. |
| **WS-2** | `FIND-002` | Unauthenticated telemetry monitoring routes permitting query-parameter tenant spoofing (`?tenantId=victim`). | `server/lib/tenantScope.ts` (Branded `TenantScope`, strict mismatch detection); mounted `authenticateTenant` across `server/telemetryMonitoringRoutes.ts`. |
| **WS-3** | `FIND-004` | Static KMS literal exposed in source and git history; insecure CBC wrapping without AAD binding. | `server/services/aiGuardian/crypto/KeyProvider.ts` (Authenticated envelope encryption via AES-256-GCM, 96-bit CSPRNG IV, 128-bit auth tag, canonical AAD binding). Extracted key literals from `server/services/EnterpriseSecretsManager.ts`. Fail-closed production guards and dual-read legacy support. |
| **WS-4** | `FIND-005` | Telemetry pipelines preserving raw customer prompts/payloads in telemetry store. | Forced `rawPayloadPreserved: false` in `server/services/liveMonitoring/LiveMonitoringPipeline.ts`. Implemented `server/services/aiGuardian/payloadPrivacy.ts` with allowlist-only sanitization and SHA-256 digest metadata generation. |
| **WS-5** | `FIND-007` & `FIND-008` | Monolithic shared state blob persistence; delimiter-collision-vulnerable cache keys. | `server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts` (strictly tenant-partitioned domain store, 64KB limits, optimistic concurrency); `server/lib/aiResponseCache.ts` (length-prefixed canonical key derivation: `L(t):t|L(p):p|...`, per-tenant entry quotas, isolated tenant eviction). |
| **WS-6** | `FIND-006` | Unverified database schema presence; risk of breaking authoritative database. | Authored additive DDL proposal `018_ai_guardian_security_foundation.sql` and rollback script. Implemented `server/services/aiGuardian/SchemaPresenceGuard.ts` for safe read-only schema inspection with graceful in-memory fallback. Executed 6-step rehearsal on disposable DB. |
| **WS-7** | `Activation Lock` | Engine capabilities active by default without customer dual-custody approval. | `server/services/aiGuardian/activationLock.ts` (`ActivationLockGuard` choke point, 7 governed capabilities defaulting to `LOCKED`, dual-custody segregation of duties, global emergency kill-switch). |

---

## 3. Detailed Component Architecture

### 3.1 Workstream 1: Synthetic Telemetry Containment
- **Component:** [`server/services/aiGuardian/telemetryContainment.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/telemetryContainment.ts)
- **Problem Statement (`FIND-001`):** In `server.ts` (lines 7394-7401), an unconstrained `setInterval` timer continuously synthesized mock AI telemetry events at boot time, contaminating monitoring databases regardless of deployment tier.
- **Remediation:**
  - Evaluated via `shouldStartSyntheticTelemetry(config)`.
  - Missing, empty, or ambiguous environments (`uat`, `stage`, `sandbox_cloud`) fail closed to `production`.
  - In `production` and `staging`, synthetic generators are unconditionally prohibited, even if explicit opt-in flags are provided.
  - Immutability: Ingested telemetry must carry a verified provenance tag (`PRODUCTION_TELEMETRY`, `DEV_FIXTURE`, `TEST_FIXTURE`, `DEMONSTRATION`, `UNKNOWN_LEGACY`). Once written, provenance cannot be altered (`assertProvenanceImmutable`).

### 3.2 Workstream 2: Tenant Identity & Isolation
- **Component:** [`server/lib/tenantScope.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/tenantScope.ts) & [`server/telemetryMonitoringRoutes.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/telemetryMonitoringRoutes.ts)
- **Problem Statement (`FIND-002`):** `server/telemetryMonitoringRoutes.ts` was mounted without authentication middleware, accepting `req.query.tenantId` directly and allowing cross-tenant telemetry harvesting.
- **Remediation:**
  - Enforced `authenticateTenant` across all telemetry routes.
  - Introduced branded type `TenantScope` constructible only via `createTenantScope(req)`.
  - Cross-channel spoofing detection: Compares verified JWT `tenantContext.tenantId` against `query.tenantId`, `body.tenantId`, and `x-tenant-id`. Any mismatch triggers immediate rejection (`403 Forbidden` with `TENANT_MISMATCH_BLOCKED`) and emits an enterprise security audit log without reflecting caller payloads.

### 3.3 Workstream 3: Cryptographic Key Architecture
- **Component:** [`server/services/aiGuardian/crypto/KeyProvider.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/crypto/KeyProvider.ts) & [`server/services/EnterpriseSecretsManager.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/EnterpriseSecretsManager.ts)
- **Problem Statement (`FIND-004`):** Hardcoded master KMS key literal in source and commit history (`4be8d308e`, `2de829533`, `eaa2b34`). Insecure symmetric DEK wrapping using CBC mode without authentication tags or context binding.
- **Remediation:**
  - Fully abstracted key provider interface `KeyProvider` supporting cloud HSMs (AWS KMS, Azure Key Vault).
  - `LocalDevelopmentKmsProvider` reads key from `process.env.SKANDA_DEV_MASTER_KEY` (or generates ephemeral in-memory 256-bit keys for automated testing). It strictly refuses execution in `production` environments (throws `SecurityConfigurationError`).
  - Authenticated Envelope Encryption (`AES-256-GCM`):
    - Plaintext encrypted using ephemeral 256-bit DEK with 96-bit CSPRNG IV and 128-bit authentication tag.
    - Cryptographic AAD Binding: `AAD = SKANDA_AAD|v:formatVersion|kv:keyVersion|tid:tenantId|pur:purpose`. Prevents cross-tenant ciphertext swapping, replay attacks, or purpose substitution.
  - Dual-Read Legacy Compatibility: Payloads created under legacy `v1-cmk-2026` require explicit `SKANDA_LEGACY_KMS_KEY` in environment; if unset, fails closed with `LEGACY_KEY_NOT_CONFIGURED`.
  - Static Elimination: The static literal was permanently removed from `EnterpriseSecretsManager.ts` source.

### 3.4 Workstream 4: Payload Privacy & Canary Protection
- **Component:** [`server/services/aiGuardian/payloadPrivacy.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/payloadPrivacy.ts) & [`server/services/liveMonitoring/LiveMonitoringPipeline.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/liveMonitoring/LiveMonitoringPipeline.ts)
- **Problem Statement (`FIND-005`):** Live monitoring pipeline preserved raw payloads (`rawPayloadPreserved: true`) and logged potential customer PII/canary prompts into SQLite databases.
- **Remediation:**
  - Line 349 of `LiveMonitoringPipeline.ts` hardcoded to `rawPayloadPreserved: false`.
  - Strict allowlist sanitizer strips prompt bodies, documents, and credentials, capturing only telemetry metadata (model name, latency, token count, cost, timestamp).
  - Error message sanitizer cleans error stacks and messages to prevent reflection of request payloads.
  - Database canary scan proof: Verified that synthetic canaries (plain, hex, base64, URL-encoded) appear in zero raw disk bytes of SQLite persistence files.

### 3.5 Workstream 5: Persistence & Cache Isolation
- **Component:** [`server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts) & [`server/lib/aiResponseCache.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/aiResponseCache.ts)
- **Problem Statement (`FIND-007`, `FIND-008`):** AI Guardian state was persisted in a monolithic JSON blob (`tenant_config.json`) vulnerable to cross-tenant overwrites. AI response cache keys used naive delimiter joins susceptible to collision attacks.
- **Remediation:**
  - Dedicated domain persistence service partitioned by `tenantId`, `namespace`, and `key`.
  - Requires branded `TenantScope`. Cross-tenant reads return `404 Not Found` with zero existence leakage.
  - Strict input validation: Regex `^[a-zA-Z0-9_\-\.]{1,64}$`, 64KB maximum payload bounds, optimistic concurrency control via `rowVersion`.
  - Canonical Cache Key Derivation: Length-prefixed encoding `${t.length}:${t}|${p.length}:${p}|${m.length}:${m}|${v.length}:${v}|${d.length}:${d}` hashed with SHA-256. Completely eliminates delimiter injection collisions.
  - Noisy-neighbor defense: Per-tenant cache quota limit (`MAX_ENTRIES_PER_TENANT = 50`) prevents one tenant from evicting another tenant's cached entries.

### 3.6 Workstream 6: Database Design Proposals & Rehearsal
- **Component:** [`server/services/aiGuardian/SchemaPresenceGuard.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/SchemaPresenceGuard.ts), [`docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql)
- **Problem Statement (`FIND-006`):** Lack of verified database tables for AI Guardian and risk of applying unprompted DDL against authoritative database `data/skanda.sqlite`.
- **Remediation:**
  - Additive-only DDL specifying `aig_activation_gates`, `aig_tenant_persistence`, and `aig_provenance_audit_ledger` with composite primary keys and tenant indices.
  - Full rollback script `018_ai_guardian_security_foundation_rollback.sql`.
  - `SchemaPresenceGuard`: Read-only metadata query against `sqlite_master`. If tables are missing, AI Guardian components degrade gracefully to in-memory mode without failing server startup.
  - 6-step rehearsal: Executed on isolated disposable database `tests/disposable_aig1_rehearsal.sqlite`, verifying idempotency, constraint enforcement, and clean rollback. Authoritative DB remained untouched.

### 3.7 Workstream 7: Activation Lock Guard Choke Point
- **Component:** [`server/services/aiGuardian/activationLock.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/activationLock.ts)
- **Problem Statement:** AI Guardian inspection and enforcement capabilities must not operate unless explicitly unlocked under strict dual-custody authorization.
- **Remediation:**
  - Central choke point `ActivationLockGuard` governing 7 capabilities:
    1. `AI_DLP_LIVE_INSPECTION`
    2. `SHADOW_AI_DISCOVERY`
    3. `EMPLOYEE_MONITORING_PIPELINE`
    4. `AI_ENFORCEMENT_ACTIONS`
    5. `EVIDENCE_VAULT_CAPTURE`
    6. `BROWSER_EXTENSION_TELEMETRY`
    7. `PROMPT_INSPECTION_LAYER`
  - Default State: Every tenant and capability initializes in `LOCKED` state.
  - Dual-Custody Approval with Segregation of Duties (SoD): Requester and Approver cannot be the same principal (`requesterEmail !== approverEmail`).
  - Audited State Transitions: All unlocks, locks, and evaluations are recorded in `EnterpriseAuditService`.
  - Global Emergency Kill-Switch: Immediate revocation of all active capabilities across all tenants in under 1 millisecond.

---

## 4. Verification & Defense-in-Depth Summary

15 comprehensive test suites (8 pre-existing regression suites and 7 new workstream test suites comprising 60 individual tests) were executed via the master test harness [`tests/ai-guardian/aig-dlp-1-regression-all.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/aig-dlp-1-regression-all.ts), achieving 100% pass rate. TypeScript type check verified 0 errors across all AI Guardian and modified modules. The authoritative database file `data/skanda.sqlite` maintained bit-for-bit SHA-256 identity (`995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`) and identical byte size throughout the entire execution.
