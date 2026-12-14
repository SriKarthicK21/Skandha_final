# SKANDA AI GUARDIAN — BROWSER EXTENSION INTEGRATION
## DATABASE DESIGN & ENTITY REUSE SPECIFICATION (PROPOSED)

**Directive ID:** `SKANDA-AIG-EXT-DISCOVERY-001`  
**Document ID:** `AIG-EXT-DB-DESIGN-001`  
**Phase:** `Architecture Discovery & Technical Assessment (Read-Only)`  
**Scope:** `Entity Reuse Matrix, Relational Schema Proposals & Engine Independence`  
**Status:** `DESIGN PROPOSAL ONLY (PROPOSED — ZERO DDL APPLIED)`  
**Execution Date:** 2026-11-19  

---

### 1. Executive Summary & Database Protection Standing Rules

In strict compliance with Directive `SKANDA-AIG-EXT-DISCOVERY-001`, **no database migrations are written to the repository migration directory, and no DDL statements are executed against the authoritative database (`data/skanda.sqlite`)**.

This document defines the proposed entity model, schema fit assessment, and relational table specifications for supporting the AI Guardian Browser Extension. The design adheres to Skanda's **Entity Reuse First** mandate: existing platform tables, audit ledgers, and control structures are reused or extended wherever possible. Proposed new entities are introduced only where no existing entity can fulfill the capability.

---

### 2. Entity Reuse Matrix

Every concept required for the browser extension lifecycle is classified below under **REUSE**, **EXTEND**, **DERIVE**, or **NEW**:

| Domain Concept | Classification | Mapped Entity / Table Reference | Source File / Migration Path | Architectural Justification |
|:---|:---:|:---|:---|:---|
| **Tenant / Organization** | **REUSE** | `organizations` table | `server/db/migrations/001_canonical_schema.sql` | Reuses existing platform multi-tenant root entity; zero duplicate tenant tables. |
| **Enterprise User** | **REUSE** | `users` table | `server/db/migrations/001_canonical_schema.sql` | Reuses existing user accounts, directory associations, and SCIM identities. |
| **Audit Ledger Record** | **REUSE** | `enterprise_audit_log` | `server/services/EnterpriseAuditService.ts` | All security events, enrollments, and lock state transitions write to the existing chained ledger. |
| **Activation Lock State**| **REUSE** | `aig_activation_gates` | `docs/ai-guardian/proposed-migrations/018_*.sql` | Extension capabilities (`BROWSER_EXTENSION_INGESTION`, `EMPLOYEE_MONITORING`) register directly with existing lock gates. |
| **Replay Prevention** | **EXTEND** | `ztna_webhook_replays` | `docs/ai-guardian/proposed-migrations/019_*.sql` | Atomic composite replay cache pattern (`tenant_id + nonce`) extended to cover extension telemetry nonces. |
| **Security Incident** | **REUSE** | `incidents` table | `server/apiV1Routes.ts` (`IncidentResponseService`) | High-severity extension blocks promote into standard enterprise incident tickets. |
| **Control Evidence Item**| **REUSE** | `ucme_evidence_records` | `server/db/migrations/015_*.sql` (UCME) | Browser DLP enforcement statistics link directly into UCME control attestations. |
| **Risk Register Entry** | **REUSE** | `risk_scenarios` | `server/db/migrations/003_enterprise_risk_os.sql` | Discovered shadow AI platforms update existing LIRA risk scenario exposure ratings. |
| **AI System Catalog** | **EXTEND** | `aig_ai_applications` | `server/iso42001Routes.ts` | Browser-discovered AI destinations populate the existing ISO 42001 AI system inventory. |
| **Endpoint Device** | **NEW** | `aig_endpoint_devices` | Proposed Migration `[PROPOSED_020]` | Skanda currently lacks an authenticated physical/browser device registry. |
| **Enrollment Token** | **NEW** | `aig_extension_enrollments` | Proposed Migration `[PROPOSED_020]` | Required to manage short-lived, tenant-bound MDM/GPO enrollment credentials. |
| **Detector Package** | **NEW** | `aig_detector_packages` | Proposed Migration `[PROPOSED_021]` | Required to store immutable, versioned, ECDSA-signed detection rule bundles. |
| **Telemetry Event Sink**| **NEW** | `aig_extension_events` | Proposed Migration `[PROPOSED_021]` | High-throughput, tenant-partitioned metadata sink for browser DLP events. |
| **Exception Approval** | **DERIVE** | `aig_extension_overrides` | Proposed Migration `[PROPOSED_022]` | Derives from standard GRC approval pattern to track employee justification and reviewer sign-offs. |

---

### 3. Proposed Schema Specifications (Placeholders Only)

#### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ AIG_ENDPOINT_DEVICES : owns
    ORGANIZATIONS ||--o{ AIG_EXTENSION_ENROLLMENTS : provisions
    ORGANIZATIONS ||--o{ AIG_DETECTOR_PACKAGES : customizes
    ORGANIZATIONS ||--o{ AIG_EXTENSION_EVENTS : aggregates
    ORGANIZATIONS ||--o{ AIG_EXTENSION_OVERRIDES : approves

    AIG_ENDPOINT_DEVICES ||--o{ AIG_EXTENSION_EVENTS : generates
    AIG_ENDPOINT_DEVICES ||--o{ AIG_EXTENSION_OVERRIDES : requests
    AIG_DETECTOR_PACKAGES ||--o{ AIG_EXTENSION_EVENTS : evaluated_by

    AIG_ENDPOINT_DEVICES {
        string id PK
        string tenant_id FK
        string public_key
        string os_family
        string browser_family
        string agent_version
        string enrollment_id FK
        string status
        timestamp last_seen_at
        int row_version
    }

    AIG_EXTENSION_ENROLLMENTS {
        string id PK
        string tenant_id FK
        string token_hash
        int max_devices
        int enrolled_devices
        timestamp expires_at
        string status
        timestamp created_at
    }

    AIG_DETECTOR_PACKAGES {
        string id PK
        string tenant_id FK
        int version
        string signature_alg
        string signature_bytes
        string package_checksum
        string manifest_json
        string status
        timestamp published_at
    }

    AIG_EXTENSION_EVENTS {
        string id PK
        string tenant_id FK
        string device_id FK
        string destination_domain
        string action_taken
        int risk_score
        string categories_json
        int finding_count
        int policy_version
        string idempotency_key UK
        timestamp event_timestamp
        timestamp ingested_at
    }

    AIG_EXTENSION_OVERRIDES {
        string id PK
        string tenant_id FK
        string device_id FK
        string destination_domain
        string justification_text
        string status
        string reviewed_by
        timestamp requested_at
        timestamp reviewed_at
    }
```

---

#### 3.2 Table Specification: `aig_endpoint_devices`
* **Purpose:** Authoritative registry of browser extension instances installed on employee endpoints.
* **Schema Definition (Proposed):**
  ```sql
  CREATE TABLE aig_endpoint_devices (
      id VARCHAR(36) NOT NULL,
      tenant_id VARCHAR(36) NOT NULL,
      device_name VARCHAR(120),
      public_key_pem TEXT NOT NULL,
      os_family VARCHAR(30) NOT NULL,
      browser_family VARCHAR(30) NOT NULL,
      agent_version VARCHAR(40) NOT NULL,
      enrollment_id VARCHAR(36),
      status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, REVOKED
      last_seen_at TIMESTAMP WITH TIME ZONE NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL,
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
      row_version INTEGER NOT NULL DEFAULT 1,
      CONSTRAINT pk_aig_endpoint_devices PRIMARY KEY (tenant_id, id),
      CONSTRAINT fk_aig_endpoint_devices_org FOREIGN KEY (tenant_id) REFERENCES organizations(id) ON DELETE RESTRICT
  );
  CREATE INDEX idx_aig_devices_tenant_status ON aig_endpoint_devices (tenant_id, status);
  CREATE INDEX idx_aig_devices_last_seen ON aig_endpoint_devices (tenant_id, last_seen_at);
  ```
* **Tenant Isolation:** Enforced via composite primary key `(tenant_id, id)` and tenant-prefixed indexes.

---

#### 3.3 Table Specification: `aig_detector_packages`
* **Purpose:** Stores immutable, versioned, cryptographically signed detection rule and policy packages.
* **Immutability Invariant:** Once published, a package record cannot be modified (`updated_at` omitted; status transitions to `DEPRECATED` only).
* **Schema Definition (Proposed):**
  ```sql
  CREATE TABLE aig_detector_packages (
      id VARCHAR(36) NOT NULL,
      tenant_id VARCHAR(36) NOT NULL, -- Global baseline packages use '00000000-0000-0000-0000-000000000000'
      version INTEGER NOT NULL,
      signature_algorithm VARCHAR(30) NOT NULL DEFAULT 'ECDSA_SHA256',
      signature_hex TEXT NOT NULL,
      package_sha256 VARCHAR(64) NOT NULL,
      package_payload_json TEXT NOT NULL, -- Encrypted via KeyProvider in production
      status VARCHAR(20) NOT NULL DEFAULT 'PUBLISHED', -- DRAFT, PUBLISHED, DEPRECATED
      published_by VARCHAR(120) NOT NULL,
      published_at TIMESTAMP WITH TIME ZONE NOT NULL,
      CONSTRAINT pk_aig_detector_packages PRIMARY KEY (tenant_id, version),
      CONSTRAINT uq_aig_package_id UNIQUE (id)
  );
  CREATE INDEX idx_aig_packages_tenant_status ON aig_detector_packages (tenant_id, status);
  ```

---

#### 3.4 Table Specification: `aig_extension_events`
* **Purpose:** Append-only high-throughput metadata sink for browser DLP security signals.
* **Data Minimization Guarantee:** Contains finding categories, counts, and action taken only. Zero prompt text, clipboard bodies, or raw document bytes.
* **Schema Definition (Proposed):**
  ```sql
  CREATE TABLE aig_extension_events (
      id VARCHAR(36) NOT NULL,
      tenant_id VARCHAR(36) NOT NULL,
      device_id VARCHAR(36) NOT NULL,
      destination_domain VARCHAR(255) NOT NULL,
      action_taken VARCHAR(30) NOT NULL, -- allow, warn, redact, approval, block
      risk_score INTEGER NOT NULL DEFAULT 0,
      categories_json TEXT NOT NULL, -- JSON array of detected categories (e.g. ["api_key"])
      finding_count INTEGER NOT NULL DEFAULT 0,
      policy_version INTEGER NOT NULL DEFAULT 1,
      idempotency_key VARCHAR(128) NOT NULL,
      event_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
      ingested_at TIMESTAMP WITH TIME ZONE NOT NULL,
      CONSTRAINT pk_aig_extension_events PRIMARY KEY (tenant_id, id),
      CONSTRAINT uq_aig_event_idempotency UNIQUE (tenant_id, idempotency_key)
  );
  CREATE INDEX idx_aig_events_tenant_dest ON aig_extension_events (tenant_id, destination_domain);
  CREATE INDEX idx_aig_events_tenant_time ON aig_extension_events (tenant_id, event_timestamp DESC);
  CREATE INDEX idx_aig_events_tenant_action ON aig_extension_events (tenant_id, action_taken);
  ```

---

### 4. Engine Independence: SQLite vs. PostgreSQL RLS Requirements

| Architectural Layer | Local SQLite Implementation (Dev/Desktop) | Enterprise PostgreSQL Implementation (Prod Target) |
|:---|:---|:---|
| **Driver / Relational Engine** | Node.js native `node:sqlite` (`DatabaseSync` in WAL mode). | Native `pg` pool connecting to PostgreSQL 15+. |
| **Multi-Tenant Isolation** | Software-enforced via `TenantDbGuard` and parameterized `WHERE tenant_id = ?` queries. | Database-enforced via PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) with `app.current_tenant` session variable. |
| **RLS Policy Specification** | N/A (SQLite lacks native RLS engine). | `CREATE POLICY aig_device_tenant_isolation ON aig_endpoint_devices USING (tenant_id = current_setting('app.current_tenant', true)::uuid);` |
| **Verification Status** | **VERIFIED** in local test harnesses. | **NOT_VERIFIED** (Requires live containerized PostgreSQL instance). |

---

### 5. Migration Chain Ordering & Collision Safety

* **Existing Applied Chain in Code:** `001_canonical_schema.sql` through `016_ucme_library_and_import_governance.sql`.
* **Existing Proposed Chain:**
  - `018_ai_guardian_security_foundation.sql` (Authored in AIG-DLP-1)
  - `019_ztna_webhook_credentials.sql` (Authored in AIG-DLP-1.1)
* **Proposed Extension Migration Slots:**
  - Placeholder `020_browser_extension_devices.sql` (Tables `aig_endpoint_devices`, `aig_extension_enrollments`)
  - Placeholder `021_browser_extension_telemetry.sql` (Tables `aig_detector_packages`, `aig_extension_events`)
  - Placeholder `022_browser_extension_overrides.sql` (Table `aig_extension_overrides`)
* **Collision Check:** Migration slot 017 remains reserved for AI System catalog durability (`FIND-012`). Zero numbering or entity name collisions exist with existing schemas.
