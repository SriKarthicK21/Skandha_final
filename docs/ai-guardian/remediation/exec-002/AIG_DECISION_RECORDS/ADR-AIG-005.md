# ADR-AIG-005: Privacy-First Pseudonym Vault, Cohort Floor & Dual-Approved Break-Glass Workflow

| Control Field | Value |
|---|---|
| **Document ID** | `ADR-AIG-005` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:14:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Release / Finding** | `R0 Plan -> R1 P0-04 (AIG-FND-008)` |
| **Status** | `PROPOSED (Awaiting PRQ-06 DPO Privacy Sign-Off)` |

## 1. Context (`[FACT]`)
- `deviceRoutes.ts` (`GET /`, `GET /:id`, `POST /enroll/initiate`, `/suspend`, `/reinstate`, `/revoke`) has zero RBAC `requirePermission()` middleware and never enforces `ActivationLockGuard` for `EMPLOYEE_MONITORING`, exposing employee `user_id` attribution and fleet revocation to any logged-in tenant user (`AIG-FND-008`).

## 2. Decision (`[RECOMMENDATION]`)
1. **Least-Privilege Device RBAC:** Add explicit permission keys (following `server/rbac/permissions.ts` convention, e.g., `admin.aig_devices.read`, `admin.aig_devices.enroll`, `admin.aig_devices.manage`) guarded server-side on every endpoint and service method in `deviceRoutes.ts` + `activationLock.ts`.
2. **Pseudonymous Default Attribution:** Telemetry tables and standard device/analytics APIs store and return keyed `actor_pseudonym` (`HMAC-SHA-256(tenant_salt_id, user_id)` with rotated KMS salt), **never** raw `user_id` or employee email. Reporting views enforce minimum cohort size (`K >= 5`, final value confirmed under `PRQ-06`).
3. **Purpose-Bound Break-Glass Workflow:** Any resolution of `actor_pseudonym -> user_id` requires (a) `EMPLOYEE_MONITORING` gate active in PG `aig_activation_gates`, (b) valid incident ticket justification, (c) maker-checker approval via `src/services/canonical/WorkflowService.ts` where requester (SecOps/CISO) cannot be approver (Privacy Officer/DPO), (d) bounded TTL (e.g., `4h` auto-expiry), and (e) immutable `DurableAuditLedger` WORM entry.
