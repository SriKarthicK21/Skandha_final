# PHASE 0.3 — DATABASE MIGRATION DECISION PACK (§6)

- **Committed `HEAD` Migrations (`server/db/migrations/`):** `001`–`012` (`12` SQL files, `0` collisions)
- **Real Working Tree Untracked Migrations:** `013`–`016` (`4` SQL files + rollbacks in `server/db/migrations/rollback/`)
- **Authoritative SQLite (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (never opened; applied migration history = **`NOT_VERIFIABLE`**)

---

## 1. Verified Schema Runner & Integrity Gaps

Inspection of [sqliteManager.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/db/sqliteManager.ts#L169-L176):
1. `SqliteManager.runMigrations()` executes hardcoded inline DDL in TypeScript (`CREATE TABLE IF NOT EXISTS ...`) and records `schema_migrations(version TEXT PRIMARY KEY, applied_at TEXT NOT NULL)` — **no SHA-256 `checksum` column exists** to detect post-apply migration drift!
2. Separate `.sql` migration scripts (`001`–`012` in `HEAD`, `001`–`016` in WT) target relational/PostgreSQL schema deployment and are **not** checksummed or unified inside `SqliteManager.runMigrations()`.
3. Under `auto` driver mode without compatible native `better-sqlite3` and on older Node without `node:sqlite`, `sqliteManager.ts:64-81` falls back to `FallbackDatabaseSync` (silently discarding writes unless callers check `isSqliteBackendAvailable()`).

---

## 2. Active Cross-Programme Prefix Collisions Verified (`checkMigrationAllocation.cjs`)

| Colliding Prefix | Files Detected on Disk | Conflicting Claimants |
|---|---|---|
| **`017`** | `docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql`<br>`docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql` | **PPG_003** vs **Skanda Onboarding** |
| **`018`** | `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`<br>`docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql` | **AI Guardian** vs **Skanda Onboarding** |

Uncolliding proposals (`019`–`021` in `docs/ai-guardian/proposed-migrations/`): `019_ztna_webhook_credentials.sql`, `020_ai_guardian_device_enrollment_registry.sql`, `021_ai_guardian_telemetry_policy_sync.sql`.

---

## 3. Recommended Authoritative Allocation Table (Awaits DB Owner Approval `CF-DEC-07`)

| Identifier | Designated Programme | Artifact | Rollback / Recovery Requirement |
|---|---|---|---|
| `001–016` | Platform Foundation + UCME | Existing base/control-mapping SQL files | Immutable once applied; `013–016` rollback companions present |
| `017` | Policy & Procedure Governance (`PPG_003`) | `017_policy_procedure_relationships.sql` | Companion `rollback_017_policy_procedure_relationships.sql` verified |
| `018` | Skanda Onboarding | Relocate `017_tenant_onboarding_foundation.sql` -> `018` | Author forward-fix / rollback script |
| `019` | Skanda Onboarding | Relocate `018_enterprise_questionnaire_engine.sql` -> `019` | Update companion rollback ref from `018` -> `019` |
| `020` | ZTNA / AI Guardian Creds | Relocate `019_ztna_webhook_credentials.sql` -> `020` | Companion `020` down script |
| `021` | AI Guardian | Relocate `018_ai_guardian_security_foundation.sql` -> `021` | Companion `021` rollback script |
| `022` | AI Guardian | Relocate `020_ai_guardian_device_enrollment_registry.sql` -> `022` | Companion `022` rollback script |
| `023` | AI Guardian | Relocate `021_ai_guardian_telemetry_policy_sync.sql` -> `023` | Companion `023` rollback script |
| `024` | ZTNA Item 7 | Audit ledger / webhook replay DDL (if SQL-backed) | Mandatory forward-recovery + backup snapshot before apply |
| `025+` | Compliance Framework Engine | Reserved for future Sprints 1–4 (`HIPAA`, `NIST`, `PCI`, `CIS`) | Zero migrations authored in Phase 0.3 |

---

## 4. Mandatory Controls Before Running Any Future Migration

1. Owner executes read-only `SELECT * FROM schema_migrations ORDER BY 1;` and `AuthoritativeFrameworkRegistry.getReadOnlyActivationAuditQuerySpec()` against `data/skanda.sqlite`.
2. Add `checksum_sha256` & `applied_by` validation in the migration runner to enforce immutable applied history.
3. Require automated CI gate `node scripts/checkMigrationAllocation.cjs` (`CI Owner` authorization required to wire workflow).
4. Require verified filesystem/database backup snapshot before any maintenance window migration.
