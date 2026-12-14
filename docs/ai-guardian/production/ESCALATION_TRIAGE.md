# SKANDA-AIG-PROD-001 — Gate 0 Escalation Triage (`ESC-06-01` & `ESC-06-02`)

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-AIG-PROD-001` — Unified Mandate (`directive v2.0`, Section 4 Gate 0) |
| **Execution Mode** | `READ_ONLY` (Section 0 Authorisation Record incomplete — see [`BLOCKERS.md`](./BLOCKERS.md) `BLK-01`) |
| **Timestamp (IST)** | `2026-12-07T10:17:00+05:30` |
| **Branch / Base `HEAD`** | `ai-guardian/gate-3b` · `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Target Approvers** | CISO / Information Security Head · CTO / Engineering Lead |
| **Historical Source** | [`ESCALATIONS.md`](../../assurance/ai-guardian-iso42001/exec-003/governance/phase-06/ESCALATIONS.md) (unmodified) |

---

## 1. Executive Summary & Gate 0 Triage Outcome

Both Phase 0.6 security escalations remain present in the uncommitted working tree on branch `ai-guardian/gate-3b` and have been verified against current code, build scripts, and deployment configuration files:

| Escalation | Severity | Runtime Exposure in Production Config | Non-Local / Non-Prod Exposure | Code Fix Target |
|---|---|---|---|---|
| **`ESC-06-01`** | **High** | **Partial exposure even in `production`**: `GET /api/v1/auth/security-config` (unauthenticated reconnaissance), `POST /login` PII logging (`email`, `ip`, `sid` prefix), and `seedCanonicalUsers()` hardcoded `'password123'` credentials run regardless of `NODE_ENV`. `POST /dev-unlock` is gated out when `NODE_ENV === 'production'` or `'staging'`, or when `SKANDA_ALLOW_DEV_UNLOCK !== 'true'`. | **High risk** if `NODE_ENV` is unset (`undefined`, treated as `'development'`) or set to a custom value (e.g. `'qa'`, `'uat'`, `'azure-dev'`) alongside `SKANDA_ALLOW_DEV_UNLOCK=true`. Also note `electron/main.ts:112` sets `SKANDA_ENFORCE_AUTH = IS_DEV ? '0' : '1'` (though sets `NODE_ENV='production'`). | Gate 2 (§7.1) — first work package |
| **`ESC-06-02`** | **High** | **Active whenever `server/middleware/rbacMiddleware.ts` is imported**: `PERMISSION_EQUIVALENCE_MAP` maps scoped `external_auditor.*` / `executive.report.read` permissions to coarse `evidence.read`, `audit.read`, `report.read`, `report.export`, and maps `ciso.finding.approve` + `grc.remediation.execute` to `capa.manage`. | Identical in all environments (`server/liveMonitoringRoutes.ts:468` uses `requirePermission('capa.manage')` from `rbacMiddleware.ts`). Dual RBAC middleware split (`rbacMiddleware.ts` vs `server/rbac/authorizationService.ts`) creates inconsistent enforcement. | Gate 2 (§7.6) |

---

## 2. `ESC-06-01` — Authentication, Development Endpoints & Credential/Log Exposure

### 2.1 Verified Code & Configuration Evidence
1. **Public Allowlist ([`server.ts:155-177`](../../../server.ts#L155-L177)):**
   - `PUBLIC_API_PATHS` exempts `/api/v1/auth/login`, `/api/v1/auth/bootstrap-status`, `/api/v1/auth/security-config`, and `/api/v1/auth/dev-unlock` from `authenticateTenant`.
   - `/api/v1/live-monitoring/dev/session-token` and `/api/live-monitoring/dev/session-token` are allowlisted only when `process.env.NODE_ENV !== 'production' && process.env.SKANDA_DEV_AUTH_BYPASS === '1'`.
2. **`POST /api/v1/auth/dev-unlock` ([`server/authRoutes.ts:176-190`](../../../server/authRoutes.ts#L176-L190) & [`server/services/AuthSessionService.ts:290-324`](../../../server/services/AuthSessionService.ts#L290-L324)):**
   - Calls `unlockAccount(email, clientKey)` which checks `isDevUnlockAllowed()`:
     - Returns `false` if `process.env.NODE_ENV === 'production'` or `process.env.NODE_ENV === 'staging'`.
     - Otherwise returns `process.env.SKANDA_ALLOW_DEV_UNLOCK === 'true'`.
   - When active, any unauthenticated caller can pass any `req.body.email` to reset `user.failedAttempts = 0`, clear `user.lockedUntil = null`, and call `loginAttempts.delete(clientKey)` (clearing per-IP login rate-limit state).
   - Also logs PII (`user=${user.email} ip=${clientKey}`) to stdout.
3. **`GET /api/v1/auth/security-config` ([`server/authRoutes.ts:157-174`](../../../server/authRoutes.ts#L157-L174)):**
   - Publicly accessible in **all** environments including `production`. Exposes `devUnlockAllowed`, `environment` (`process.env.NODE_ENV || 'development'`), cryptographic parameters, and `trustedSessionPolicy`.
4. **PII in Login Logs ([`server/authRoutes.ts:92-94`](../../../server/authRoutes.ts#L92-L94)):**
   - Logs `[auth] LOGIN ok user=${user.email} tenant=${user.tenantId} role=${user.role} ip=${clientKey} sid=${session.sid.slice(0, 8)}…` to stdout in **all** environments.
5. **Hardcoded Seed Passwords ([`server/services/AuthSessionService.ts:139-191`](../../../server/services/AuthSessionService.ts#L139-L191)):**
   - Observed during triage read: `seedCanonicalUsers()` creates `usr_company_admin` (`COMPANY_ADMIN`), `usr_platform_admin` (`PLATFORM_ADMIN`), and `usr-acme-01` (`CISO`) with hardcoded password `'password123'` whenever `auth_store.json` lacks those emails (not restricted to non-production).
6. **Build, Env & Deployment Configuration Scan:**
   - Repository contains **no** `Dockerfile`, `docker-compose*`, `.github/workflows/*`, Bicep, or Terraform deployment files (`0` found in read-only search).
   - `.env.example` sets `NODE_ENV=development` and does not include `SKANDA_ALLOW_DEV_UNLOCK`, `SKANDA_DEV_AUTH_BYPASS`, or `SKANDA_ENFORCE_AUTH`.
   - Local `.env` defines only `GEMINI_API_KEY`, `PGDATABASE`, `PGPORT`, `PGSSLMODE`, `SKANDA_DB_TYPE`, `SQLITE_DB_PATH`, `PORT`, `APP_PORT`, `JWT_SECRET`, `SKANDA_SQLITE_DRIVER` (`SKANDA_ALLOW_DEV_UNLOCK` and `SKANDA_DEV_AUTH_BYPASS` are absent).
   - `package.json` `"start"` (`node dist/server.cjs`) does not set `NODE_ENV=production` explicitly; `NODE_ENV` relies on host environment injection (for example, `electron/main.ts:102` sets `NODE_ENV='production'`).
   - **Non-local risk conclusion:** Because `isDevUnlockAllowed()` only blacklists `'production'` and `'staging'` rather than requiring an explicit local-only allowlist + loopback check, any non-local environment where `NODE_ENV` is unset/mislabelled (`dev`, `qa`, `uat`, `sandbox`) AND `SKANDA_ALLOW_DEV_UNLOCK=true` is set would expose unauthenticated account unlock and IP rate-limit reset. Meanwhile, `/security-config`, login PII logging, and `seedCanonicalUsers()` hardcoded passwords are active regardless of `NODE_ENV`.

### 2.2 Containment Recommendations for Humans (Non-Live Actions Only)
1. **Verify deployed/non-local environments:** Confirm across any shared dev/QA/staging/Azure hosts that `NODE_ENV=production` (or `staging`) is explicitly set, and that `SKANDA_ALLOW_DEV_UNLOCK`, `SKANDA_DEV_AUTH_BYPASS`, and `SKANDA_ENFORCE_AUTH=0` are **unset**.
2. **Gateway / WAF rule:** Block `POST /api/v1/auth/dev-unlock`, `GET /api/v1/auth/security-config`, and `*/dev/session-token` at any reverse proxy, ingress, or Azure Front Door / Application Gateway WAF outside developer loopback.
3. **Directory / seed credential hygiene:** Immediately check any non-local `auth_store.json` / database instances for seeded accounts (`srikarthik@skanda.security`, `admin@skanda.local`, `ciso@acmefintech.io`) carrying default credentials.
4. **Gate 2 remediation scope (§7.1):** Register `/dev-unlock` only when `NODE_ENV === 'development' && SKANDA_ALLOW_DEV_UNLOCK === 'true'` and loopback-restricted (or remove completely); restrict `PUBLIC_API_PATHS` strictly to minimal unauthenticated endpoints; sanitise `/security-config` or require auth; remove user `email`/IP/session prefix from stdout logs; disable hardcoded seed passwords outside explicit test fixtures.

---

## 3. `ESC-06-02` — RBAC Permission Equivalence & Segregation-of-Duties Widening

### 3.1 Verified Code & Call-Site Evidence
1. **Dual `requirePermission` Implementations:**
   - [`server/rbac/authorizationService.ts:199`](../../../server/rbac/authorizationService.ts#L199) checks exact `Permission` grants from `ROLE_PERMISSIONS` (`server/rbac/permissions.ts`) and logs `DENY` outcomes via `writeAuditLog`.
   - [`server/middleware/rbacMiddleware.ts:70`](../../../server/middleware/rbacMiddleware.ts#L70) evaluates `PERMISSION_EQUIVALENCE_MAP` (`lines 46-64`), expanding legacy coarse permission strings to sets of fine-grained permissions without engagement-scope or SoD checks.
   - Imported by [`server/canonicalGrcRoutes.ts`](../../../server/canonicalGrcRoutes.ts), [`server/hipaaRoutes.ts`](../../../server/hipaaRoutes.ts), [`server/liveMonitoringRoutes.ts`](../../../server/liveMonitoringRoutes.ts), [`server/pciDssRoutes.ts`](../../../server/pciDssRoutes.ts), and [`server/questionnaireIntelligenceRoutes.ts`](../../../server/questionnaireIntelligenceRoutes.ts). (Note: `server/iso42001Routes.ts` and `server/ztnaRoutes.ts` also define module-local `requirePermission` helpers.)
2. **Active Coarse Call Sites Observed (`liveMonitoringRoutes.ts`):**
   - `POST /api/v1/live-monitoring/findings/:dedupKey/retest` ([`server/liveMonitoringRoutes.ts:466-481`](../../../server/liveMonitoringRoutes.ts#L466-L481)) calls `requirePermission('capa.manage')` from `rbacMiddleware.ts`.
   - `POST /api/v1/live-monitoring/findings/:dedupKey/close-without-verification` ([`server/liveMonitoringRoutes.ts:483-498`](../../../server/liveMonitoringRoutes.ts#L483-L498)) calls `requirePermission('capa.close')` from `rbacMiddleware.ts`.
3. **Privilege & Scope Widening Paths in `PERMISSION_EQUIVALENCE_MAP` (`rbacMiddleware.ts:46-64`):**
   - **`capa.manage` (SoD Violation — High):** Accepts `'ciso.finding.approve'` (`CISO` finding approver) AND `'grc.remediation.execute'` (`CISO`, `GRC_ANALYST`). Any CISO holding approval authority (`ciso.finding.approve`) satisfies `'capa.manage'` even if remediation execution should be segregated. Also note `server/middleware/authMiddleware.ts:358,368` (`getBasePermissionsForRole` fallback for unmigrated roles `RISK_OWNER` and `CONTROL_OWNER`) still grants `'capa.manage'`.
   - **`evidence.read` (`L54`), `audit.read` (`L57`), `report.read` (`L62`), `report.export` (`L63`) (Scope Bypass — High):** Accepts `'external_auditor.evidence.read'`, `'external_auditor.engagement.read'`, `'external_auditor.report.read'`, `'external_auditor.report.export'`, and `'executive.report.read'`. While canonical [`ROLE_PERMISSIONS[EXTERNAL_AUDITOR]`](../../../server/rbac/permissions.ts#L333-L348) confines external auditors to engagement-scoped permissions, any route mounted behind `rbacMiddleware.requirePermission('audit.read' | 'report.read' | 'report.export' | 'evidence.read')` without mandatory engagement-assignment & expiry middleware allows an `EXTERNAL_AUDITOR` across tenant-wide audit/report endpoints. Additionally, [`authMiddleware.ts:383-390`](../../../server/middleware/authMiddleware.ts#L383-L390) grants coarse `'audit.read'` and `'report.read'` in the legacy fallback path.
   - **Frontend/Backend Split (`AIG-FND-009` / `OWN-RBAC-01`):** `src/utils/rbacFrontend.ts` has unattributed HEAD->WT diffs failing `46/47` RBAC tests and must be demoted to display-only mirroring authoritative server decisions (`Gate 2 §7.6`).

### 3.2 Containment & Gate 2 Remediation Decisions Requested from CISO / Engineering Lead
1. Confirm the uncommitted `rbacMiddleware.ts` `PERMISSION_EQUIVALENCE_MAP` change is **not** deployed in any shared environment.
2. Approve Gate 2 (§7.6) consolidation onto a **single authoritative backend RBAC evaluator** (`server/rbac/authorizationService.ts` + explicit per-endpoint engagement-scope & SoD guards), eliminating `PERMISSION_EQUIVALENCE_MAP` implicit widening, removing coarse `capa.manage` SoD overlap, and gating `external_auditor.*` strictly to read-only, time-boxed engagement scope.
