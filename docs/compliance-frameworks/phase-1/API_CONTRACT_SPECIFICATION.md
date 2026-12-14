# SKANDA ENTERPRISE GRC — API CONTRACT SPECIFICATION

**Document ID:** `SKD-CF-P1-007`  
**Base Mount Path:** `/api/v1/frameworks` (`server.ts:253`) via [`frameworkFactoryRoutes.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/frameworkFactoryRoutes.ts)  
**Permission Registry Contract:** [`Phase1PermissionContract.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/Phase1PermissionContract.ts) (`STATUS: PROPOSED_UNMERGED` awaiting Permission Registry Owner; zero edits to `server/rbac/permissions.ts`)

---

## 1. Route Inventory & Reconciliation (Zero Duplicate Routes)

| Method & Path | Sprint | Auth & Permission (`PROPOSED_UNMERGED`) | Behavior & Guarantees |
| :--- | :---: | :--- | :--- |
| `GET /api/v1/frameworks/` | Pre-existing | Existing route (Phase 0) | Legacy workspace catalog summary |
| `GET /api/v1/frameworks/capabilities` | Phase 0.4 | Server-derived capability manifest | Derives `publicStatus`, `capabilities`, `restrictions`; suppresses preview (`false`) |
| `GET /api/v1/frameworks/:id/capability` | Phase 0.4 | Canonical alias-aware lookup | Resolves aliases (`SOC2_TYPE2_TSC` -> `SOC_2`); `404` when absent |
| **`GET /api/v1/frameworks/v2/catalog`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.catalog.read` | Keyset pagination (`cursor`, `limit<=100`), allowlisted filters (`releaseLifecycle`, `licenceStatus`) & `sortBy` allowlist |
| **`GET /api/v1/frameworks/v2/:id/requirements/tree`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.requirements.read` | Generic N-level hierarchy in `1` query (`queryCount: 1`), keyset pagination, fail-closed `403 LICENCE_BLOCKED` guard |
| **`POST /api/v1/frameworks/v2/:id/requirements/import`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.source.import` | Requires `Idempotency-Key` support (`201`/`409`), SHA-256 non-placeholder validation, `403 LICENCE_BLOCKED` non-overridable |
| **`POST /api/v1/frameworks/v2/requirements/:reqId/supersede`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.requirements.manage` | Deactivates/supersedes node & appends history + outbox atomically |
| **`POST /api/v1/frameworks/v2/:id/release-approvals`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.release.approve` | Enforces 6-role SoD & blocks AI actors (`403 SEPARATION_OF_DUTIES_VIOLATION`) |
| **`POST /api/v1/frameworks/v2/:id/activations`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.activation.manage` | Extracts `tenantId` strictly from JWT `req.tenantContext.tenantId` (ignores headers); enforces activation gate |
| **`GET /api/v1/frameworks/v2/activations/:activationId`** | **S1 (`IMPLEMENTED`)** | `authenticateTenant` + `frameworks.activation.read` | Cross-tenant IDs return exact same `404 { code: 'NOT_FOUND' }` as missing IDs |
| *(Proposed Sprints 2–6)* `/v2/controls`, `/v2/mappings`, `/v2/applicability`, `/v2/assessments`, `/v2/versions` | **S2–S6 (`PROPOSED`)** | Role-segregated approvals (`approve !== author/submitter/requester`) | Blocked on Sprint 2–6 authorizations & `CF-DEC-07` |

---

## 2. Standard Security & Consistency Controls

1. **Tenant Isolation:** Sprint 1 `/v2/*` routes ignore `x-tenant-id` / `query.tenantId` completely (`resolveV2Context` reads `req.tenantContext.tenantId` verified via HMAC-SHA256 JWT `authenticateTenant`).
2. **Error Envelope:** `{ success: false, code: '<MACHINE_CODE>', error: '<Message>' }` (`401 UNAUTHENTICATED`, `403 PERMISSION_DENIED` / `LICENCE_BLOCKED` / `SEPARATION_OF_DUTIES_VIOLATION`, `404 NOT_FOUND`, `409 IDEMPOTENCY_CONFLICT`, `422 INVALID_SOURCE_PROVENANCE`, `503 PROPOSED_SCHEMA_NOT_MOUNTED`).
3. **RBAC Fallback Notice:** Until `AIG-DEC-007` fixes `server/rbac/permissions.ts:636-637`, `/v2/*` fail closed inside `requirePhase1Permission` for any unrecognized role, while legacy routes remain exposed under shared platform risk.
