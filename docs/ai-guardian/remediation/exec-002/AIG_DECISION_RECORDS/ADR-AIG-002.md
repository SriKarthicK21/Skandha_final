# ADR-AIG-002: Explicit PostgreSQL Dependency Injection, Migration Re-Numbering & FORCE RLS

| Control Field | Value |
|---|---|
| **Document ID** | `ADR-AIG-002` |
| **Programme ID** | `SKD-AIG-PROD-002` (`Execution ID: SKD-AIG-EXEC-002 v2.0`) |
| **Version** | `1.0` |
| **Date (IST)** | `2026-12-02T14:14:00+05:30` |
| **Workspace Base SHA** | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` |
| **Release / Finding** | `R0 Plan -> R1 P0-01 (AIG-FND-002)` |
| **Status** | `PROPOSED (Awaiting R0 Human Acceptance & PRQ-04 PostgreSQL Instance)` |

## 1. Context (`[FACT]`)
- `deviceRoutes.ts`, `telemetryRoutes.ts`, `policyRoutes.ts`, and `deviceAuthMiddleware.ts` currently read `(global as any).activeDatabase` (`never assigned` in `server.ts`).
- `SchemaPresenceGuard`s query `SELECT name FROM sqlite_master`.
- Proposed SQL files in `docs/ai-guardian/proposed-migrations/` (`018`–`021`) were never applied to any production/shared DB, contain SQLite-only syntax (`019`–`021`), comment out PostgreSQL RLS (`018:76`), and collide in numbering with `server/db/migrations/017_*` (`WT_ONLY`) and `docs/skanda-onboarding/proposed-migrations/017..018_*` (`evidence/r0/migration_sequence.json`).

## 2. Decision (`[RECOMMENDATION]`)
1. Inject explicit typed repository/transaction executor ports (`withTenantScope` on `PostgresConnectionManager`, matching `server/lib/tenantGuard.ts`) into AI Guardian services rather than assigning `global.activeDatabase`.
2. Enforce `NODE_ENV=production` hard-fail if SQLite/in-memory DB mode is active for AI Guardian.
3. Author clean, idempotent PostgreSQL migrations in `server/db/migrations/` (numbered dynamically after confirmed highest committed/WT sequence — coordinating with platform migration registry before `018+`) using `ENABLE ROW LEVEL SECURITY` + `FORCE ROW LEVEL SECURITY`, non-null `tenant_id` FKs, composite tenant indexes, and a non-owner/non-`BYPASSRLS` runtime application role (`skanda_app`). Missing `app.current_tenant_id` fails closed (`0 rows` / error).
4. Add missing `AND tenant_id = $tenantId` defense-in-depth predicates inside `PolicyService` state transition queries.
