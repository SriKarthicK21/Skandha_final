# Skanda Enterprise AI Guardian — Persistence & Cache Isolation Report
**Document ID:** `AIG-DLP-1-PERSIST-CACHE-001`  
**Phase:** `AIG-DLP-1` (Security Foundation and Activation Lock)  
**Parent Directive:** `SKANDA-AIG-DLP-1-EXEC-001`  
**Target Workstream:** `WS-5` (Remediation of `FIND-007` & `FIND-008`)  
**Status:** COMPLETE & VERIFIED  
**Date:** 2026-11-19  

---

## 1. Scope & Objective

The objective of Workstream 5 was the complete remediation of storage-level cross-tenant exposure vulnerabilities:
1. **`FIND-007`:** Elimination of monolithic shared state blobs for AI Guardian configuration and policy storage.
2. **`FIND-008`:** Hardening of AI response cache against delimiter collision attacks and noisy-neighbor quota exhaustion.

---

## 2. Domain Persistence Architecture (FIND-007)

Implemented in [`server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/aiGuardian/persistence/AiGuardianPersistenceService.ts):

```mermaid
graph TD
    A["Caller (with TenantScope)"] --> B{"Validate TenantScope & Input"}
    B -- "Invalid Key / Payload > 64KB" --> C["PersistenceValidationError (400)"]
    B -- "Valid" --> D{"Inspect Row Version"}
    D -- "Version Mismatch" --> E["Version Conflict (400)"]
    D -- "Version Matches" --> F["Store Record: tenantId::namespace::key"]
    F --> G["Audit Event: AIG_PERSISTENCE_SAVED"]
    F --> H["Return PersistenceEntry with rowVersion + 1"]
```

### 2.1 Object-Level Multi-Tenancy
- Records are partitioned by `tenantId`, `namespace`, and `key`.
- Key structure: `${tenantId}::${namespace}::${key}`.
- Every API call must supply a cryptographically verified `TenantScope`. Raw strings are rejected by the TypeScript compiler and runtime guards.
- Cross-tenant queries return `PersistenceNotFoundError (404)` with zero leakage of whether the key exists for another tenant.

### 2.2 Input Boundaries & Concurrency Guarantees
- **Namespace & Key Format:** Enforced by regex `^[a-zA-Z0-9_\-\.]{1,64}$`. Disallows whitespace, slashes, null bytes, and traversal characters.
- **Payload Boundary:** Maximum 64 KB (65,536 bytes) per record. Payloads exceeding this limit throw `PersistenceValidationError`.
- **Optimistic Concurrency Control:** `save()` accepts an optional `expectedRowVersion`. If the record's current version does not match, a version conflict error is raised, preventing lost updates in concurrent environments.
- **Audit Ledger:** Every creation, update, and deletion is dispatched to `EnterpriseAuditService`.

---

## 3. Canonical AI Cache Architecture (FIND-008)

Implemented in [`server/lib/aiResponseCache.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/lib/aiResponseCache.ts):

### 3.1 Delimiter Collision Vulnerability Analysis
In legacy systems, cache keys are frequently constructed using naive string concatenation:
$$\text{Key} = \text{tenant} + \text{":"} + \text{purpose} + \text{":"} + \text{prompt}$$
Under this naive scheme:
- Scenario A: Tenant `alpha:beta` with purpose `gamma` produces `alpha:beta:gamma`.
- Scenario B: Tenant `alpha` with purpose `beta:gamma` produces `alpha:beta:gamma`.

These two distinct tenants collide on the identical cache key, allowing Tenant B to read or poison Tenant A's cached AI responses.

### 3.2 Canonical Length-Prefixed Derivation
The remediated `buildCanonicalAiCacheKey` function applies length-prefixing to every component before hashing:
$$\text{String} = L(t):t \parallel \mid \parallel L(p):p \parallel \mid \parallel L(m):m \parallel \mid \parallel L(v):v \parallel \mid \parallel L(d):d$$
$$\text{Key} = \text{SHA256}(\text{String})$$

Where:
- $L(x)$ is the string length of component $x$.
- $t$: `tenantId`
- $p$: `purpose`
- $m$: `model`
- $v$: `version`
- $d$: `inputDigest`

**Mathematical Immunity:** Because length precedes each value, the boundary of each field is unambiguous, rendering delimiter injection attacks impossible.

### 3.3 Noisy-Neighbor Defense & Quotas
- Cache storage is bounded: `MAX_ENTRIES_PER_TENANT = 50`.
- Per-tenant tracking: A secondary map `TENANT_CACHE_KEYS` tracks active keys per tenant.
- Isolated Eviction: When Tenant A exceeds 50 entries, only Tenant A's oldest entry is evicted. Tenant B's cache entries are never touched.
- Targeted Invalidation: `invalidateTenantAiCache(tenantId)` purges strictly the target tenant's entries.

---

## 4. Test Evidence Summary

Verified via [`tests/ai-guardian/ws5-persistence-cache.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/ws5-persistence-cache.test.ts) (11/11 tests passed):
- SHA-256 key generation verified.
- Missing/invalid tenantId rejection verified.
- Delimiter collision immunity proven with conflicting test inputs.
- Per-tenant quota enforcement and noisy-neighbor defense verified.
- Per-tenant cache invalidation verified.
- Cross-tenant read and mutation isolation verified.
- Key and namespace pattern enforcement verified.
- 64KB payload bounds enforcement verified.
- Optimistic concurrency control (`rowVersion`) verified.
