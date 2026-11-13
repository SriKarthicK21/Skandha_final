# SKANDA 2.0 – Multi-Tenant Security Architecture & Threat Model
**Document Reference:** `docs/skanda-2.0/12-security-impact.md`  
**Execution Gate:** Gate 2 – Deliverable 12  
**Timestamp:** 2026-11-13T10:52:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Provide an exhaustive, enterprise-grade security impact assessment addressing all critical and high-priority findings identified in Gate 1. Evaluate multi-tenant isolation architectures (transparent tenant repository proxy vs true database-native PostgreSQL Row-Level Security), background job scoping, search/file isolation, OAuth 2.0/OIDC federation, MFA, RBAC/ABAC, Segregation of Duties (SoD), WORM audit ledgers, secure file upload pipelines, API rate limiting, and an end-to-end STRIDE threat model.
- **Sources Inspected:**
  - `server/db/sqliteManager.ts:1-260` (Current database driver and SQLite connection pool)
  - `server/authRoutes.ts:1-140` (JWT token issuance and revocable session validation)
  - `server/scimRoutes.ts:1-240` (SCIM 2.0 provisioning authentication)
  - `server/services/EnterpriseAuditService.ts:1-240` (WORM audit ledger and trigger protection)
  - `docs/skanda-2.0/01-architecture-assessment.md` (Gate 1 Assessment) & `02-feature-inventory.md`
  - OWASP Top 10:2021, OWASP API Security Top 10:2023, ISO/IEC 27001:2022 Control A.8.12 (Data Leakage Prevention)
- **Key Findings:**
  1. The existing single-file SQLite database (`data/skanda.sqlite`) lacks database-engine-level Row-Level Security (RLS). All tenant filtering currently depends on application developers remembering to include `WHERE tenant_id = ?` in every SQL query.
  2. While Express routes were secured in commit `7823ea5` to reject client-supplied tenant query parameters, an accidental omission in a raw repository query remains a structural vulnerability.
  3. A dual-tier strategy is required: A **Tenant-Scoped Repository Proxy** for the current SQLite engine, accompanied by a documented, zero-downtime **PostgreSQL Native RLS Migration Blueprint** for production multi-tenant deployments.
- **Open Questions:**
  1. *Database Driver Strategy:* When should production transition from SQLite to PostgreSQL? (*Decision: SQLite is maintained for local development, staging, and single-tenant on-premise appliances; PostgreSQL 16+ with native RLS is specified as the production SaaS target*).

---

## 1. Multi-Tenant Isolation Architecture Assessment

### 1.1 Architectural Comparison: Repository Proxy vs Native PostgreSQL RLS

It is critical to distinguish between application-level isolation and true database-engine Row-Level Security:

```
+--------------------------------------------------------------------------------------------------------+
|                               MULTI-TENANT ISOLATION ARCHITECTURE COMPARISON                            |
+---------------------+-----------------------------------------+----------------------------------------+
| ATTRIBUTE           | TIER 1: TENANT REPOSITORY PROXY (SQLITE)| TIER 2: NATIVE ROW-LEVEL SECURITY (PG) |
+---------------------+-----------------------------------------+----------------------------------------+
| Enforcement Point   | TypeScript Application Data Access Layer| PostgreSQL Database Kernel Engine      |
| Mechanism           | Proxy wraps queries; auto-appends WHERE | \`SET LOCAL app.current_tenant_id\`;    |
|                     | clauses & asserts tenant ownership.     | Kernel evaluates RLS policy per row.   |
| Human Error Defense | High (Intercepts all repository queries)| Absolute (Raw queries fail if un-scoped)|
| Bypass Vulnerability| Vulnerable if developer runs raw SQL    | Zero bypass: DB kernel blocks leakage  |
|                     | bypassing the repository proxy.         | even if developer runs raw SQL.        |
| Target Environment  | Development, CI/CD, Single-Tenant App   | Production Multi-Tenant Cloud SaaS     |
| Current Readiness   | Ready to deploy in Gate 3 Phase 1       | Migration blueprint documented below   |
+---------------------+-----------------------------------------+----------------------------------------+
```

### 1.2 Tier 1: The Tenant-Scoped Repository Proxy (Immediate Remediation)
To eliminate developer error in the current SQLite environment, all data access will route through the `TenantRepositoryProxy`:

```typescript
export class TenantRepositoryProxy<T extends { tenant_id: string }> {
  constructor(
    private readonly baseRepo: IRepository<T>,
    private readonly tenantId: string
  ) {
    if (!tenantId || tenantId.trim() === '') {
      throw new SecurityException('CRITICAL_SECURITY_ERROR: Cannot initialize TenantRepositoryProxy without verified tenant context.');
    }
  }

  async findById(id: string): Promise<T | null> {
    const entity = await this.baseRepo.findById(id);
    if (!entity) return null;
    if (entity.tenant_id !== this.tenantId) {
      // Log security violation to WORM audit ledger immediately
      await auditSecurityViolation('CROSS_TENANT_ACCESS_ATTEMPT', { requestedId: id, currentTenant: this.tenantId, entityTenant: entity.tenant_id });
      throw new SecurityException('ACCESS_DENIED: Entity does not belong to authorized tenant.');
    }
    return entity;
  }

  async query(sql: string, params: any[]): Promise<T[]> {
    // Parser automatically validates that SQL contains tenant_id parameter
    assertSqlContainsTenantScoping(sql);
    return this.baseRepo.query(sql, [this.tenantId, ...params]);
  }
}
```

### 1.3 Tier 2: PostgreSQL Native Row-Level Security (RLS) SaaS Production Blueprint
For production cloud SaaS deployment, the database engine enforces tenant boundaries at the kernel level:

```sql
-- Enable RLS on all tenant-owned tables
ALTER TABLE tenant_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE enterprise_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_findings ENABLE ROW LEVEL SECURITY;

-- Force RLS even for table owners
ALTER TABLE tenant_controls FORCE ROW LEVEL SECURITY;
ALTER TABLE enterprise_risks FORCE ROW LEVEL SECURITY;
ALTER TABLE evidence_records FORCE ROW LEVEL SECURITY;
ALTER TABLE audit_findings FORCE ROW LEVEL SECURITY;

-- Canonical Tenant Isolation Policy
CREATE POLICY tenant_isolation_policy ON tenant_controls
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_policy ON enterprise_risks
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));

CREATE POLICY tenant_isolation_policy ON evidence_records
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id', true))
  WITH CHECK (tenant_id = current_setting('app.current_tenant_id', true));
```

When a connection is checked out of the connection pool for an Express request, the middleware immediately sets:
```sql
SET LOCAL app.current_tenant_id = 'org_skanda_global_01';
```
If a query attempts to read or write a row belonging to another tenant, PostgreSQL returns an empty set or rejects the write, regardless of the application query text.

---

## 2. Background Job, Search & File Storage Isolation

Multi-tenancy extends beyond database queries:

```mermaid
flowchart TD
    subgraph MultiTenantSurfaces [Isolated Multi-Tenant Operational Surfaces]
        DB[1. Database Layer: Kernel RLS / Scoped Repository Proxy]
        JOBS[2. Background Jobs: Outbox Queue Worker Scoping]
        SEARCH[3. Search & AI Embeddings: Tenant-Partitioned Namespaces]
        STORAGE[4. Evidence Files: Encrypted Storage Paths / S3 Buckets]
    end

    Context[Authenticated Tenant Context: req.user.tenantId] --> DB
    Context --> JOBS
    Context --> SEARCH
    Context --> STORAGE
```

1. **Background Job Scoping (Outbox / CCM Schedulers):**
   - Every background job record in `outbox_events` carries `tenant_id`.
   - When workers pick up jobs, they initialize an explicit `TenantExecutionContext(event.tenant_id)`.
   - Background workers never execute cross-tenant batch aggregates in a single database transaction.
2. **Search & AI Vector Embedding Isolation:**
   - Vector embeddings are indexed in Chroma / pgvector with an immutable metadata tag: `{ tenant_id: string }`.
   - All similarity searches execute with strict pre-filtering: `WHERE tenant_id = :current_tenant_id`.
3. **Evidence File Storage Isolation:**
   - Physical evidence files are stored in S3 / disk with partitioned folder keys: `vault/{tenant_id}/{year}/{hash_prefix}/{evidence_id}.bin`.
   - Pre-signed download URLs carry a 15-minute expiration and require the requesting session to hold `evidence:read` permission for that exact `tenant_id`.

---

## 3. Comprehensive Authentication, Authorization & Identity

### 3.1 OAuth 2.0 / OIDC & Enterprise SAML SSO
- **Supported IdPs:** Google Workspace, Microsoft Entra ID (Azure AD), Okta, Ping Identity, Cloudflare Access.
- **Protocol:** Standard Authorization Code Flow with PKCE (Proof Key for Code Exchange) using SHA-256.
- **SCIM 2.0 Provisioning:** Automates real-time user lifecycle management (`server/scimRoutes.ts`). Deprovisioning an employee in Okta revokes their SKANDA session across all active devices in < 5 seconds.

### 3.2 Granular RBAC, ABAC & Segregation of Duties (SoD)
SKANDA enforces an enterprise authorization matrix combining Role-Based Access Control with Attribute-Based constraints:

```
+--------------------------------------------------------------------------------------------------------+
|                                    SEGREGATION OF DUTIES (SoD) ENFORCEMENT                             |
+----+-----------------------------+---------------------------------------------------------------------+
| #  | RESTRICTED COMBINATION      | ENFORCEMENT & PREVENTED COMPLIANCE FAILURE                          |
+----+-----------------------------+---------------------------------------------------------------------+
| 1  | Policy Author != Approver   | The user who drafts a policy version cannot execute the final       |
|    |                             | publication approval (ISO 27001 Clause 5.3).                        |
| 2  | Risk Creator != Acceptor    | A team member who registers a high risk cannot formally accept it;  |
|    |                             | requires Executive Sponsor or CISO sign-off.                        |
| 3  | Control Tester != Implementer| An engineer who implemented a control cannot perform the internal   |
|    |                             | audit operating effectiveness test on that same control.            |
| 4  | CAPA Owner != Retest Closer | The owner assigned to fix an audit non-conformity cannot perform the|
|    |                             | independent closure re-test (ISO 19011 Clause 6.4).                 |
| 5  | JIT Applicant != Sponsor    | In ZTNA, a user requesting just-in-time privilege elevation cannot  |
|    |                             | approve their own request (`server/ztnaRoutes.ts:180`).             |
+----+-----------------------------+---------------------------------------------------------------------+
```

---

## 4. Cryptographic Integrity & Secure File Upload Pipeline

### 4.1 Tamper-Evident WORM Audit Ledger
The `audit_ledger` table enforces Write-Once-Read-Many (WORM) immutability:
- **SQLite Database Triggers:** Block any `UPDATE` or `DELETE` statement at the engine level (`BEFORE UPDATE ... RAISE(ABORT, 'WORM_LEDGER_IMMUTABLE')`).
- **Cryptographic Hash Chaining:** Every log entry calculates a SHA-256 HMAC:
  $$\text{BlockHash}_n = \text{HMAC-SHA256}(\text{BlockData}_n \,\|\, \text{BlockHash}_{n-1}, \text{SecretKey})$$
- Any tampering with historical audit records immediately breaks the mathematical chain and triggers an alert.

### 4.2 Secure Evidence File Upload Pipeline
File uploads are a primary vector for malware and Remote Code Execution (RCE). SKANDA enforces a 5-stage ingestion pipeline:

```mermaid
flowchart LR
    Upload[1. Client Upload] --> Hash[2. Client SHA-256 Pre-Hash]
    Hash --> Magic[3. Magic Bytes Inspection]
    Magic --> AV[4. ClamAV Malware Scan]
    AV --> Quarantine{Malware Detected?}
    Quarantine -- Yes --> Discard[5a. Discard & Log Security Incident]
    Quarantine -- No --> Seal[5b. Write to S3 & Seal in WORM Ledger]
```

1. **Client SHA-256 Pre-Hash:** Calculated in browser via Web Crypto API before network transfer.
2. **Magic Bytes Validation:** Server inspects the binary file signature (e.g. `%PDF-1.`, `\x89PNG\r\n\x1a\n`) to reject spoofed extensions (e.g. `.exe` disguised as `.pdf`).
3. **Antivirus & Malware Scanning:** Ingested streams pass through asynchronous ClamAV daemon before being committed to persistent storage.
4. **Isolated Storage:** Files are stored with randomized UUID filenames; executable bits are stripped (`chmod 0600`); direct execution is disabled in the storage bucket.

---

## 5. End-to-End STRIDE Threat Model

```
+--------------------------------------------------------------------------------------------------------+
|                                      STRIDE THREAT MODEL & MITIGATIONS                                 |
+--------------------+---------------------------------------+-------------------------------------------+
| THREAT CATEGORY    | POTENTIAL VULNERABILITY               | SKANDA 2.0 ARCHITECTURAL COUNTERMEASURE   |
+--------------------+---------------------------------------+-------------------------------------------+
| **Spoofing**       | Forged JWT bearer token or hijacked   | HS256/RS256 JWT validation; revocable     |
|                    | session ID.                           | session ID checked against DB on every API|
|                    |                                       | request; timing-safe secret comparisons.  |
| **Tampering**      | Malicious modification of evidence or | Append-only WORM audit ledger; SHA-256    |
|                    | historical audit findings.            | cryptographic hash chains; SQLite triggers|
| **Repudiation**    | Executive claims they never approved  | Cryptographic electronic signatures logged|
|                    | a scope statement or policy version.  | with IP address, timestamp, and user ID.  |
| **Information**    | Cross-tenant data leakage via missing | TenantRepositoryProxy (SQLite) + Native   |
| **Disclosure**     | WHERE tenant_id filter; prompt leak.  | PostgreSQL RLS; tenant-partitioned vector |
|                    |                                       | store; prompt canary tokens & sanitization|
| **Denial of**      | Resource exhaustion via CCM polling or| Tiered sliding-window rate limiting;      |
| **Service (DoS)**  | massive Monte Carlo simulations.      | worker queues with DLQ backoff; 50MB file |
|                    |                                       | upload ceiling; pagination limits.        |
| **Elevation of**   | User manipulates role parameter in    | Role and permission checks enforced server|
| **Privilege**      | request body to grant admin rights.   | side only; client role body parameters    |
|                    |                                       | ignored; self-promotion strictly blocked. |
+--------------------+---------------------------------------+-------------------------------------------+
```
