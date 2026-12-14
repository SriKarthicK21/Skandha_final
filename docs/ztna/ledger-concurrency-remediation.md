# Ledger Concurrency Remediation: finding Z7P-F-11 (P1, release blocking)

- **Programme:** ZTNA Item 7 (Decision Intelligence).
- **Directive:** Production Assurance v2.
- **Status:** **FIXED_NOT_FULLY_VERIFIED / BLOCKED_BY_EXTERNAL_OWNERSHIP.** The fix is verified LOCAL on disposable databases. It takes effect only when the platform audit-service patch (§5.2) is applied by its owner; without that patch the Item 7 code runs its legacy path and the defect remains.
- **Independence:** AI_EXECUTOR_SELF_REVIEW – NOT_INDEPENDENT_CERTIFICATION.
- **Engine scope:** SQLite (WAL, `synchronous=NORMAL`, `busy_timeout=5000`), driver `node:sqlite` (EXPERIMENTAL) on Node v26.13.0, single host, several OS processes sharing one database file. The better-sqlite3 native module did not load on this runtime (ABI mismatch), and ADR-007 requires better-sqlite3 for production. **No result here is evidence for better-sqlite3, for another engine or for multi-host deployment.**

## 1. Reproduction (red; scratch L6 = HEAD `eaa2b34` + ZTNA port + Item 7 + earlier delta)

**Harness:** `evidence/production-assurance/race2/` (seed, worker, check, run scripts).

- Each repetition uses a fresh disposable database, 400 pending decisions, a second tenant for cross-tenant checks, and workers released together by a start signal.
- Invariants are checked by SQL after each run.

| Scenario | Repetitions | Duplicated logical keys | Orphan ledger entries | Rows / decisions | Chain |
|:--|:-:|:--|:--|:--|:--|
| Explain, 2 processes | 3 | 32, 35, 32 | 32, 35, 32 | 400/400 | valid |
| Explain, 4 processes | 3 | 33, 53, 49 | 36, 56, 54 | 400/400 | valid |
| Replay, 4 processes, 5 shared keys | 3 | 6–9 ledger entries for 5 rows | 1, 3, 4 | 5 rows | valid |
| Explain, 1 process, 4 concurrent sweeps | 2 | 0 | 0 | 400/400 | valid |
| Kill mid-sweep plus restart recovery | 6 | 18, 44, 53, 25, 13, 37 | same | 400/400 | valid |

**Observations:**

- The first report's counts (400 decisions, 400 explanations, 435 ledger entries, 35 duplicates; Z7P_02 §4.3) were reproduced in kind.
- In the replay scenario, losing callers also received a raw `ERR_SQLITE_ERROR` (unique constraint) instead of an idempotent response.
- In-process concurrency is not affected: the synchronous driver serialises the sweeps on the event loop.
- **Non-disposable databases:** NOT_VERIFIABLE by the executor (`data/skanda.sqlite` was never opened). The running dev server is a single sweeper, so cross-process duplicates there would need a second process with jobs on. If any exist, they are owner data: never delete, reconcile by logical key (§7).

## 2. Root cause (ROOT_CAUSE_CONFIRMED by inspection and execution)

1. `ZtnaDecisionExplanationService.buildAndStore` called `enterpriseAuditService.recordAuditLog(...)`, which commits a ledger record in its own transaction, **before** `insertExplanation`, which runs the idempotency check and insert in a second `BEGIN IMMEDIATE`. Two processes that both pass the cheap pre-check each commit a ledger record. Only one insert succeeds, so the loser's ledger record is an orphan duplicate.
2. `ZtnaDecisionReplayService.replay` had the same order: ledger first, then `insertReplay`, which a `UNIQUE (tenant_id, idempotency_key)` constraint rejects. The result was a duplicate ledger record plus a 500 to the caller.
3. **The ledger cannot be wrapped from outside.** `DurableAuditLedger.append` opens its own `BEGIN IMMEDIATE` on the shared connection, so a caller-side transaction cannot contain it. Worse, `recordAuditLog` catches the nested-transaction error and **falls back silently to a non-durable in-memory record** (`persisted: false`). This is Observation Z7P-F-16: an outer transaction would make the audit write silently non-durable.
4. **The chain itself never forked.** `append` reads the chain head inside its `BEGIN IMMEDIATE`, and every run verified. The defect is idempotency, not chain integrity.

**Areas investigated:**

| Area | Finding |
|:--|:--|
| Transaction boundaries, `BEGIN IMMEDIATE` | Causes 1–3 |
| Isolation | Serialised writers across processes (SQLite WAL) |
| Concurrent workers / multi-process | Reproduced |
| Idempotency key | Existed for rows (UNIQUE), absent for ledger entries |
| Unique constraints | Ledger has none on a logical key |
| Retries | Sweep re-attempts only decisions without a row |
| Crash recovery | The kill scenario reproduces duplicates after restart |
| Multi-instance | Same mechanism as multi-process on one host; multi-host not tested |

## 3. Design

**Chosen:** an atomic in-transaction hook in the platform audit service, used by Item 7.

`recordAuditLog(params, { inTransaction })` runs the caller's hook **inside the ledger's own write transaction on the same connection**, after the record and its hash are computed and before the record is inserted.

- Item 7's hook performs the idempotency check on the logical key and the row insert.
- If the key already exists, the hook throws a sentinel. The whole transaction, including the ledger record, rolls back, and the caller returns `ALREADY_BUILT` or the existing replay.
- In this mode, errors propagate; there is no silent in-memory fallback.
- SQLite serialises `BEGIN IMMEDIATE` writers across processes, so the loser observes the winner's committed row.

**Logical operation identity:**

- Explanation: `(tenant, decision, EXPLANATION_TEMPLATE_VERSION, BUILT)`, already enforced by `UNIQUE (tenant_id, decision_id, template_version, status)`.
- Replay: `(tenant, idempotency_key)`, already enforced by `UNIQUE (tenant_id, idempotency_key)`.

The ledger record and the row now commit or roll back together, and the row carries the ledger id and hash, as before.

**Transient lock errors** (`SQLITE_BUSY` or locked) during a build no longer write a permanent `FAILED` row. The decision stays pending and is retried by the next sweep.

| Alternative | Why not chosen (now) |
|:--|:--|
| Transactional outbox plus idempotent consumer | Needs a new table → Migration Owner allocation (none) |
| Unique index on the ledger's logical key | Schema change on a platform table (ADR-008) → Migration Owner plus ledger owner |
| Lease / compare-and-set claim (`PROCESSING`, owner, expiry) | Needs columns or state on `ztna_decision_explanations` (the `status` CHECK allows only BUILT/FAILED) → migration. Proposed in §6 to avoid duplicate *work*; duplicate *writes* are already prevented without it. |
| Re-implementing the ledger record format inside Item 7 and calling `DurableAuditLedger.append` directly | Duplicates the platform's private hashing and bypasses the audit service's ownership; rejected |
| In-memory mutex or file lock | Prohibited (§13.2) and not cross-process-safe on its own |
| "Ledger later, bind from ledger to row" | Leaves a crash window with a row and no ledger entry, and breaks the existing row→ledger binding |

## 4. Guarantees

**With the platform patch** (tested engine and topology only):

- **Effectively once** for each logical operation: exactly one ledger entry and one row per key, for any number of OS processes sharing one SQLite file on one host. This is not distributed exactly-once.
- **Crash safety:** a process killed mid-operation leaves either both the row and the ledger entry, or neither. Recovery (the next sweep) completes the remainder without duplicates.
- **Chain integrity:** the head is read and appended inside the same write transaction (unchanged platform behaviour); verified after every run.

**Without the platform patch** (delta applied alone): the legacy path is unchanged, and **the defect remains**. The regression test `ztna-decision-ledger-concurrency` fails by design, which makes the open state visible.

**Multi-host or another engine** (for example, PostgreSQL per AI Guardian's ADR-001, which is Proposed and not decided for ZTNA): would require the same transaction-scoped check-insert-append on that engine, or a unique constraint on the logical key. Not tested; not claimed.

**Duplicate work** (two processes building the same explanation, one aborting) still happens under contention. It is wasted CPU, not wrong data. A lease (§6) would remove it.

## 5. Changes

### 5.1 Item 7 delta (own files; in `evidence/production-assurance/Z7P_delta_L3_to_L7.patch`)

- **`server/services/ztna/decision/ZtnaDecisionAtomicAudit.ts` (new):**
  - `ALREADY_DONE` sentinel;
  - `supportsAtomicAudit()` (feature detection of the platform hook);
  - `isTransientDbError()`.
- **`server/repositories/ZtnaDecisionRepository.ts`:**
  - `insertExplanationInCurrentTransaction` (check plus insert, with no transaction control; `insertExplanation` now delegates to it);
  - `insertReplayIfAbsentInCurrentTransaction`.
- **`ZtnaDecisionExplanationService.ts`:** atomic path when supported; legacy path otherwise (documented as unsafe); transient-lock handling.
- **`ZtnaDecisionReplayService.ts`:** atomic path; a concurrent same-key caller receives the existing replay (`idempotentReplay: true`) instead of a 500.
- **`tests/ztna-decision-intelligence.test.ts`:** the fault-injection point in "Enforcement independence" now also covers the new insert method. The assertions are unchanged; this is Item 7's own test of the changed path.
- **New tests:**
  - `tests/ztna-decision-ledger-concurrency.test.ts` and `tests/ztna/ledgerConcurrencyChild.ts` (real child processes, readiness handshake, 4 processes × 400 decisions × 2 repetitions plus replays);
  - `tests/ztna-decision-adversarial.test.ts` (Phase 4).

### 5.2 Platform patch (isolated; **not applied**; owner decision required)

**File:** `evidence/production-assurance/PLATFORM_EnterpriseAuditService_inTransaction_hook.patch`, SHA-256 `8b4f1db7da4aaf08591206c539c9acf0cb0ec7df8b002250d2746cdb2e62c6c0`.

It touches only `server/services/EnterpriseAuditService.ts` (committed in HEAD; not modified by any team in the working tree; `git apply --check` is clean):

- an optional second parameter `opts.inTransaction` on `recordAuditLog`;
- `supportsInTransactionHook()`.

Existing callers are unaffected (the parameter is optional; the legacy branch is byte-identical). `DurableAuditLedger.ts` is unchanged.

**Owner:** the Invocation's "owner of the ledger service" field is blank. ADR-008 (durable ledger) is a ZTNA programme ADR, but the file is outside Item 7's change boundary. **BLOCKED_BY_EXTERNAL_OWNERSHIP** until an owner accepts the patch.

## 6. Migration plan (PROPOSAL; no Migration Owner allocation)

1. **`platform_audit_ledger.idempotency_key TEXT NULL` plus a partial unique index `(tenant_id, idempotency_key) WHERE idempotency_key IS NOT NULL`** (ledger owner). It gives database-enforced uniqueness independent of caller discipline, and is required for any engine without serialised writers.
2. **Explanation work lease:** a `ztna_decision_explanation_claims(tenant_id, decision_id, template_version, owner, lease_expires_at, PRIMARY KEY(tenant_id, decision_id, template_version))` table with compare-and-set claim (`INSERT … ON CONFLICT DO UPDATE … WHERE lease_expires_at < now`). Expired leases are reclaimed, and reprocessing first checks for the completed row.
3. **Rehearsal** on disposable databases at 100k decisions, with rollback scripts; numbers allocated by the Migration Owner through the governed runner. Until then: no schema.

## 7. Existing duplicates outside disposable databases

None verified (no access). If found: do not delete (append-only). Reconcile by logical key (`entityId` plus `newState.templateVersion` for explanations): the canonical entry is the one whose id equals the row's `ledger_record_id`, and the others are orphans. An annotation mechanism does not exist in the ledger. Owner decision.

## 8. Verification (green; scratch `wt_fix` = L7 plus the platform patch applied)

| Scenario | Repetitions | Duplicated keys | Orphan entries | Rows without ledger | Rows | Chain | Cross-tenant |
|:--|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Explain, 2 processes | 5 | 0 | 0 | 0 | 400 | valid | 0 |
| Explain, 4 processes | 5 | 0 | 0 | 0 | 400 | valid | 0 |
| Explain, 8 processes (lock contention, busy timeouts) | 3 | 0 | 0 | 0 | 400 | valid | 0 |
| Replay, 4 processes × 5 keys | 5 | — | 0 | — | 5 rows / 5 entries | valid | 0 |
| Replay, 8 processes × 5 keys | 3 | — | 0 | — | 5 / 5 | valid | 0 |
| In-process, 4 sweeps | 2 | 0 | 0 | 0 | 400 | valid | 0 |
| Kill mid-sweep (150–1050 ms) plus restart recovery | 6 (2 killed mid-run) | 0 | 0 | 0 | 400 | valid | 0 |
| Kill mid-sweep (50–400 ms) plus restart recovery | 8 (**8 killed mid-run**) | 0 | 0 | 0 | 400 | valid | 0 |

**Regression test `ztna-decision-ledger-concurrency`:**

| Variant | Result |
|:--|:--|
| Red (L7 without platform patch) | 2 of 5. Explanations: 26 and 32 duplicated keys (430 and 436 entries for 400). Replays: raw SQLite errors. |
| Green (with patch) | 5 of 5: 400 / 400 / 0 / 0 / 0 in both repetitions; replays 3 rows, 3 entries, no errors |

**Guard-test history (kept, not hidden):** the first two red attempts did not fail.

- In the first, children started staggered. Fixed with a readiness handshake.
- In the second, the parent's own post-record hooks built every explanation before the race. Fixed by keeping the stub until the children finished, plus an explicit "all pending" precondition.

**Startup observation (Z7P-F-17, P3, platform):** in one 8-process replay repetition, a worker crashed at startup. `sqliteManager` executes `PRAGMA journal_mode = WAL` **before** `PRAGMA busy_timeout`, so opening a database while another process holds the lock fails immediately with "database is locked" (errcode 261). The invariants still held. Fix (owner `sqliteManager`): set `busy_timeout` first.

**Not exercised:** simulated I/O failure (no fault-injection facility in the driver without new dependencies) and a database file deleted mid-run. Lock contention and busy timeouts were exercised by 8 processes.

## 9. Risk register update

| ID | Sev. | Status | Owner | Release impact |
|:--|:-:|:--|:--|:--|
| Z7P-F-11 (ledger duplication, explanations) | P1 | FIXED_NOT_FULLY_VERIFIED / BLOCKED_BY_EXTERNAL_OWNERSHIP | Item 7 (done) plus audit-service owner (apply §5.2) | Blocking until §5.2 is applied and re-verified in the target environment |
| Z7P-F-11b (replay duplication plus 500 on concurrent same key) | P1 | as above | as above | Blocking |
| Z7P-F-16 (silent non-durable fallback when appended inside an outer transaction) | P2 | REPRODUCED by inspection | Audit-service owner | Not blocking alone; the atomic mode in §5.2 removes it for Item 7 |
| Z7P-F-17 (`journal_mode` before `busy_timeout`) | P3 | REPRODUCED | `sqliteManager` owner | — |
| Engine scope (`node:sqlite` EXPERIMENTAL; ADR-007 requires better-sqlite3) | External dependency | — | Platform / runtime owner | All concurrency evidence must be re-run on the production driver and runtime |
