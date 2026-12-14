# ADR-008 — Durable, append-only platform audit ledger

- **Status:** Accepted (CTO decision, 2026-11-12) — closes ZTNA-018 and acceptance criterion C15
- **Context:** `EnterpriseAuditService` kept audit records in a process-memory array (lost on restart). Its hash chain covered metadata only, so changes to `previousState` / `newState` were undetectable.

## Decision

- New table `platform_audit_ledger` (`server/services/audit/DurableAuditLedger.ts`):
  - **append-only** — `BEFORE UPDATE` and `BEFORE DELETE` triggers abort any modification;
  - **hash-chained** — the chain head is read inside the same `BEGIN IMMEDIATE` transaction that inserts the record, so concurrent processes on one database cannot fork the chain;
  - **payload-bound** — `payloadDigest` (SHA-256 over previous/new state, actor IP, request and correlation IDs) is part of the hashed body and is **recomputed** on verification.
- `EnterpriseAuditService` keeps its public API. The ledger is **injected at server start-up** (`server/services/audit/registerDurableAudit.ts`, imported first by `server.ts`) so the service module stays free of database imports — several browser bundles import it.
- `getAuditLogs` and `verifyAuditChainIntegrity` read from the ledger when registered; `health()` reports `durable`, record count and write failures. If a durable append fails, the record is kept in memory, flagged `persisted: false`, counted, and `health().durable` becomes false (ZTNA then refuses production writes — ADR-007).

## Evidence

`tests/platform-audit-ledger.test.ts` (5 tests, both drivers): on-disk persistence read through an independent connection; UPDATE/DELETE rejected by the database; full-chain verification; tampering with a stored payload (after dropping the trigger) is detected; tenant-scoped, newest-first reads.

## Limits

- An attacker with file-system write access can drop the triggers and rewrite the whole chain consistently. External anchoring (periodic export of the chain head to WORM/object-lock storage) is a follow-up (not required for the pilot).
- Records written before `registerDurableAudit` runs (module initialisation in `server.ts`) stay in memory only.
