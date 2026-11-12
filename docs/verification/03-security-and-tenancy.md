# SKANDA — Wave 1: Platform Foundation, Security & Multi-Tenancy Audit

**Document Code:** SKD-VERIF-03-SECURITY-TENANCY  
**Audit Date:** 2026-11-12  
**Baseline Commit:** `6324e9c`  
**Review Board:** Chief Architect, Principal AppSec Reviewer, GRC Lead Auditor, DevOps & Release Manager  

---

## 1. Executive Summary & Verdict

Wave 1 assessed the platform's security architecture, tenant isolation boundaries, cryptographic identity pipelines, database resilience, and audit trails.

### Overall Wave 1 Verdict: **CONDITIONALLY PASSED (CRITICAL/HIGH DEFECTS IDENTIFIED)**
- **Cryptographic JWT Engine:** **STRONG**. Algorithm pinned to `HS256`, timing-safe constant-time signature verification (`crypto.timingSafeEqual`), strict Issuer (`skanda-grc-auth`) and Audience (`skanda-grc-api`) checks, and session revocation integration.
- **SSRF Protection:** **EXCELLENT**. `SsrfProtectionService.ts` intercepts outbound network calls, blocking loopback, RFC 1918 subnets, cloud metadata (`169.254.169.254`, `metadata.google.internal`), carrier-grade NAT, and internal domain suffixes.
- **Database Engine:** **SOUND**. `node:sqlite` configured with WAL journal mode, `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, and 100% parameterized statements (`stmt.all(...params)` / `stmt.run(...params)`), preventing SQL injection.
- **Defects Requiring Remediation:**
  1. **SEC-01 (CRITICAL):** Multiple legacy backend routes (`server/tprmRoutes.ts`, `billingRoutes.ts`, `canonicalGrcRoutes.ts`, `scimRoutes.ts`, `enterpriseRiskRoutes.ts`) rely on client-supplied `req.query.tenantId` or `req.headers['x-tenant-id']` fallbacks without mandatory router-level `authenticateTenant` enforcement.
  2. **SEC-02 (HIGH):** `server/scimRoutes.ts` checks token existence (`startsWith('Bearer ')`) without cryptographically validating the token signature or claims.
  3. **SEC-03 (HIGH):** The server lacks in-process rate limiting on `/api/v1/auth/login`, relying exclusively on external WAF telemetry.
  4. **SEC-04 (MEDIUM):** Frontend architectural disconnect: Newly modernized modules (`liveMonitoring`, `questionnaires`, `iso42001`, `ztna`) use tokenized API clients, while legacy frontend services rely on query parameters that fail when global authentication enforcement is toggled on without an automated bearer injector.

---

## 2. Deep-Dive Audit Findings

### 2.1 Authentication & Sessions (`server/middleware/authMiddleware.ts`, `server/authRoutes.ts`)

| Security Check | Implementation Status | Evidence / Analysis |
| :--- | :---: | :--- |
| **Algorithm Pinning** | **PASSED** | Explicitly checks `header.alg === 'HS256'` (`authMiddleware.ts#L201`). Prevents `none` algorithm and asymmetric confusion attacks. |
| **Timing Attack Mitigation** | **PASSED** | Uses `crypto.timingSafeEqual(sigBuffer, expectedSigBuffer)` (`authMiddleware.ts#L196`). |
| **Claims & Clock Skew** | **PASSED** | Validates `iss === JWT_ISSUER`, `aud === JWT_AUDIENCE`, `exp >= now`, `nbf <= now` with 5-second clock skew tolerance (`authMiddleware.ts#L209-L226`). |
| **Secret Management** | **PASSED** | `resolveJwtSecret()` refuses to start in `NODE_ENV=production` if `JWT_SECRET` is missing or `< 32` characters. Generates secure `0600` random secret for dev/test (`authMiddleware.ts#L58-L99`). |
| **Session Revocation** | **PASSED** | Verified tokens must have active session in `AuthSessionService.ts` via `isSessionActive(claims.sid)` (`authMiddleware.ts#L464`). |
| **Brute-Force Rate Limiting** | **DEFECT (HIGH)** | No in-process rate limiter on `/api/v1/auth/login`. Relies on upstream WAF reverse proxy. |

### 2.2 Multi-Tenant Isolation & Query Boundaries

In multi-tenant SaaS, tenant isolation must be **fail-closed**:
- The server must derive tenant authority strictly from verified cryptographic claims (`req.tenantContext.tenantId`).
- The server must never allow client headers (`x-tenant-id`) or query params (`?tenantId=`) to select or switch tenants unless the caller is a verified `PLATFORM_ADMIN`.

#### Audit Results by Route Group:
- **`iso42001Routes.ts` & `ztnaRoutes.ts`:** **COMPLIANT (GOLD STANDARD)**.
  - Mounts `router.use(authenticateTenant)`.
  - Implements `getTenantId(req)` which throws `AUTH_TENANT_MISSING` if `req.tenantContext?.tenantId` is missing.
  - No fallback to client headers or demo tenant defaults.
- **`liveMonitoringRoutes.ts` & `questionnaireIntelligenceRoutes.ts`:** **COMPLIANT**.
  - Enforces `router.use(authenticateTenant)`.
  - Scopes all repository operations by `req.tenantContext.tenantId`.
- **`tprmRoutes.ts`:** **DEFECT SEC-01 (CRITICAL)**.
  - Line 41: `const tenantId = (req.query.tenantId as string) || (req.headers['x-tenant-id'] as string) || 'tenant-acme-corp';`
  - Completely ignores `req.tenantContext?.tenantId`.
- **`enterpriseRiskRoutes.ts`:** **DEFECT SEC-01 (CRITICAL)**.
  - Line 21-27: Falls back to `req.headers['x-tenant-id'] || req.query.tenantId || '11111111-1111-4111-8111-111111111111'`.
- **`governanceFoundationRoutes.ts`:** **DEFECT SEC-01 (CRITICAL)**.
  - Line 23-30: Falls back to client header/query or `'tenant_skanda'`.
- **`billingRoutes.ts`:** **DEFECT SEC-01 (CRITICAL)**.
  - Line 33: Falls back to client query/header without token check.
- **`canonicalGrcRoutes.ts`:** **DEFECT SEC-01 (CRITICAL)**.
  - Lines 346, 366, 389, 395: Directly reads `req.query.tenantId` for identity providers, observations, and evaluations.

### 2.3 SCIM 2.0 Security (`server/scimRoutes.ts`)
- **DEFECT SEC-02 (HIGH):**
  - Line 27: `if (!authHeader || !authHeader.startsWith('Bearer ')) { ... }`
  - Accepts any arbitrary string as long as it starts with `Bearer `.
  - Extracts tenant directly from unverified `x-tenant-id` header (`scimRoutes.ts#L25`).
  - **Risk:** Unauthenticated third party can provision users into arbitrary tenants via SCIM endpoint.

### 2.4 Authorization & Separation of Duties (`server/rbac/authorizationService.ts`)

| Separation of Duties Constraint | Implementation Status | Evidence |
| :--- | :---: | :--- |
| **Auditor Independence** | **ENFORCED** | External auditors restricted to read-only clean room; denied evidence upload or mutation (`canonicalGrcRoutes.ts#L166`, `tests/rbac-authorization.test.ts`). |
| **AI-SIA Dual-Signoff** | **ENFORCED** | Assessor cannot self-approve AI Impact Assessment; requires independent CISO/Officer (`iso42001Routes.ts#L540`, `tests/iso42001-compliance-revalidation.test.ts#TEST 67`). |
| **ZTNA Dual-Custody Approval** | **ENFORCED** | JIT requester cannot sponsor themselves; sponsor cannot double-sign as security approver (`ztnaRoutes.ts#L365-L390`, `tests/ztna-security-verification.test.ts#TEST 9-13`). |
| **Policy Approval Matrix** | **ENFORCED** | Policy author cannot self-ratify policies; requires dual-key executive signoff (`PolicyGovernanceEngine.ts`, `tests/ztna-security-verification.test.ts#TEST 14-15`). |
| **SoA Control Exclusion Justification** | **ENFORCED** | Any control exclusion from Annex A requires mandatory statutory justification; rejection enforced with HTTP 400 (`iso42001Routes.ts#L610`). |

### 2.5 Database Layer & Persistence (`server/db/sqliteManager.ts`)
- **Engine:** Built-in `node:sqlite` (`DatabaseSync`).
- **Journal Mode:** Write-Ahead Logging (`PRAGMA journal_mode = WAL;`) enables concurrent readers without locking the writer.
- **Foreign Keys:** `PRAGMA foreign_keys = ON;` strictly enforces referential integrity.
- **Deadlock Avoidance:** `PRAGMA busy_timeout = 5000;` prevents `SQLITE_BUSY` crashes.
- **SQL Injection:** All queries in `SqliteManager.query()` and `execute()` invoke `db.prepare(sql)` with parameterized inputs (`stmt.all(...params)`, `stmt.run(...params)`). Zero dynamic string concatenations found in active repositories.
- **Limitation:** In-process SQLite does not natively coordinate write locks across multi-pod Kubernetes clusters; for high-scale multi-region clustering, `PostgresGrcRepository.ts` must be activated.

### 2.6 Audit Logging & Tamper Evidence
- **Security Audit Trail:** `server/rbac/authorizationService.ts` writes authorization decisions and denied attempts to `data/security_audit_log.jsonl`.
- **Sensitive Data Redaction:** Automatically sanitizes metadata keys matching `password`, `token`, `secret`, `apiKey`, `authorization`, `credential` (`authorizationService.ts#L104-L115`).
- **Cryptographic Chaining:** `CryptographicWormLedger.ts` and `EnterpriseAuditService.ts` seal audit blocks with SHA-256 Merkle root hashes for attestation defense.

### 2.7 SSRF & API Security (`server/services/SsrfProtectionService.ts`)
- **Outbound Protection:** `SsrfProtectionService.ts` performs pre-flight DNS resolution before dispatching webhooks or connector health checks.
- **Filters:** Blocks `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16` (Cloud Metadata), `100.64.0.0/10` (CGNAT), `::1`, and private domain suffixes (`.internal`, `.local`, `.onion`, `.corp`).

---

## 3. Remediations & Correction Plan for Wave 1

To bring SKANDA to enterprise-grade compliance readiness:
1. **Remediate SEC-01 & SEC-03 in Routers:**
   - Patch `server/enterpriseRiskRoutes.ts`, `server/tprmRoutes.ts`, `server/governanceFoundationRoutes.ts`, and `server/billingRoutes.ts` to strictly derive `tenantId` from `req.tenantContext.tenantId`, and reject any mismatched client-supplied query/header params.
   - Enforce `authenticateTenant` on all routers.
2. **Remediate SEC-02 in SCIM:**
   - Update `server/scimRoutes.ts` to cryptographically verify the JWT Bearer token using `verifyJwtToken(token)`.
3. **Add Rate Limiter to Auth Endpoints:**
   - Add sliding-window in-process rate limiting to `server/authRoutes.ts` for `/login` and `/token` endpoints.
