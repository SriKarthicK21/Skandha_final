# ADR-001 — System of record and row-level security for AI Guardian data

| Field | Value |
|---|---|
| Status | **Proposed** |
| Date | 2026-11-13 |
| Decision owner | KarthicK |
| Implements | D1 (`00-decision-log.md`) |
| Supersedes | — |
| Affects | `05-data-model.md` §5; Gate 3b (RLS activation), Gate 3e (tables) |

## Context

AI Guardian will store prompt-derived metadata, policy decisions, enforcement results and reveal requests. Tenant isolation is the top priority in the Standing Rules, and Standing Rule 4 requires database-level isolation as a backstop to application-level filtering.

What exists:

- PostgreSQL RLS SQL is written for the earliest tables but **never activated**: `server/db/migrations/002_rls_policies.sql:1-45` defines `get_current_tenant_id()` and the policy shapes; no `SET LOCAL` exists in the codebase (finding G-02).
- A **working** RLS pattern does exist for the live-monitoring tables: `server/db/migrations/007_live_monitoring_pipeline.sql:17` records that tenant ids are *not* UUIDs, `:34-38` defines `get_current_tenant_id_text()`, and `:307-330` generates four policies per table (SELECT/INSERT/UPDATE/DELETE) requiring a non-null session tenant.
- The transaction scoping is implemented, not hypothetical: `server/repositories/LiveMonitoringRepository.ts:575-594` runs `BEGIN` → `set_config('app.current_tenant_id', $1, true)` → statements → `COMMIT`, with `assertTenantId()` at `:108-112`.
- The ZTNA repository (the reference for tenant-scoped application code) is SQLite-only: `server/repositories/ZtnaRepository.ts:4,18`. Its guard is discipline in code, not in the database.
- A PostgreSQL pool already exists: `server/lib/DbConnector.ts:14,402` (`new Pool(...)`); `pg` is already a dependency in `package.json`.

So there are two working patterns and one question: which is the system of record for AI Guardian?

## Options

### (a) PostgreSQL with RLS for all AI Guardian tables; SQLite only for local tests — **chosen**

Pros: database-enforced isolation (the strongest control the product can offer today); reuses 007's proven text-typed helper and the monitoring transaction pattern; `pg` is already present so no new dependency; makes the "two-tenant negative test" meaningful at two layers.

Cons: requires two repository implementations (PostgreSQL and SQLite) or a thin abstraction; test suites that currently run on SQLite cannot prove the isolation property; adds a live-PostgreSQL requirement to CI (Gate 3d).

### (b) SQLite in the ZTNA pattern now, PostgreSQL later

Pros: one code path today; matches ZTNA; fastest.

Cons: ships the exact gap that G-02 records. Every later migration carries the risk that application bugs leak data that a database could have protected. It also contradicts Standing Rule 4 for new tables.

## Decision

Adopt **(a)**.

1. Every `aig_` table is created in PostgreSQL with `tenant_id VARCHAR(96) NOT NULL`, composite indexes prefixed with `tenant_id`, tenant-safe composite foreign keys, and RLS `ENABLE` + `FORCE`.
2. RLS policies use `get_current_tenant_id_text()` (`007:34-38`) — **not** `get_current_tenant_id()` from `002:15-17`, which casts to `UUID` and would deny every row for ids like `tenant_skanda`.
3. `app.is_platform_admin` has no effect on `aig_` tables. No cross-tenant read path exists for prompt metadata.
4. Every statement runs inside the `withTenant` transaction shape already used by `LiveMonitoringRepository.ts:575-594`.
5. SQLite remains a local/test backend with an equivalent repository guard; it is explicitly **not** the system of record.
6. RLS activation is limited to `aig_` tables in Gate 3b. Existing tables are untouched in that gate (Standing Rule 13; the platform-wide rollout is a separate, approved change).

## Consequences

- Positive: cross-tenant leakage requires defeating both an application guard and the database; a two-tenant test can prove it at both layers; `aig_` becomes the template the rest of the platform can adopt later.
- Negative: two backends to maintain; the SQLite test mode cannot prove RLS, so a PostgreSQL suite is mandatory (`07-test-plan.md` §2.3) — and the existing `server/db/rlsTestRunner.ts` is a mock that must not be mistaken for that proof.
- Neutral: repository interfaces must not leak SQL dialect details.

## New dependencies

**None.** `pg` is already in `package.json` (MIT). No new library, service or account is introduced by this ADR.

## Verification

`07-test-plan.md` ISO-11…ISO-24b (per-table, both backends) and §2.3 (live PostgreSQL RLS assertions).
