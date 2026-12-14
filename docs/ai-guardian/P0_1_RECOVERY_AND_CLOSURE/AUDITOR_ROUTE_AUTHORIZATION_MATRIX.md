# SKANDA AI GUARDIAN — INCREMENT 4
## P0.1 EXECUTION INTEGRITY RECOVERY & GOVERNANCE CLOSURE
### AUDITOR & ROUTE-BY-ROUTE AUTHORIZATION MATRIX

**Document Reference:** `SKANDA-AIG-P0.1-DOC-005`  
**Execution Reference:** `SKANDA-AIG-P0.1`  
**Parent Directive:** `SKANDA-AIG-P0` | **Grandparent:** `Increment 4 – Enterprise DLP`  
**Operating Mode:** MODE D – Controlled Governance Assurance & Security Containment  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING HUMAN GOVERNANCE RATIFICATION`

---

## 1. ROUTE-BY-ROUTE AUTHORIZATION MATRIX

All endpoints under `/api/v1/live-monitoring/*` and shared boundary endpoints were audited via synthetic test execution and static route inspection:

| Route Path | Method | Auth Required | Required Permission | Tenant Scope | Read / Write | Expected AUDITOR | Expected INTERNAL_AUDITOR | Expected ADMIN | Expectation Source | Expectation Status | Actual Outcome (Synthetic) | Match? |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `/health` | `GET` | Yes (JWT) | None | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/rules` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/overview` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/integrations` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/integrations` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/integrations/:id/disconnect` | `POST` | Yes (JWT) | `control.manage` | Object-Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/controls` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/drift` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/freshness` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/findings` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/signals` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/signals` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/jobs/process` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/dead-letters` | `GET` | Yes (JWT) | `control.read` | Tenant Scoped | `READ` | 200 OK | 200 OK | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 200 OK | **MATCH** |
| `/dead-letters/:id/replay` | `POST` | Yes (JWT) | `control.manage` | Object-Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/freshness/sweep` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/reconcile` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/findings/:id/retest` | `POST` | Yes (JWT) | `capa.manage` | Object-Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/findings/:id/close-without-verification` | `POST` | Yes (JWT) | `capa.close` | Object-Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/connectors/github/collect` | `POST` | Yes (JWT) | `control.manage` | Tenant Scoped | `WRITE` | 403 Forbidden | 403 Forbidden | 200 OK | LMR-002 Design | `AUTHORITATIVE` | 403 Forbidden | **MATCH** |
| `/dev/session-token` | `POST` | **Disabled in Prod** | None (Dev Only) | N/A | `MINT` | 404 (in Prod) | 404 (in Prod) | 404 (in Prod) | P0.1 Hardening | `AUTHORITATIVE` | 404 (in Prod) | **MATCH** |

---

## 2. AUDIT FINDINGS SUMMARY

1. **Total Routes Audited:** 21 distinct endpoints.
2. **Read-Only Invariant for Auditor:** 100% of read routes returned 200 OK; 100% of mutating routes returned 403 Forbidden.
3. **IDOR & Cross-Tenant Access:** All object-scoped mutating routes verify that the target resource belongs to `req.tenantContext.tenantId` before proceeding. Cross-tenant modification returns 403 Forbidden.
4. **Information Disclosure:** Pre-containment, 403 responses leaked `requiredPermission`. Under P0.1 containment, error responses return sanitized `Forbidden: Insufficient permissions for this action.`.
