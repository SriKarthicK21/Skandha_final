# 10 — API Impact Assessment

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Current surface | 31 routers mounted under both `/api/*` and `/api/v1/*` (`server.ts:167-333`) plus 49 inline routes; ≈ 600 handler registrations (route counts per file below). Counts from static analysis — approximate where handlers are registered dynamically. |
| Versioning decision (proposed) | Keep `/api/v1` frozen-compatible; introduce `/api/v2` for new and hardened resources; legacy `/api/*` (unversioned) aliases deprecated with telemetry before removal (approval required). |

## 1. Authentication & tenant resolution today [V]

| Mechanism | Behaviour | Evidence |
|---|---|---|
| Global gate | Calls `authenticateTenant` for all `/api` and `/scim` paths except public list — **only when** `NODE_ENV=production` or `SKANDA_ENFORCE_AUTH=1` | `server.ts:126-165` |
| Public paths | `/health*`, `/api/v1/auth/login`, `/api/v1/auth/bootstrap-status`, `/api/webhooks/incoming`, `/api/v1/trust`, `/api/trust` | `server.ts:126-135` |
| Spoofing block | If token present and `x-tenant-id`/`?tenantId` differs from token → 403 | `authMiddleware.ts:496-516` |
| Dev bypass | Requires `SKANDA_DEV_AUTH_BYPASS=1` + header + non-production | `authMiddleware.ts:404-437` |
| Router-level auth | 8 routers call `authenticateTenant` themselves (enterpriseRisk, governanceFoundation, iso42001 ×2, liveMonitoring, questionnaire, tprm, ztna) + SCIM token middleware | `*.use(authenticateTenant)` |

## 2. Router risk register

Columns: handlers (static count) · own authN · authZ checks present · tenant from client input (count of `req.query/body/headers` tenant reads or `getTenantId(req)` with defaults).

| Router (mount) | Handlers | Own authN | AuthZ | Client tenant | Rating | Required change |
|---|---|---|---|---|---|---|
| `apiV1Routes` (`/api/v1`, `/api`) | 51 | — | none | 3 | High | Inventory each handler; move to v2 resources |
| `canonicalGrcRoutes` (`/canonical`) | 40 | 1 | partial | 2 (+ body `tenantId` in upload) | **Critical** (F-03) | Tenant from context only; workflow store scoped |
| `ztnaRoutes` | 39 | ✓ | ✓ | 0 | Good | Reference pattern |
| `questionnaireIntelligenceRoutes` | 40 | ✓ | ✓ (38) | 0 | Good | Review auto-approve on reuse |
| `policyGovernanceRoutes` | 35 | — | none | 2 | High | Permissions + SoD on publish |
| `iso42001Routes` (+AI router) | 33 | ✓ | ✓ (18) | 0 | Good | — |
| `onboardingRoutes` | 31 | — | none | 2 | High | AuthN/Z; persist |
| `enterpriseRiskRoutes` | 25 | ✓ | 1 | 2 | High | Permission per mutation |
| `logoMonitoringRoutes` | 25 | — | none | 25 | High | Tenant from context |
| `continuousComplianceRoutes` (`/api/compliance/continuous` — unversioned only) | 23 | — | none | 16 | **Critical** (F-05) | Tenant from context; add v1/v2 mount |
| `grcCoreRoutes` | 22 | — | none | 0 | High | AuthZ |
| `liveMonitoringRoutes` | 22 | ✓ | ✓ (21) | 0 | Good | — |
| `implementationRoutes` | 20 | — | none | 1 (`getTenantId` default `tenant_skanda`) + actor from `x-user-name` | **Critical** (F-05, F-07) | Context tenant/actor; SoD on approve/validate |
| `governanceFoundationRoutes` | 19 | ✓ | — | 2 | Medium | Permission per mutation |
| `frameworkFactoryRoutes` | 17 | — | none | 2 | High | Admin-only mutations |
| `phase12ApiRoutes` (`/api/v1`, `/api`) | 16 | — | none | 12 | High | Tenant from context |
| `discoveryRoutes` | 12 | — | none | 1 | High | AuthN/Z; persist |
| `userManagementRoutes` (`/admin`) | 12 | — | ✓ (13) | 0 | Medium | Relies on global gate for authN |
| `tprmRoutes` | 12 | ✓ | — | 2 | Medium | Permissions |
| `crossFrameworkComplianceRoutes` | 8 | — | none | 1 | Medium | — |
| `telemetryMonitoringRoutes` | 8 | — | none | 1 | Medium | — |
| `scimRoutes` (`/scim/v2`) | 7 | SCIM token | — | 2 | Medium | Tenant bound to SCIM token only |
| `trustCenterRoutes` (public) | 7 | NDA token on some | — | 4 | Medium | Public by design; tenant from slug; fallback secret removal |
| `meetingAiScopeRoutes` | 7 | — | none | 0 | Medium | AuthZ; AI audit log |
| `dashboardRoutes` | 6 | — | none | 2 | **High** (F-08) | Replace hard-coded health service |
| `complianceMonitoringRoutes` | 5 | — | none | 1 | Medium | — |
| `authRoutes` | 4 | n/a | n/a | 0 | Medium | Add MFA, refresh, registration |
| `billingRoutes` | 2 | partial | none | 1 | High (F-14) | Stripe signature; admin-only |
| `geminiAiChatRoutes`, `policyGenerationRoutes`, `complianceNewsTickerRoutes` | 5 | — | none | 0 | Medium (F-15) | AI gateway (doc 11) |
| Inline `server.ts` | 49 | — | none | many | **Critical** (F-01, F-02, F-11) | Extract to routers; see §3 |

## 3. Endpoints requiring immediate change (Phase 1.5)

| Endpoint | Issue | Change | Compatibility |
|---|---|---|---|
| `POST /api/persistence/save`, `GET /api/persistence/load`, `GET /api/persistence/status` | Global cross-tenant blob, no auth (F-01) | Require auth; scope by token tenant; then read-only; then deprecate once entities exist | Client sync updated simultaneously (GRCContext) |
| `POST /api/webhooks/incoming` | Unsigned accepted; caller-supplied secret & tenant (F-02) | Per-tenant connector secret stored server-side; reject `UNSIGNED`/`MISMATCH`; tenant derived from connector ID; timestamp window | Integrations must register connector (breaking for anonymous senders — intended) |
| `GET /api/webhooks/events`, `GET /api/telemetry/stream` | Cross-tenant read/broadcast (F-11) | Auth + tenant filter; SSE per-tenant channels; token via cookie/short-lived ticket (EventSource cannot set headers) | Client update |
| `POST /api/v1/canonical/evidence/upload-secure` | Body tenant + path traversal (F-03) | Context tenant; validate ID pattern; storage key from server | Body `tenantId` ignored (non-breaking for honest clients) |
| `GET /api/v1/canonical/workflows/tasks` | All tenants (F-11) | Scope to context | — |
| `/api/v1/implementations/*` | Default tenant bucket; header actor (F-05, F-07) | Context tenant & actor; SoD | — |
| `/api/v1/dashboard/*` | Hard-coded posture (F-08) | Compute from records or return "not enough data" | Response shape kept; values change |
| `POST /api/v1/billing/webhook` | Unsigned (F-14) | Verify `Stripe-Signature`; add to public path list only with verification | — |
| `GET /api/v1/production/incidents` | `tenantId` from query | Context | — |

## 4. Authorisation model changes

| Change | Detail |
|---|---|
| Unify roles | One server enum: `PLATFORM_ADMIN` (staff), `ORG_ADMIN`, `CISO`, `EXECUTIVE`, `GRC_MANAGER`, `GRC_ANALYST`, `DEPARTMENT_HEAD`, `EMPLOYEE`, `INTERNAL_AUDITOR`, `EXTERNAL_AUDITOR`. Map existing values: `SUPER_ADMINISTRATOR→PLATFORM_ADMIN`, `GRC_ADMINISTRATOR→GRC_MANAGER` (+`ORG_ADMIN` where admin), `EXECUTIVE_VIEWER→EXECUTIVE`, frontend `COMPANY_ADMIN→ORG_ADMIN`, `DEPARTMENT_CONTRIBUTOR→DEPARTMENT_HEAD` or `EMPLOYEE` (per assignment). Old names accepted as aliases in tokens for one release. |
| Permissions | Keep the 103 permission constants; add `roadmap.*`, `discovery.*`, `department.*`, `ai.invoke`, `ai.apply_suggestion`, `override.sequence`, `readiness.decide`. |
| ABAC | Policy `canAccess(ctx, action, resource)` evaluating tenant, role permission, department membership, engagement window (auditors), ownership/SoD. Executed in a middleware **and** in repository queries (filters). |
| Deny-by-default | Router registry asserts every route declares `permission` (or `public: true` with justification). CI test fails otherwise. |
| Separation of duties | Central `assertNotSelf(ctx.userId, subject.submittedBy)` for approve/verify actions; already present in ZTNA/ISO 42001 — generalise. |

## 5. New APIs (`/api/v2`)

| Resource | Endpoints | Permission | Notes |
|---|---|---|---|
| Registration | `POST /registrations`, `POST /registrations/verify` | public + rate limit + CAPTCHA option | Creates tenant + admin |
| Session/MFA | `POST /auth/mfa/enrol`, `POST /auth/mfa/verify`, `POST /auth/refresh`, `GET /auth/sso/:tenant/start`, `POST /auth/sso/callback` | varies | Server-side TOTP/WebAuthn; OIDC/SAML |
| Experience | `GET/PUT /tenant/experience`, `PUT /me/preferences` | `tenant.configure` / self | Mode A/B/C |
| Departments | CRUD `/departments`, `/departments/:id/members` | `department.manage` | ABAC source |
| Discovery | `GET/PUT /discovery/session`, `POST /discovery/answers`, `POST /discovery/recommendations:generate`, `POST /discovery/recommendations/:id:decide` | `discovery.*` | Recommendations are drafts until decided |
| Frameworks | `GET /catalogue/frameworks`, `POST /tenant/frameworks`, `POST /tenant/frameworks/:id:confirm-applicability` | `framework.manage` | No auto-activation |
| Mapping | `GET /mappings?framework=`, `POST /mappings/:id:review` | read / `mapping.review` | Strength + provenance |
| Roadmap | `POST /roadmaps:generate`, `GET /roadmaps/:id`, `PATCH /activities/:id`, `POST /activities/:id:submit`, `POST /activities/:id:approve`, `POST /activities/:id:override-sequence` | `roadmap.*`, `override.sequence` | Override reason mandatory, ledger-logged |
| Evidence | `POST /evidence/uploads` (pre-signed), `POST /evidence/:id:review`, `GET /evidence?status=expiring` | `evidence.*` | Scan before availability |
| Approvals | `GET /approvals?assignee=me`, `POST /approvals/:id:decide` | contextual | Generic queue for Home |
| Copilot | `POST /copilot/conversations`, `POST /copilot/conversations/:id/messages`, `POST /copilot/suggestions/:id:apply` | `ai.invoke` / `ai.apply_suggestion` + target permission | Apply = normal API call by the user |
| Metrics | `GET /metrics/progress?framework=` | read | Returns value + formula + included record IDs |
| Readiness | `POST /readiness/decisions` | `readiness.decide` | Human decision only |

## 6. Deprecations (all require product-owner approval before removal)

| Item | Replacement | Plan |
|---|---|---|
| Unversioned `/api/*` aliases | `/api/v1/*` | Log usage → warn header `Deprecation` → remove after 2 releases with zero traffic |
| `/api/persistence/*` | Entity APIs | Read-only after MIG-007; removal after legacy import sign-off |
| `/api/v1/dashboard/compliance-health` hard-coded values | `/api/v2/metrics/progress` | Shape preserved, values computed |
| Duplicate AI chat endpoints (`/api/ai/copilot-chat`, `/api/v1/ai/multi-turn-chat`) | `/api/v2/copilot/*` | Proxy old to new |

## 7. Cross-cutting API standards

Problem-details errors (RFC 9457), correlation ID header, cursor pagination, idempotency keys on POST that create records, optimistic concurrency (`version` — `validateOptimisticVersion` exists in `rbacMiddleware.ts:133`), per-tenant and per-user rate limits, request size limits per route (replace global 50 MB), OpenAPI spec generated from the route registry.
