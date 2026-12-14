# SKANDA ENTERPRISE GRC PLATFORM
## LIVE MONITORING & CONTINUOUS COMPLIANCE
### LMR-003: STANDARDIZED API SPECIFICATION & ERROR ENVELOPES

**Document Reference:** SKANDA-LMR-003-API-001  
**Execution Reference:** SKANDA-LMR-003 (Stage LMR-003E)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Scope Boundary:** `LM_NATIVE` implemented / All 22 Handlers Covered  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. API CONTRACT & STANDARD ENVELOPES

All endpoints under `/api/v1/live-monitoring` adhere strictly to consistent JSON envelopes, deterministic error structures, and server-bound multi-tenancy.

### 1.1 Success Response Envelope
```json
{
  "success": true,
  "data": {
    /* Strongly-typed payload */
  }
}
```

### 1.2 Error Response Envelope
```json
{
  "success": false,
  "error": "PERMISSION_DENIED",
  "message": "Forbidden: Missing required permission 'control.manage'.",
  "code": "PERMISSION_DENIED",
  "requiredPermission": "control.manage"
}
```

---

## 2. STANDARDIZED QUERY PARAMETERS & PAGINATION

| Parameter | Type | Default | Constraint / Description |
|---|---|---|---|
| `limit` | Integer | `50` | Maximum `200`. Prevents unbounded memory allocation. |
| `offset` | Integer | `0` | Zero-indexed offset for paginated lists. |
| `status` | String | N/A | Filter by valid status enum (`COMPLIANT`, `STALE`, etc.). |
| `integrationId`| String | N/A | Scoped to verified tenant integrations only. |
| `sort` | String | `ingestedAt:desc` | Restricted to an allowlist: `[ingestedAt, sourceObservedAt, severity]`. |

---

## 3. RBAC & TENANT ENFORCEMENT SUMMARY

| Endpoint Group | Read Permission | Mutate Permission | Administrative Override |
|---|---|---|---|
| **Pipeline Health** (`/health`) | Any valid JWT session | N/A | N/A |
| **Rules Catalogue** (`/rules`) | `control.read` | N/A | Platform Admin |
| **Overview & Metrics** (`/overview`)| `control.read` | N/A | Platform Admin |
| **Integrations** (`/integrations`) | `control.read` | `control.manage` | Platform Admin |
| **Controls & Drift** (`/controls`, `/drift`)| `control.read` | N/A | Platform Admin |
| **Freshness & Retest** (`/freshness/sweep`)| `control.read` | `control.manage` | Platform Admin |
| **Findings Management** (`/findings`) | `control.read` | `control.manage` | `capa.close` (Unverified Close) |
| **Dead-Letter Queue** (`/dead-letters`)| `control.read` | `control.manage` | Platform Admin |

Every request strictly validates tenant ownership. Any request bearing a client-supplied `x-tenant-id` header or `?tenantId=` parameter that conflicts with token claims is rejected with HTTP `403 Forbidden` (`TENANT_SPOOFING_BLOCKED`).
