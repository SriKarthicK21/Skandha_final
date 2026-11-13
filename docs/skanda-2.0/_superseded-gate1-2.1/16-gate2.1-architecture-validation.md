# SKANDA 2.0 – Independent Architecture Validation & Brownfield Evolution
**Document Reference:** `docs/skanda-2.0/16-gate2.1-architecture-validation.md`  
**Execution Gate:** Gate 2.1 – Workstream 1 Deliverable  
**Timestamp:** 2026-11-13T10:55:00+05:30  
**Status:** Complete Independent Due-Diligence Review  

---

## Document Metadata

- **Purpose:** Perform a rigorous, independent technical due-diligence review of the existing SKANDA brownfield codebase and validate all proposed Gate 2 architectural changes against repository reality. Document the exact existing state, proposed target state, and evaluate the 10 mandatory technical criteria for every architectural change without breaking working functionality.
- **Sources Inspected:**
  - `server/db/sqliteManager.ts:1-760` (Active SQLite database engine, WAL configuration, and inline migrations)
  - `server/db/migrations/001_canonical_schema.sql` through `012_ztna_foundation.sql` (12 migration scripts)
  - `server/repositories/GrcRepositoryFactory.ts:1-60` (Repository factory and singleton store lifecycle)
  - `server/repositories/SqliteGrcRepository.ts:1-750` (Active SQLite repository methods and queries)
  - `server/repositories/PostgresGrcRepository.ts:1-480` (PostgreSQL repository implementation and fallbacks)
  - `server.ts:80-260` (Express 4.21 router composition and middleware sequence)
  - `src/App.tsx:630-1230` (Router switch monolith with 375 case statements)
  - `src/services/*.ts` (35 frontend service classes and API integrations)
  - `tests/*.test.ts` (15 test suite files in repository)
- **Key Findings:**
  1. **Dual-Driver Database Architecture:** The repository maintains both a native SQLite driver (`better-sqlite3` / `node:sqlite`) for local operation and standalone apps, alongside a PostgreSQL repository (`PostgresGrcRepository.ts`) and migrations (`server/db/migrations/002_rls_policies.sql`). However, connection pooling in `PostgresConnectionManager.ts` does not execute `SET LOCAL app.current_tenant_id`, rendering PostgreSQL RLS policies inactive upon checkout.
  2. **Singleton Tenant Leakage Risk:** `GrcRepositoryFactory.ts` maintains a static `private static tenantContext` field on a singleton class. In asynchronous Node.js request cycles, concurrent requests from different tenants risk sharing or clobbering this static context.
  3. **Frontend-Backend Auth Desynchronization:** Over 68 raw `fetch()` calls across `src/services/` (e.g. `continuousComplianceService.ts`, `onboardingClientService.ts`) omit the `Authorization: Bearer <token>` header, instead appending `?tenantId=...` in query parameters. While the backend was hardened to reject client-supplied query tenant IDs in `server.ts`, the frontend was never updated to inject JWT headers centrally.
  4. **Repository Query Inconsistencies:** Multiple queries in `SqliteGrcRepository.ts` (e.g. `organizations.getOrganization(id)` at line 174) omit the `tenant_id` filter entirely, relying solely on primary key lookup, creating an Insecure Direct Object Reference (IDOR) vulnerability at the data access layer.

---

## 1. Workstream 1 – Comprehensive Architectural Change Evaluations

For every proposed architectural change in SKANDA 2.0, the following 10 criteria are systematically evaluated against verified codebase evidence:

---

### Change Item 1: Consolidation of Navigation into 10 Canonical Destinations via Route Registry

#### 1. Existing Implementation
- **Code Reference:** `src/App.tsx:630-1230`, `src/components/Sidebar.tsx:1-350`, `src/utils/navigationMapping.ts:1-220`.
- The frontend routes application views using a massive 375-case `switch(currentView)` block in `src/App.tsx`. Multiple case statements fall through to identical components (e.g. 81 aliases route to `ComplianceWorkspace`, 37 to `CustomerSuccessCommandCentre`, 30 to `RiskWorkspace`). Navigation categories in `Sidebar.tsx` expose more than 50 visible menu items, overwhelming users.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/03-navigation-mapping.md`.
- Deploy a centralized, data-driven `CanonicalRouteRegistry` (`src/routing/routeRegistry.ts`). Consolidate primary sidebar navigation into **10 canonical destinations** (`Home`, `My Compliance`, `Organisation`, `Risks & Controls`, `Evidence`, `Audits`, `AI Governance`, `Monitoring`, `Reports`, `Administration`). Maintain a backward-compatible lookup map that normalizes legacy route aliases (e.g. `/soa`, `/mas_checklist`) into canonical paths with preserved query parameters via silent `pushState`.

#### 3. Business Justification
- Eliminates severe "menu fatigue" and cognitive overload for Mode A (Startups / SMEs) while organizing advanced tools logically for Mode B (CISOs). Reduces onboarding drop-off by presenting a structured compliance journey rather than an unstructured collection of tools.

#### 4. Technical Justification
- Replaces the 600-line imperative switch block in `App.tsx` with a declarative, data-driven route registry. Enables route-level React lazy loading, code-splitting, and route-level authorization guards. Reduces initial bundle size and eliminates duplicate component mount lifecycles.

#### 5. Dependencies
- `src/routing/routeRegistry.ts` (new registry module).
- `src/utils/navigationMapping.ts` (legacy alias lookup table).

#### 6. Security Implications
- Positive security impact: Centralizes route-level authorization checks. Prevents unauthorized users from accessing administrative or audit routes simply by typing deep-link URL keys. Route registry checks `user.permissions` before mounting view components.

#### 7. Backward Compatibility
- 100% backward compatible: All 375 legacy route keys are cataloged in `LEGACY_ROUTE_MAP`. Deep links, shared URLs, and bookmarks continue to resolve to the correct component and sub-tab without 404 errors.

#### 8. Migration Requirements
- Zero database migration required. Frontend-only refactoring executed in Phase 1D.

#### 9. Rollback Approach
- If route resolution defects occur, git revert of `App.tsx` and `Sidebar.tsx` restores the legacy switch block cleanly within 5 minutes.

#### 10. Test Requirements
- Automated route resolution test verifying that all 375 legacy route keys resolve to their exact expected canonical destination and subview with query parameters intact.

---

### Change Item 2: Centralized Frontend API Client with Automatic Bearer Token Injection

#### 1. Existing Implementation
- **Code Reference:** `src/services/*.ts` (35 service files), `src/components/onboarding/EnterpriseOnboardingWizard.tsx`.
- Frontend services call `window.fetch()` directly. Over 68 fetch calls (e.g. `continuousComplianceService.ts:26`, `onboardingClientService.ts:23`, `governanceFoundationService.ts:13`) do not attach `Authorization` headers. Some services read `localStorage.getItem('token')` or `localStorage.getItem('skanda_auth_token')` inconsistently, while others pass unauthenticated requests relying on legacy development fallbacks.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/21-api-frontend-security-assessment.md`.
- Implement a unified, centralized HTTP client (`src/services/api/apiClient.ts`). All frontend network traffic routes through `apiClient.get()`, `apiClient.post()`, `apiClient.put()`, `apiClient.delete()`. Automatically extracts the active JWT token from secure session storage, injects `Authorization: Bearer <token>`, appends correlation IDs (`X-Correlation-ID`), handles 401 session expiry with automatic refresh/redirect to login, and standardizes RFC 7807 error parsing.

#### 3. Business Justification
- Resolves mysterious API failures and authorization errors reported by users. Ensures that multi-tenant security boundaries established on the server are properly respected by the client.

#### 4. Technical Justification
- Eliminates duplicate boilerplate, inconsistent error handling, and unauthenticated network requests. Centralizes timeout handling (30s default), network retry logic (exponential backoff on 503/network errors), and provides a single point for client-side observability.

#### 5. Dependencies
- `src/services/api/apiClient.ts` (new client).
- Requires server authentication endpoint `POST /api/v1/auth/refresh` for session renewal.

#### 6. Security Implications
- Critical security improvement: Ensures no API request is sent without verified bearer credentials. Prevents client-side leakage of unauthenticated requests and standardizes CSRF / CORS headers.

#### 7. Backward Compatibility
- The `apiClient` wraps standard Fetch API semantics. Service methods can be migrated incrementally without breaking component caller signatures.

#### 8. Migration Requirements
- No database migration. Refactor frontend service files in Phase 1C.

#### 9. Rollback Approach
- Revert service files to direct fetch if network wrapper introduces unexpected regressions.

#### 10. Test Requirements
- Unit tests mocking HTTP requests: verify automatic Bearer token injection, verify 401 interception and redirect, verify RFC 7807 error parsing, and verify request timeout aborts.

---

### Change Item 3: Tenant-Scoped Repository Data Access Hardening (SQLite & PostgreSQL)

#### 1. Existing Implementation
- **Code Reference:** `server/repositories/SqliteGrcRepository.ts:152-174`, `server/repositories/GrcRepositoryFactory.ts:18-25`.
- Data access is handled by `SqliteGrcRepository.ts` querying `sqliteManager.query(sql, params)`. In multiple methods, `tenant_id` is an optional parameter (e.g. `getOrganizations(tenantId?: string)`). If omitted, raw SQL queries execute without a `tenant_id` filter. Furthermore, `GrcRepositoryFactory.ts` maintains a static `tenantContext` field on a singleton class, creating concurrent cross-tenant race conditions.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/17-tenant-isolation-security-assessment.md`.
- Refactor the data access layer:
  1. Eliminate static `tenantContext` on `GrcRepositoryFactory`.
  2. Implement an explicit `TenantContext` object passed into every repository query or bound per-request via `AsyncLocalStorage`.
  3. Mandate `tenant_id` on all repository interfaces: methods signature `getOrganizations(tenantId: string)` (non-optional).
  4. For SQLite: Implement `TenantScopedRepository` wrapping database operations, asserting `tenant_id` presence, and validating entity ownership on every read/write.
  5. For PostgreSQL (Production): Implement connection checkout middleware executing `SET LOCAL app.current_tenant_id = $1` within transactions, activating database-kernel Row-Level Security.

#### 3. Business Justification
- Protects enterprise customer data from catastrophic cross-tenant leakage. Satisfies enterprise customer security questionnaires, SOC 2 Type II CC6.1, and ISO 27001 Control A.8.12.

#### 4. Technical Justification
- Eliminates developer omission risk. In SQLite, application-level assertions ensure queries cannot execute without tenant scoping. In PostgreSQL, database-native RLS enforces isolation at the storage kernel level.

#### 5. Dependencies
- Node.js `node:async_hooks` (`AsyncLocalStorage`) or explicit parameter passing.
- Express middleware `authenticateTenant` injecting verified `req.user.tenantId`.

#### 6. Security Implications
- Resolves the single highest-severity security vulnerability in the platform (IDOR and cross-tenant data leakage via un-scoped queries).

#### 7. Backward Compatibility
- Internal repository method signatures updated to require `tenantId`. All calling services in `server/services/` must pass the authenticated tenant ID extracted from `req.user`.

#### 8. Migration Requirements
- No schema changes required for SQLite. For PostgreSQL, execute `server/db/migrations/002_rls_policies.sql`.

#### 9. Rollback Approach
- Revert repository method signatures; restore previous repository implementation.

#### 10. Test Requirements
- Comprehensive cross-tenant test suite: Tenant B authenticated token querying Tenant A entity IDs across all repository methods MUST return `null` or throw `SecurityException`. Zero cross-tenant data leak.

---

### Change Item 4: Additive Schema Migration for Guided Onboarding & Milestone State

#### 1. Existing Implementation
- **Code Reference:** `server/db/sqliteManager.ts:172-750`, `server/db/migrations/001_canonical_schema.sql`.
- Current database schema (68 tables) lacks persistent tracking for the 18-step guided onboarding journey. Onboarding state is maintained in client-side React state or transient localStorage, causing users to lose progress if they close the browser. Furthermore, `tenants` table lacks an explicit `experience_mode` column.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/18-database-migration-readiness.md`.
- Create additive migration `server/db/migrations/013_guided_experience_foundation.sql`:
  - `ALTER TABLE tenants ADD COLUMN experience_mode TEXT NOT NULL DEFAULT 'MODE_A' CHECK (experience_mode IN ('MODE_A', 'MODE_B', 'MODE_C'));`
  - `ALTER TABLE tenants ADD COLUMN primary_industry TEXT DEFAULT 'SAAS_TECHNOLOGY';`
  - `CREATE TABLE tenant_onboarding_state (...)` to persist current step (1–18), completed steps, and discovery answers.
  - Additive non-null default columns on `organization_scopes`, `evidence_records`, and `soa_declarations`.

#### 3. Business Justification
- Enables users to pause and resume their compliance implementation at any time. Powers dynamic UI adaptation matching user maturity (Mode A, B, or C).

#### 4. Technical Justification
- Replaces fragile client localStorage with server-persisted, ACID-compliant database records. Allows multi-user teams to collaborate on onboarding asynchronously.

#### 5. Dependencies
- Database migration execution engine in `server/db/sqliteManager.ts`.

#### 6. Security Implications
- Onboarding state is tenant-isolated via foreign key `tenant_id REFERENCES tenants(id) ON DELETE CASCADE`. Prevents unauthorized state tampering.

#### 7. Backward Compatibility
- 100% backward compatible: All new columns carry sensible default values (`DEFAULT 'MODE_A'`, `DEFAULT '1.0'`). Zero columns dropped or renamed.

#### 8. Migration Requirements
- Execute migration `013_guided_experience_foundation.sql` within a database transaction after running pre-migration integrity checks and verified backups.

#### 9. Rollback Approach
- Additive rollback script `013_rollback.sql` drops created tables and recreates tables without additive columns via standard SQLite table recreation pattern.

#### 10. Test Requirements
- Database migration dry run; schema comparison before and after migration; regression test verifying existing tenants continue operating normally.

---

### Change Item 5: Authoritative Server-Side Evidence Hashing & Cryptographic Verification

#### 1. Existing Implementation
- **Code Reference:** `server/services/SecureEvidenceService.ts:176-215`, `server/canonicalGrcRoutes.ts:173-195`.
- Currently, `uploadEvidence` calculates the SHA-256 hash of the uploaded buffer on the server at line 196 (`crypto.createHash('sha256').update(buffer).digest('hex')`). However, in `canonicalGrcRoutes.ts:173`, the handler accepts `tenantId = 'tenant-acme-corp'` from `req.body`, creating an authorization bypass if `req.user` is not enforced. Furthermore, the malware scanner currently only checks for the EICAR test string in memory rather than integrating with an operational antivirus engine.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/19-evidence-vault-security-validation.md`.
- Enforce strict server-side integrity:
  1. Server calculates the authoritative SHA-256 hash from raw binary stream. Client-provided hashes are treated strictly as pre-flight transmission verification parameters, never as proof of storage integrity.
  2. Bind evidence uploads strictly to `req.user.tenantId`; reject any client-supplied `tenantId` in request bodies.
  3. Validate file magic bytes against MIME type before computing hashes.
  4. Maintain isolated tenant storage paths (`vault/{tenant_id}/{hash_prefix}/{evidence_id}.bin`).
  5. Distinguish clearly between application tamper-evidence (hash chaining) and true hardware immutability.

#### 3. Business Justification
- Ensures evidence presented to external certification auditors (BSI, DNV, TÜV) has verifiable cryptographic chain-of-custody, preventing audit failure or accusation of evidence tampering.

#### 4. Technical Justification
- Server-side cryptographic hashing prevents client-side forgery. Magic byte verification blocks malicious executables disguised as PDFs or PNGs.

#### 5. Dependencies
- Node.js `crypto` module; local or cloud object storage.

#### 6. Security Implications
- Eliminates file spoofing, cross-tenant file injection, and unauthorized evidence modification.

#### 7. Backward Compatibility
- Existing evidence records in `evidence_records` retain their current hashes and storage paths.

#### 8. Migration Requirements
- Schema extension in migration `013` adds `validity_period_days`, `expires_at`, and `is_stale` to `evidence_records`.

#### 9. Rollback Approach
- Revert route handler changes; storage paths are backward compatible.

#### 10. Test Requirements
- Upload corrupted file; upload file with spoofed extension; upload file with mismatched client hash; verify server detects and rejects all three. Verify server SHA-256 matches independent CLI `sha256sum`.

---

### Change Item 6: SKANDA Implementation Copilot Defense-in-Depth & Non-Negotiable Human Gate

#### 1. Existing Implementation
- **Code Reference:** `server/geminiAiChatRoutes.ts:10-180`, `server/policyGenerationRoutes.ts:1-120`.
- The current implementation calls Google GenAI using developer API keys (`GEMINI_API_KEY`) with the `aistudio-build` user agent. Prompts are constructed via string concatenation without input sanitization, delimiter isolation, or canary tokens. There is no prompt injection defense, and AI calls are not tied to tenant RAG retrieval filters.

#### 2. Proposed Implementation
- **Architecture Reference:** `docs/skanda-2.0/20-ai-copilot-security-validation.md`.
- Deploy defense-in-depth AI architecture:
  1. Multi-layer prompt injection defense (input sanitization, random cryptographic boundary nonces, system prompt anchoring, output canary monitoring).
  2. Strictly tenant-isolated RAG pre-filtered by `tenant_id` and querying user permissions.
  3. **Non-Negotiable Human-in-the-Loop Rule:** The API gateway rejects any automated compliance state mutation from an AI service. Controls, risks, findings, and SoA exclusions require an authenticated human user session.
  4. Enterprise model gateway: Document data processing terms; transition from Google AI Studio developer tier to Google Cloud Vertex AI enterprise tier for enterprise zero-data-retention guarantees.

#### 3. Business Justification
- Protects proprietary corporate compliance data from LLM training leakage. Prevents prompt injection attacks that could trick an AI into approving non-compliant policies.

#### 4. Technical Justification
- Defense-in-depth prevents adversarial prompt manipulation. Strict tenant filtering prevents cross-tenant context bleeding in multi-turn conversations.

#### 5. Dependencies
- Google Cloud Vertex AI SDK or hardened Gemini API gateway.

#### 6. Security Implications
- Prevents cross-tenant information disclosure via prompt injection; ensures legal compliance with ISO/IEC 42001 and EU AI Act.

#### 7. Backward Compatibility
- Existing policy generation endpoints continue operating; additive parameters provide enhanced grounding context.

#### 8. Migration Requirements
- Configuration migration: add `VERTEX_PROJECT_ID` and enterprise credentials.

#### 9. Rollback Approach
- Fallback to rule-based template generation if AI provider is unreachable.

#### 10. Test Requirements
- Automated prompt injection test suite: attempt to override system instructions; attempt to retrieve another tenant's policies; verify all attempts are neutralized and logged.

---

## 2. Summary of Identified Architectural Weaknesses

The independent assessment identified 6 critical and high-priority weaknesses in the existing codebase that must be remediated in Gate 3 Phase 1:

1. **Static Tenant Context on Singleton Factory (`CRITICAL`):** `GrcRepositoryFactory.ts:18` uses a static class field `private static tenantContext`. In concurrent Node.js asynchronous execution, this can cause cross-tenant context bleed.
2. **Missing `tenant_id` Scoping on Specific Repository Queries (`CRITICAL`):** `SqliteGrcRepository.ts:174` queries `organizations WHERE id = ?` without asserting `tenant_id = ?`.
3. **Frontend Services Omitting Authorization Headers (`HIGH`):** Over 68 raw `fetch()` calls in `src/services/` omit Bearer tokens and append query parameter `?tenantId=...`.
4. **PostgreSQL RLS Disconnected from Connection Pool (`HIGH`):** `PostgresConnectionManager.ts` does not execute `SET LOCAL app.current_tenant_id` on connection checkout, rendering migration `002_rls_policies.sql` inactive.
5. **Malware Scanning relies on EICAR In-Memory Check (`MEDIUM`):** `SecureEvidenceService.ts:154` checks for EICAR string in buffer but lacks operational ClamAV / ICAP daemon integration.
6. **AI Ingestion Lacks Prompt Injection Defense (`MEDIUM`):** `server/geminiAiChatRoutes.ts` passes raw user input directly to the LLM without sanitization or structural nonces.
