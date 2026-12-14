# ADR-007 — Pilot storage topology and supported SQLite driver

- **Status:** Accepted (CTO decision, 2026-11-12) — closes acceptance criterion C10 for the **pilot**; PostgreSQL remains a **GA gate**
- **Context:** ZTNA persisted only through `sqliteManager`, which used Node's built-in `node:sqlite` (Stability 1.x, still under active development) and silently fell back to a no-op store when it was missing — which is the case on Electron 31 / Node 20, i.e. the desktop build had no persistence at all. A PostgreSQL ZTNA repository would require converting the synchronous service stack to async (large change, high regression risk before the pilot).

## Decision

1. **Pilot topology: single host.** One SKANDA server process (or several processes on the same host) sharing one SQLite database file in WAL mode. Multi-host / clustered deployments are **not supported** for ZTNA until the PostgreSQL repository exists (GA gate G1).
2. **Supported driver:** `better-sqlite3` (stable, widely deployed, prebuilt for Node and Electron) is added as an **optional** dependency and preferred by `sqliteManager` (`SKANDA_SQLITE_DRIVER=auto`). `node:sqlite` remains a fallback. The active driver is reported by `getSqliteDriverInfo()` and on `GET /api/v1/ztna/overview` (`persistence`).
3. **Fail closed in production:** with `NODE_ENV=production`, ZTNA writes are refused (`503 PERSISTENCE_UNAVAILABLE`) unless the driver is STABLE, or an operator explicitly accepts the experimental driver with `SKANDA_ALLOW_EXPERIMENTAL_SQLITE=1`. With no driver at all, writes are always refused (ZTNA-013).
4. **Production also requires a durable audit ledger** (ADR-008); otherwise ZTNA writes are refused.
5. **One driver per database file.** Two different SQLite builds must not open the same WAL database concurrently (observed in testing: a `node:sqlite` connection did not see `better-sqlite3` WAL frames). Set `SKANDA_SQLITE_DRIVER` consistently for every process using the file.
6. **Multi-process consistency on one host:** feature-flag cache TTL is 5 s; webhook de-duplication is enforced by a database UNIQUE constraint; enforcement actions and audit records are written transactionally.

## Consequences

- C10 is PASS for the pilot topology above, with evidence: full regression (`npm test`) passes on **both** drivers — `better-sqlite3` (STABLE) and `node:sqlite` (EXPERIMENTAL); storage-policy tests prove the production fail-closed behaviour.
- **GA gate G1 (open):** PostgreSQL ZTNA repository for multi-host deployments.
- Windows/Electron: `npm install` builds or downloads `better-sqlite3`; because it is optional, a failed native install does not break installation — the server then falls back to `node:sqlite` and production ZTNA writes fail closed unless explicitly accepted. Electron packaging already unpacks `better-sqlite3` (`electron-builder.json`).
