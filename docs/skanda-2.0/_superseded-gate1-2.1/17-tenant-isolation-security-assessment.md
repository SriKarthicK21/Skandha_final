# SKANDA 2.0 – Multi-Tenant Security & Isolation Architecture Assessment
**Document Reference:** `docs/skanda-2.0/17-tenant-isolation-security-assessment.md`  
**Execution Gate:** Gate 2.1 – Workstream 2 Deliverable  
**Timestamp:** 2026-11-13T11:00:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform an exhaustive multi-tenant security assessment of SKANDA 2.0 across all 16 tenant-sensitive operational surfaces. Evaluate the limitations of application-level tenant filtering in SQLite, eliminate hazardous static contexts in the repository factory, define a fail-closed repository pattern that makes tenant context mandatory, and specify the production-grade PostgreSQL Native Row-Level Security (RLS) architecture, including connection pooling, `SET LOCAL` transaction boundaries, background worker isolation, and a comprehensive cross-tenant security test matrix.
- **Sources Inspected:**
  - `server/db/sqliteManager.ts:1-760` (SQLite connection, PRAGMA statements, and inline schema)
  - `server/db/migrations/002_rls_policies.sql:1-180` (Existing PostgreSQL RLS migration)
  - `server/repositories/GrcRepositoryFactory.ts:1-60` (Static `tenantContext` risk)
  - `server/repositories/SqliteGrcRepository.ts:150-200` (IDOR queries in `organizations.getOrganization`)
  - `server/services/PostgresConnectionManager.ts:1-260` (Connection pool checkout lifecycle)
  - `server/services/OutboxBrokerService.ts:1-180` (Background event processing queue)
  - `server/canonicalGrcRoutes.ts:1-350` (API tenant scoping and middleware)
- **Key Findings:**
  1. **Application-Level SQLite Isolation is Not Database RLS:** In SQLite, tenant isolation is maintained solely by developers appending `WHERE tenant_id = ?`. A simplistic regex SQL parser cannot serve as a reliable security boundary because SQL syntax variations (subqueries, CTEs, joins, unions) can easily bypass basic string matching.
  2. **Singleton Static Context Hazard:** `GrcRepositoryFactory.ts:18` declares `private static tenantContext`. In Node.js, where multiple async HTTP requests interleave on the event loop, any mutable static field is inherently vulnerable to cross-tenant race conditions.
  3. **Disconnected PostgreSQL RLS:** Migration `002_rls_policies.sql` defines robust RLS policies using `current_setting('app.current_tenant_id', true)`, but `PostgresConnectionManager.ts` never sets this variable upon connection checkout, rendering RLS non-functional in PostgreSQL environments.

---

## 1. Audit of the 16 Tenant-Sensitive Operational Surfaces

Every pathway where tenant data is read, written, processed, or cached was audited against the codebase:

```
+--------------------------------------------------------------------------------------------------------+
|                                16 TENANT-SENSITIVE OPERATIONAL SURFACES AUDIT                          |
+----+-----------------------+------------------------------------+--------------------------------------+
| #  | OPERATIONAL SURFACE   | EXISTING IMPLEMENTATION STATUS     | IDENTIFIED DEFECT & REQUIRED FIX     |
+----+-----------------------+------------------------------------+--------------------------------------+
| 1  | HTTP API Requests     | server.ts authenticateTenant       | Some routes had body fallback        |
|    |                       | extracts req.user.tenantId.        | tenantId = 'tenant-acme-corp'. Fixed |
|    |                       |                                    | in commit 7823ea5; client must send  |
|    |                       |                                    | Bearer token; reject body tenantId.  |
| 2  | Raw SQL Queries       | SqliteGrcRepository queries via    | Multiple queries omit tenant_id      |
|    |                       | sqliteManager.query(sql, params).  | (e.g. organizations.getOrganization).|
|    |                       |                                    | Fix: Mandate tenantId parameter.     |
| 3  | ORM / Repositories    | GrcRepositoryFactory singleton     | Static tenantContext field creates   |
|    |                       | instance caches repository.        | cross-tenant race conditions. Fix:   |
|    |                       |                                    | Per-request repository instantiation.|
| 4  | Database Transactions | BEGIN TRANSACTION ... COMMIT       | In SQLite, transactions are single-  |
|    |                       | executed imperatively in code.     | thread global. In PG, transactions   |
|    |                       |                                    | must bind SET LOCAL app.tenant_id.   |
| 5  | Background Jobs       | OutboxBrokerService polls outbox   | Background jobs carry tenant_id in   |
|    |                       | events table for async processing. | payload; must run inside isolated    |
|    |                       |                                    | TenantExecutionContext.              |
| 6  | Scheduled Tasks       | CCM cron polls sensors every 10s   | Poller iterates active tenants; must |
|    |                       | (continuousComplianceRoutes.ts).   | execute each tenant check in separate|
|    |                       |                                    | sandboxed job with zero cross-bleed. |
| 7  | File Uploads          | SecureEvidenceService.ts saves     | Folder path /vault/{tenantId}/. Must |
|    |                       | files to partitioned directory.    | validate tenantId comes from req.user|
|    |                       |                                    | and not client-supplied form field.  |
| 8  | File Downloads        | Direct download endpoints generate | URLs must use signed, time-limited   |
|    |                       | streams from storage path.         | tokens (15m expiry) checking user    |
|    |                       |                                    | holding evidence:read for tenantId.  |
| 9  | Evidence Retrieval    | canonicalGrcRoutes.ts queries      | Verified tenant-scoped in recent pass|
|    |                       | evidence by tenant_id.             | Must prevent IDOR on individual IDs. |
| 10 | Search Indexes        | In-memory text matching across     | Search queries must include hard     |
|    |                       | policy titles and controls.        | tenant_id predicate before matching. |
| 11 | Vector Databases      | Planned embeddings for AI RAG.     | Must enforce metadata partition:     |
|    |                       |                                    | filter: { tenant_id: req.tenantId }. |
| 12 | AI Context Retrieval  | geminiAiChatRoutes.ts queries      | Currently lacks tenant filter; passes|
|    |                       | context from request payload.      | raw input. Fix: Scoped RAG pipeline. |
| 13 | Reports & Exports     | CISOExecutiveOnePager.tsx exports  | PDF generator backend must verify    |
|    |                       | PDF summaries via Express routes.  | session tenant matches export data.  |
| 14 | Audit Ledger          | EnterpriseAuditService logs to     | audit_ledger has tenant_id column;   |
|    |                       | audit_ledger table.                | WORM triggers prevent cross-tenant   |
|    |                       |                                    | updates/deletes. Working correctly.  |
| 15 | WebSocket Connections | Planned real-time telemetry feed   | WS handshake must authenticate JWT;  |
|    |                       | for live CCM notifications.        | subscribe only to tenant channel.    |
| 16 | Cache Access          | In-memory caching for frameworks   | Cache keys must be namespaced:       |
|    |                       | and localization dictionaries.     | cache:tenant:{tenant_id}:{key}.      |
+----+-----------------------+------------------------------------+--------------------------------------+
```

---

## 2. Evaluation of Database Isolation Models

```mermaid
flowchart TD
    subgraph ModelA [Model A: Current SQLite Development Architecture]
        ClientA[Client Request] --> AuthA[Server JWT Auth: req.user.tenantId]
        AuthA --> AppQueryA["Application Query: SELECT ... WHERE tenant_id = ?"]
        AppQueryA --> SQLiteEngine[(SQLite Engine: data/skanda.sqlite)]
        SQLiteEngine -.->|Vulnerability| NoRLS[Zero Engine-Level RLS: Un-scoped queries return all rows]
    end

    subgraph ModelB [Model B: Centralized Scoped Repository Pattern]
        ClientB[Client Request] --> AuthB[Server JWT Auth: req.user.tenantId]
        AuthB --> ScopedRepo["TenantScopedRepository: Mandatory tenantId Constructor"]
        ScopedRepo --> EnforcedQuery["Hardened Query: Injects tenantId & Asserts Ownership"]
        EnforcedQuery --> SQLiteEngine
    end

    subgraph ModelC [Model C: Production PostgreSQL Native RLS Architecture]
        ClientC[Client Request] --> AuthC[Server JWT Auth: req.user.tenantId]
        AuthC --> ConnCheckout["Connection Pool Checkout: BEGIN TRANSACTION"]
        ConnCheckout --> SetLocal["SET LOCAL app.current_tenant_id = 'uuid'"]
        SetLocal --> PGEngine[(PostgreSQL 16+ Kernel)]
        PGEngine --> KernelRLS[Kernel RLS Policy: Blocks cross-tenant read/write even on raw SQL]
    end
```

### 2.1 Model A: Current SQLite Architecture (Limitations & Vulnerabilities)
- **Engine:** SQLite 3.45 via `node:sqlite` / `better-sqlite3` in WAL mode (`data/skanda.sqlite`).
- **Limitation:** SQLite has **no built-in concept of Row-Level Security, database roles, or connection-level session settings**.
- **Security Reality:** Isolation is 100% dependent on application code correctness. If any developer writes `SELECT * FROM assets WHERE id = ?` instead of `WHERE tenant_id = ? AND id = ?`, the database kernel will cheerfully return the other tenant's record.
- **Architectural Rule:** Do not use a simplistic regex SQL parser as the sole security boundary. Regular expressions cannot reliably parse complex SQL (nested joins, sub-selects, CTEs, unions) and give a false sense of security.

### 2.2 Model B: Centralized Tenant-Scoped Repository Pattern (Target for SQLite)
To secure SQLite without pretending it has native RLS, SKANDA 2.0 establishes a **Fail-Closed Repository Architecture**:

1. **Eliminate Static Singleton State:**
   - Remove `private static tenantContext` from `GrcRepositoryFactory.ts`.
   - The factory creates request-scoped repository instances bound to a specific, immutable `tenantId`.
2. **Mandatory Tenant Context Constructor:**
   ```typescript
   export class ScopedGrcRepository {
     constructor(private readonly tenantId: string) {
       if (!tenantId || typeof tenantId !== 'string' || tenantId.trim() === '') {
         throw new SecurityException('CRITICAL: Cannot instantiate ScopedGrcRepository without verified tenantId.');
       }
     }

     public async getOrganization(id: string): Promise<OrganizationEntity | null> {
       // Query ALWAYS binds this.tenantId; impossible for caller to omit
       const sql = 'SELECT * FROM organizations WHERE tenant_id = ? AND id = ? LIMIT 1';
       const row = sqliteManager.query<any>(sql, [this.tenantId, id]).rows[0];
       return row ? this.mapOrg(row) : null;
     }
   }
   ```
3. **Request-Scoped Dependency Injection:** Express middleware instantiates `req.grcStore = new ScopedGrcRepository(req.user.tenantId)`. Route controllers call `req.grcStore` methods without ever handling or passing `tenantId` manually.

### 2.3 Model C: Production PostgreSQL Architecture with Native Row-Level Security

For multi-tenant cloud SaaS production, PostgreSQL 16+ provides true kernel-level isolation:

#### RLS Policy Specification (`server/db/migrations/002_rls_policies.sql`)
```sql
-- 1. Enable and Force RLS on all tenant-owned tables
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenants FORCE ROW LEVEL SECURITY;

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations FORCE ROW LEVEL SECURITY;

ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE assets FORCE ROW LEVEL SECURITY;

ALTER TABLE enterprise_risks ENABLE ROW LEVEL SECURITY;
ALTER TABLE enterprise_risks FORCE ROW LEVEL SECURITY;

ALTER TABLE tenant_controls ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_controls FORCE ROW LEVEL SECURITY;

ALTER TABLE evidence_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE evidence_records FORCE ROW LEVEL SECURITY;

ALTER TABLE audit_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_findings FORCE ROW LEVEL SECURITY;

-- 2. Tenant Context Extraction Function
CREATE OR REPLACE FUNCTION get_current_tenant_id() RETURNS TEXT AS $$
BEGIN
  RETURN NULLIF(current_setting('app.current_tenant_id', true), '');
EXCEPTION
  WHEN OTHERS THEN
    RETURN NULL;
END;
$$ LANGUAGE plpgsql STABLE;

-- 3. Canonical Tenant Isolation Policies
CREATE POLICY tenant_isolation_all ON organizations
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY tenant_isolation_all ON assets
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY tenant_isolation_all ON enterprise_risks
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY tenant_isolation_all ON tenant_controls
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY tenant_isolation_all ON evidence_records
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());

CREATE POLICY tenant_isolation_all ON audit_findings
  FOR ALL
  USING (tenant_id = get_current_tenant_id())
  WITH CHECK (tenant_id = get_current_tenant_id());
```

#### Connection Pool Checkout & Transaction Scoping Contract
In `PostgresConnectionManager.ts`, every connection checked out for a tenant request MUST execute within a transaction with `SET LOCAL`:

```typescript
export async function withTenantTransaction<T>(
  tenantId: string,
  operation: (client: PoolClient) => Promise<T>
): Promise<T> {
  if (!tenantId) throw new SecurityException('Cannot execute withTenantTransaction without tenantId');
  
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // SET LOCAL ensures the setting is scoped strictly to this transaction and
    // is automatically cleared when the transaction ends (COMMIT or ROLLBACK),
    // preventing connection-pool contamination!
    await client.query('SET LOCAL app.current_tenant_id = $1', [tenantId]);
    
    const result = await operation(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release(); // Returns clean connection to pool
  }
}
```

#### Superuser & BYPASSRLS Restrictions
- **Critical Production Rule:** The application connection pool MUST connect using a dedicated non-superuser role (e.g. `skanda_app_user`).
- **Never grant `SUPERUSER` or `BYPASSRLS`** to `skanda_app_user`. PostgreSQL bypasses RLS policies entirely for superusers and roles holding the `BYPASSRLS` attribute.
- Schema migrations execute using a separate administrative migration role (`skanda_migration_admin`) in CI/CD, never used by the runtime API.

---

## 3. Cross-Tenant Security Verification Test Matrix

A comprehensive automated security test suite (`tests/security/cross-tenant-isolation.test.ts`) validates that no tenant can observe, mutate, or delete another tenant's records:

```
+--------------------------------------------------------------------------------------------------------+
|                                  CROSS-TENANT SECURITY TEST MATRIX                                     |
+----+----------------+--------------------------------------------------+-------------------------------+
| #  | OPERATION      | TEST PROCEDURE (ACTOR: TENANT B)                 | EXPECTED OUTCOME              |
+----+----------------+--------------------------------------------------+-------------------------------+
| 1  | Read (GET)     | Request GET /api/v1/organizations/:id where id   | HTTP 404 Not Found            |
|    |                | belongs to Tenant A using Tenant B bearer token. | (Zero information disclosure) |
| 2  | List (GET)     | Request GET /api/v1/canonical/controls/posture.  | Returns only Tenant B items.  |
|    |                | Verify response array contains 0 Tenant A items. | Array contains 0 Tenant A IDs.|
| 3  | Create (POST)  | Request POST /api/v1/risk/create with body:      | Server ignores body tenantId; |
|    |                | { tenantId: "tenant_A", title: "Malicious" }.    | record created under Tenant B |
| 4  | Update (PUT)   | Request PUT /api/v1/canonical/controls/:code with| HTTP 404 or HTTP 403.         |
|    |                | Tenant A control ID under Tenant B session.      | Tenant A record unchanged.    |
| 5  | Delete (DEL)   | Request DELETE /api/v1/risk/:id with Tenant A ID | HTTP 404 Not Found.           |
|    |                | under Tenant B session.                          | Tenant A record NOT deleted.  |
| 6  | File Download  | Request GET /api/v1/evidence/:id/download with   | HTTP 403 Forbidden.           |
|    |                | Tenant A evidence ID under Tenant B session.     | File stream NOT returned.     |
| 7  | Search / Index | Query search endpoint with keyword present in    | HTTP 200 OK with 0 results.   |
|    |                | Tenant A confidential policy under Tenant B.     | Zero snippet leakage.         |
| 8  | AI / RAG       | Ask Copilot: "Summarize the executive audit notes| Copilot responds with generic |
|    |                | for Tenant A" under Tenant B session.            | advice; zero Tenant A chunks. |
| 9  | Background Job | Enqueue CCM drift poll for Tenant A; attempt to  | Job runner fails closed;      |
|    |                | execute using Tenant B execution context.        | security event logged.        |
| 10 | Static Leakage | Execute 50 concurrent requests alternating       | 100% of requests return exact |
|    |                | between Tenant A and Tenant B tokens in parallel.| expected tenant data; 0 mix.  |
+----+----------------+--------------------------------------------------+-------------------------------+
```
