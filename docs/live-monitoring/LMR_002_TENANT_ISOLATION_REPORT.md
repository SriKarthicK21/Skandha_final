# SKANDA ENTERPRISE GRC – LIVE MONITORING SECURITY HARDENING
# LMR_002_TENANT_ISOLATION_REPORT.md

**Execution Reference:** SKANDA-LMR-002 | **Module:** Live Monitoring and Continuous Compliance  
**Author:** Principal Security Architect & Lead Assurance Engineer (Executor Self-Review)  
**Date:** 2026-11-24T10:54:00+05:30 | **Status:** CONTROLLED TECHNICAL RECORD  
**Scope:** Complete Endpoint Inventory, Multi-Tenant Boundary Verification, and Worker Inspection  

---

## 1. Complete Route Inventory (`server/liveMonitoringRoutes.ts`)

The route brief hypothesized 10 endpoints. Complete static source discovery revealed **22 actual route handlers**.

| # | HTTP Method | Route Path | Auth Middleware | Permission Guard | Tenant Identifier Source | Mutation / Read | Data Sensitivity | Test Coverage |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/dev/session-token` | None (Dev Only, 404 in Prod) | None | Request Body (Dev Bootstrap) | Read/Token Mint | Ephemeral JWT | Unit/Integration |
| 2 | `GET` | `/health` | Router `authenticateTenant` | None (Authenticated) | `requireTenant(req, res)` | Read | Service Health | `tests/live-monitoring-security.test.ts` |
| 3 | `GET` | `/rules` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Rule Catalogue | `tests/live-monitoring-security.test.ts` |
| 4 | `GET` | `/overview` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Tenant Compliance Posture | `tests/live-monitoring-security.test.ts` |
| 5 | `GET` | `/integrations` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Integration Configurations | `tests/live-monitoring-security.test.ts` |
| 6 | `POST` | `/integrations` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Secrets/Connector Config | `tests/live-monitoring-security.test.ts` |
| 7 | `POST` | `/integrations/:id/disconnect` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Connector State | `tests/live-monitoring-security.test.ts` |
| 8 | `GET` | `/signals` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Security Telemetry Stream | `tests/live-monitoring-security.test.ts` |
| 9 | `POST` | `/signals` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Ingested Signals | `tests/live-monitoring-security.test.ts` |
| 10 | `POST` | `/jobs/process` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Batch Worker Trigger | `tests/live-monitoring-security.test.ts` |
| 11 | `GET` | `/dead-letters` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Failed Observation Logs | `tests/live-monitoring-security.test.ts` |
| 12 | `POST` | `/dead-letters/:id/replay` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Replay Job Creation | `tests/live-monitoring-security.test.ts` |
| 13 | `GET` | `/controls` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Control Monitoring Status | `tests/live-monitoring-security.test.ts` |
| 14 | `GET` | `/drift` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | State Transitions & Drift | `tests/live-monitoring-security.test.ts` |
| 15 | `GET` | `/freshness` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Evidence Freshness SLA | `tests/live-monitoring-security.test.ts` |
| 16 | `POST` | `/freshness/sweep` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Freshness Sweep Trigger | `tests/live-monitoring-security.test.ts` |
| 17 | `POST` | `/reconcile` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | Compliance State Reconcile | `tests/live-monitoring-security.test.ts` |
| 18 | `GET` | `/findings` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | Linked Audit Findings | `tests/live-monitoring-security.test.ts` |
| 19 | `POST` | `/findings/:dedupKey/retest` | Router `authenticateTenant` | `requirePermission('capa.manage')` | `requireTenant(req, res)` | **Mutation** | Finding Retest Trigger | `tests/live-monitoring-security.test.ts` |
| 20 | `POST` | `/findings/:dedupKey/close-without-verification` | Router `authenticateTenant` | `requirePermission('capa.close')` | `requireTenant(req, res)` | **Mutation** | Forced Finding Closure | `tests/live-monitoring-security.test.ts` |
| 21 | `POST` | `/connectors/github/collect` | Router `authenticateTenant` | `requirePermission('control.manage')` | `requireTenant(req, res)` | **Mutation** | GitHub Collector Trigger | `tests/live-monitoring-security.test.ts` |
| 22 | `GET` | `/connectors/github/health` | Router `authenticateTenant` | `requirePermission('control.read')` | `requireTenant(req, res)` | Read | GitHub Integration Health | `tests/live-monitoring-security.test.ts` |

---

## 2. Multi-Tenant Boundary Enforcement

### 2.1 Derivation of Tenant Identity
All 21 authenticated route handlers strictly obtain the active tenant context via:
```ts
function requireTenant(req: Request, res: Response): string | null {
  const tenantId = req.tenantContext?.tenantId;
  if (!tenantId) {
    res.status(401).json({ success: false, error: 'UNAUTHENTICATED' });
    return null;
  }
  return tenantId;
}
```
`req.tenantContext.tenantId` is populated by `authenticateTenant` solely from cryptographically validated token claims (`claims.tenantId`).

### 2.2 Client Spoofing Defenses
1. **Header Spoofing:** If an attacker passes `x-tenant-id: tenant-b` while presenting a token signed for `tenant-a`, `authMiddleware.ts` rejects the request immediately with HTTP 403 `TENANT_SPOOFING_BLOCKED`.
2. **Query Parameter Spoofing:** If an attacker appends `?tenantId=tenant-b`, `authMiddleware.ts` detects the mismatch against `claims.tenantId` and returns HTTP 403 `TENANT_SPOOFING_BLOCKED`.
3. **Body Parameter Spoofing:** Route controllers pass `tenantId` from `requireTenant(req, res)` to service methods. Any `tenantId` field present in request bodies is discarded.

### 2.3 IDOR (Insecure Direct Object Reference) Protection
Service layer methods in `LiveMonitoringPipeline.ts` enforce scoped data isolation:
- `getIntegration(tenantId, integrationId)`: Enforces `WHERE tenant_id = ? AND id = ?`.
- `getFindingLinkByDedupKey(tenantId, dedupKey)`: Enforces tenant scoping.
- `listDeadLetters(tenantId, ...)`: Scoped strictly to the requesting tenant.
**Verification:** When Tenant A attempts to disconnect or close an ID belonging to Tenant B, the operation fails because the resource does not exist within Tenant A's tenant partition.

---

## 3. Background Workers Inspection

The Live Monitoring engine contains several background processing jobs:
1. **Signal Processing Queue (`processJobs`):** Worker iterations dequeue records filtered strictly by `tenantId`. Observations evaluated in one tenant never update control states of another.
2. **Freshness Sweeper (`sweepFreshness`):** Queries control observations strictly for the caller's `tenantId`.
3. **Dead-Letter Replay (`replayDeadLetter`):** Re-enqueues failed observations strictly within the owning tenant's execution partition.
**Finding:** No cross-tenant processing or cross-tenant queue leakage was detected in the worker implementation.
