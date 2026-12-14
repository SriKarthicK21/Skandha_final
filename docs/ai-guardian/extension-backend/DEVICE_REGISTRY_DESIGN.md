# SKANDA AI GUARDIAN – BROWSER EXTENSION INCREMENT 2
# DEVICE REGISTRY, ENTITY REUSE & PERSISTENCE ARCHITECTURE

**Document ID:** `SKANDA-AIG-EXT-REGISTRY-DESIGN-001`  
**Parent Programme:** `SKANDA-AIG-FINAL-001`  
**Directive ID:** `SKANDA-AIG-EXT-INC2-001`  
**Target Migration ID:** `020_ai_guardian_device_enrollment_registry.sql` (Proposed)  
**Status:** `ACTIVE DESIGN SPECIFICATION`  
**Author:** AI Guardian Database & Enterprise Architecture Team  
**Date:** 2026-11-20  

---

## 1. ENTITY REUSE MATRIX & SCHEMA FIT ASSESSMENT

In strict compliance with Directive WS-1.1, existing platform schemas and migrations were analyzed to evaluate whether any existing device, asset, or identity entity could host the browser extension registry in whole or by reference.

### 1.1 Reuse Matrix Analysis

| Existing Platform Entity | Source Location | Primary Domain / Responsibility | Schema Fit Assessment | Architectural Recommendation & Justification |
| :--- | :--- | :--- | :--- | :--- |
| **`assets`** | `server/db/sqliteManager.ts`<br/>(Lines 140–180) | General enterprise IT asset inventory (laptops, physical servers, databases, cloud SaaS subscriptions). | **POOR FIT (REUSE BY REFERENCE)** | `assets` lacks cryptographic identity fields (public key SPKI, thumbprints, challenge nonces, extension versions). Forcing browser extensions into `assets` would require dozens of nullable columns or unindexed JSON blobs. **Recommendation:** Add optional foreign key `asset_id` linking extension to corporate laptop asset where known. |
| **`ztna_device_postures`** | `server/db/migrations/012_ztna_foundation.sql` | Managed physical workstation security posture (EDR health, OS disk encryption, secure boot, MDM Intune/Jamf agent status). | **MISMATCH (REUSE BY REFERENCE)** | A browser extension instance represents a software installation within a single browser profile, not a physical machine. Multiple extension profiles can execute on one workstation. ZTNA fields (`serial_number`, `edr_agent`, `firewall_enabled`) do not apply to WebExtensions. **Recommendation:** Add optional foreign key `ztna_device_id` linking extension to host machine posture. |
| **`users` / `tenant_users`** | `server/db/sqliteManager.ts` | Human employee identity and RBAC role assignments. | **INCOMPATIBLE** | A browser extension is a **device principal**, not a human user. While an extension may be associated with an employee (`user_id`), it operates with separate cryptographic credentials and independent lifecycles. |
| **`aig_device_registry`** | `NEW PROPOSAL` | Dedicated AI Guardian browser extension instance registry. | **PERFECT FIT (DEDICATED ENTITY)** | Designed specifically for WebCrypto ECDSA P-256 SPKI public keys, key fingerprints, extension version tracking, browser family labels, policy synchronization versions, and heartbeat telemetry. |

---

## 2. PROPOSED PERSISTENCE SCHEMA SPECIFICATION

The persistence architecture consists of five normalized tables designed with strict foreign key constraints, tenant isolation predicates, check constraints, and optimistic concurrency controls.

```mermaid
erDiagram
    TENANTS ||--o{ AIG_ENROLLMENT_REQUESTS : "owns"
    TENANTS ||--o{ AIG_DEVICE_REGISTRY : "isolates"
    USERS ||--o{ AIG_DEVICE_REGISTRY : "associates"
    AIG_ENROLLMENT_REQUESTS ||--o{ AIG_ENROLLMENT_CHALLENGES : "issues"
    AIG_DEVICE_REGISTRY ||--o{ AIG_DEVICE_DPOP_REPLAYS : "tracks"
    AIG_DEVICE_REGISTRY ||--o| AIG_DEVICE_REGISTRY : "supersedes"

    AIG_DEVICE_REGISTRY {
        uuid id PK
        varchar tenant_id FK
        varchar user_id FK
        varchar status
        text public_key_spki
        varchar key_fingerprint
        varchar attestation_level
        varchar browser_family
        varchar extension_version
        int revision
        datetime last_heartbeat
    }

    AIG_ENROLLMENT_REQUESTS {
        uuid id PK
        varchar tenant_id FK
        varchar secret_hash
        varchar status
        varchar association_mode
        datetime expires_at
        int attempt_count
    }

    AIG_ENROLLMENT_CHALLENGES {
        uuid id PK
        uuid enrollment_id FK
        varchar challenge_nonce
        int consumed
        datetime expires_at
    }

    AIG_DEVICE_DPOP_REPLAYS {
        varchar jti PK
        uuid device_id FK
        datetime expires_at
    }

    AIG_DEVICE_SIGNING_KEYS {
        varchar kid PK
        varchar algorithm
        text public_key_pem
        varchar status
        datetime created_at
    }
```

### 2.1 Table: `aig_device_registry`
Stores active, suspended, and revoked browser extension instances.
```sql
CREATE TABLE IF NOT EXISTS aig_device_registry (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  user_id VARCHAR(96),
  asset_id VARCHAR(96),
  ztna_device_id VARCHAR(96),
  status VARCHAR(32) NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'REVOKED', 'SUPERSEDED', 'EXPIRED_PENDING')),
  public_key_spki TEXT NOT NULL,
  key_fingerprint VARCHAR(64) NOT NULL,
  attestation_level VARCHAR(32) NOT NULL DEFAULT 'SOFTWARE_KEY'
    CHECK (attestation_level IN ('NONE', 'SOFTWARE_KEY', 'HARDWARE_TPM')),
  extension_install_id VARCHAR(128),
  browser_family VARCHAR(64) NOT NULL DEFAULT 'CHROMIUM',
  extension_version VARCHAR(32) NOT NULL,
  policy_sync_status VARCHAR(32) NOT NULL DEFAULT 'SYNCED',
  acknowledged_policy_version VARCHAR(32),
  last_heartbeat TEXT,
  enrolled_at TEXT,
  revoked_at TEXT,
  revoked_by VARCHAR(96),
  revocation_reason VARCHAR(255),
  risk_status VARCHAR(32) NOT NULL DEFAULT 'NOT_ASSESSED'
    CHECK (risk_status IN ('NOT_ASSESSED', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
  predecessor_device_id VARCHAR(64),
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (tenant_id, key_fingerprint)
);

CREATE INDEX IF NOT EXISTS idx_aig_device_tenant_status ON aig_device_registry (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aig_device_user ON aig_device_registry (tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_aig_device_fingerprint ON aig_device_registry (key_fingerprint);
```

### 2.2 Table: `aig_enrollment_requests`
Tracks administrative invitations and enrollment secret states.
```sql
CREATE TABLE IF NOT EXISTS aig_enrollment_requests (
  id VARCHAR(64) PRIMARY KEY,
  tenant_id VARCHAR(96) NOT NULL,
  secret_hash VARCHAR(64) NOT NULL UNIQUE,
  status VARCHAR(32) NOT NULL DEFAULT 'ISSUED'
    CHECK (status IN ('ISSUED', 'CLAIMED', 'BEGUN', 'COMPLETED', 'EXPIRED', 'CANCELLED', 'LOCKED')),
  association_mode VARCHAR(32) NOT NULL DEFAULT 'ADMIN_BOUND'
    CHECK (association_mode IN ('ADMIN_BOUND', 'USER_CLAIMED')),
  pre_bound_user_id VARCHAR(96),
  claimed_user_id VARCHAR(96),
  created_by VARCHAR(96) NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aig_enroll_tenant_status ON aig_enrollment_requests (tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_aig_enroll_secret_hash ON aig_enrollment_requests (secret_hash);
```

### 2.3 Table: `aig_enrollment_challenges`
Tracks single-use cryptographic challenge nonces during enrollment.
```sql
CREATE TABLE IF NOT EXISTS aig_enrollment_challenges (
  id VARCHAR(64) PRIMARY KEY,
  enrollment_id VARCHAR(64) NOT NULL,
  device_id VARCHAR(64) NOT NULL,
  challenge_nonce VARCHAR(64) NOT NULL UNIQUE,
  consumed INTEGER NOT NULL DEFAULT 0 CHECK (consumed IN (0, 1)),
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (enrollment_id) REFERENCES aig_enrollment_requests (id)
);

CREATE INDEX IF NOT EXISTS idx_aig_challenge_lookup ON aig_enrollment_challenges (challenge_nonce, consumed);
```

### 2.4 Table: `aig_device_dpop_replays`
Stores consumed DPoP `jti` nonces to guarantee anti-replay protection.
```sql
CREATE TABLE IF NOT EXISTS aig_device_dpop_replays (
  jti VARCHAR(128) PRIMARY KEY,
  device_id VARCHAR(64) NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_aig_dpop_expiry ON aig_device_dpop_replays (expires_at);
```

### 2.5 Table: `aig_device_signing_keys`
Stores metadata and public keys for token signing verification (no private key material).
```sql
CREATE TABLE IF NOT EXISTS aig_device_signing_keys (
  kid VARCHAR(128) PRIMARY KEY,
  algorithm VARCHAR(32) NOT NULL DEFAULT 'ES256',
  public_key_pem TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RETIRED', 'REVOKED')),
  expires_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

---

## 3. MIGRATION PROPOSAL & DISCOVERY PROTECTION

In compliance with Directive WS-5.3:
- **Proposal Path:** `docs/ai-guardian/proposed-migrations/020_ai_guardian_device_enrollment_registry.sql`
- **Rollback Path:** `docs/ai-guardian/proposed-migrations/rollback/020_ai_guardian_device_enrollment_registry_rollback.sql`
- **Discovery Protection Proof:** The active runner in `server/db/sqliteManager.ts` inspects only hardcoded tables or the `server/db/migrations/` path. Files placed in `docs/ai-guardian/proposed-migrations/` are completely invisible to the startup migration runner and cannot be applied to `data/skanda.sqlite`.
- **Migration Number & Collision Analysis:**
  - `server/db/migrations/`: Applied through `016`.
  - `docs/skanda-onboarding/proposed-migrations/`: Proposes `017` and `018`.
  - `docs/ai-guardian/proposed-migrations/`: Earlier phases proposed `018` and `019`.
  - **Collision Resolution:** Increment 2 adopts placeholder index **`020`** to guarantee total independence from onboarding and earlier foundation proposals.

---

## 4. SCHEMA-PRESENCE GUARD & FAIL-CLOSED ARCHITECTURE

Because the authoritative database `data/skanda.sqlite` must never be migrated during Increment 2, the backend services enforce a strict **Schema-Presence Guard**:

```typescript
export class SchemaPresenceGuard {
  public static isSchemaPresent(db: any): boolean {
    if (!db) return false;
    try {
      const row = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='aig_device_registry'"
      ).get();
      return !!row;
    } catch {
      return false;
    }
  }

  public static assertSchemaPresent(db: any): void {
    if (!this.isSchemaPresent(db)) {
      throw new DatabaseSchemaUnavailableError(
        'Database table aig_device_registry is absent. Service fails closed.'
      );
    }
  }
}
```
* **Authoritative Production Behavior:** When invoked against the authoritative database where tables are absent, every device endpoint intercepts the missing schema and immediately responds with **HTTP 503 Service Unavailable** and audits an `AIG_DEVICE_FEATURE_UNAVAILABLE` event.
* **Disposable Verification Behavior:** In integration tests, a temporary migrated database (`scratch/disposable_inc2.sqlite`) is injected, enabling full verification without touching the authoritative database.

---

## 5. POSTGRESQL RLS PROPOSALS (STATUS: NOT_VERIFIED)

In accordance with Directive Section WS-5.3, PostgreSQL Row-Level Security (RLS) policies are documented as proposals for future enterprise multi-tenant PostgreSQL deployments. **These policies are formally designated as `NOT_VERIFIED` in this session, as SQLite does not provide native RLS.**

### 5.1 Proposed PostgreSQL RLS DDL
```sql
ALTER TABLE aig_device_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE aig_enrollment_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE aig_enrollment_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY aig_device_registry_tenant_isolation ON aig_device_registry
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true));

CREATE POLICY aig_enrollment_requests_tenant_isolation ON aig_enrollment_requests
  FOR ALL
  USING (tenant_id = current_setting('app.tenant_id', true));
```
