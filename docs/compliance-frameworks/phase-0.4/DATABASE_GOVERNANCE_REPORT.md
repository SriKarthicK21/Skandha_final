# SKANDA ENTERPRISE GRC — DATABASE GOVERNANCE REPORT

**Document ID:** `SKD-CF-P04-009`  
**Authoritative Database (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (**UNTOUCHED**)  
**Allocation Decision (`CF-DEC-07`):** `PENDING_HUMAN_DECISION`

---

## 1. Migration Allocation State (`HEAD` vs Real Working Tree)

| Scope Inspected | Live Count | Highest Prefix | Proposed Count | Collisions Detected | Tool Exit |
| :--- | :---: | :---: | :---: | :--- | :---: |
| **`scratch/cf-phase-0-2-integration/` (`HEAD`)** | `12` (`001`–`012`) | `012` | `0` | `0` (`strictSequence: true`, `duplicateStemsCount: 0`, `sequenceErrorsCount: 0`) | **`0`** |
| **Real WT `server/db/migrations/` vs `docs/`** | `16` (`001`–`016`; `013`–`016` untracked) | `016` | `7` | **`2` (`017` & `018` collision clusters)** | **`1`** |

### Verified Collisions on Real Working Tree + Docs (`checkMigrationAllocation.cjs`)
1. **`017` Collision:**
   - `docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql`
   - `docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql`
2. **`018` Collision:**
   - `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`
   - `docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql`

---

## 2. Upgraded Migration Governance Tooling (`scripts/checkMigrationAllocation.cjs`)

Phase 0.4 upgraded `scratch/cf-phase-0-2-integration/scripts/checkMigrationAllocation.cjs` (`UNIT-01` evolution, zero external packages) to enforce:
1. Numeric prefix collision detection across live + proposed SQL directories.
2. Duplicate SQL stem detection (`byStem`, flagging e.g. `001_init.sql` and `002_init.sql`).
3. Sequential dependency ordering validation via `--strict-sequence` and SQL header `-- DEPENDS_ON: NNN` annotations (preventing forward/missing dependencies).
4. Immutable SHA-256 manifest generation (`--write-manifest=<path>`) and drift verification (`--checksum-manifest=<path>`, detecting modified, missing, or untracked migrations).
5. Verification on synthetic negative fixtures inside `phase-0-4-capability-and-gates.test.ts` proves non-zero exit when duplicate stems, out-of-order `DEPENDS_ON`, or checksum drift are introduced.

---

## 3. Unnumbered Schema Checksum Tracking Proposal (`CF-DEC-07` Respect)

Because `schema_migrations(version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)` (`SqliteManager.ts`) lacks a SHA-256 verification column, Phase 0.4 authors **`docs/compliance-frameworks/phase-0.4/proposals/UNNUMBERED_migration_checksum_tracking.sql`** without a `NNN_` allocation prefix:
- Defines `schema_migration_checksums` referencing `schema_migrations(version)` (`sha256_expected`, `sha256_applied`, `node_runtime`, `status`).
- Includes verification query and rollback DDL (`DROP INDEX` / `DROP TABLE`).
- Remains unapplied and unnumbered pending `CF-DEC-07` allocation by the Database Architecture Owner.
