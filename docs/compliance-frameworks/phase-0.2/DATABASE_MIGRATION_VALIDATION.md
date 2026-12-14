# PHASE 0.2 — DATABASE MIGRATION VALIDATION & GOVERNANCE REPORT (§11)

- **Authoritative SQLite (`data/skanda.sqlite`):** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (never opened, copied, or migrated)
- **Tooling Integration (`UNIT-01`):** `scripts/checkMigrationAllocation.cjs` = **`APPLIED_IN_INTEGRATION_WORKTREE`** (Class A; CI wiring & allocation approval deferred to CI & Migration Owners)

---

## 1. Applied State in Authoritative DB (`NOT_VERIFIABLE`)

Because the executor is prohibited from opening or querying `data/skanda.sqlite`, which migrations have executed in production/local state is **`NOT_VERIFIABLE`**.

### Owner-Run Read-Only Verification Query Specification
Run locally by authorized DB Owner (`sqlite3 -readonly data/skanda.sqlite`):
```sql
-- 1. List applied schema migrations and checksums (exact schema table name may vary per runner)
SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%migrat%';
SELECT * FROM schema_migrations ORDER BY 1;
```
Also run [AuthoritativeFrameworkRegistry.getReadOnlyActivationAuditQuerySpec()](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/AuthoritativeFrameworkRegistry.ts#L578-L594) to count any existing tenant rows referencing the four frameworks before deciding `CF-DEC-02`.

---

## 2. Structural Audit Across `HEAD` vs Real Working Tree

1. **On Raw `HEAD` (`scratch/cf-phase-0-2-integration/`):** `server/db/migrations/` contains **`12`** files (`001`–`012`), `0` collisions, `0` missing rollbacks (`checkMigrationAllocation.cjs --live-only` -> exit `0`).
2. **In Real Working Tree (`server/db/migrations/` + `docs/`):** `server/db/migrations/` contains **`16`** untracked/live files (`001`–`016`, with rollbacks `013`–`016`), and `docs/` contains **`7`** proposed SQL files exhibiting **`2` active collisions** detected cleanly by `checkMigrationAllocation.cjs` (exit `1`):
   - **Collision `017`:** `docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql` vs `docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql`
   - **Collision `018`:** `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql` vs `docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql`
3. **Additional Unallocated / Proposed Schemas:** `019_ztna_webhook_credentials.sql`, `020_ai_guardian_device_enrollment_registry.sql`, `021_ai_guardian_telemetry_policy_sync.sql`, plus ZTNA `ensureSchema()` runtime DDL & Item 7 ledger/idempotency schemas (`Z7P_00`).

---

## 3. Governance Rules & Deferred Ownership

- No migration numbers were reassigned and zero migrations were authored or executed by Phase 0.2.
- The Phase 0.1 sequential allocation proposal (`017` PPG, `018–019` Onboarding, `020` ZTNA/AI Credential, `021–023` AI Guardian, `024` ZTNA Item 7, `025+` Compliance Frameworks) awaits **Migration Owner** approval (`CF-DEC-07`); CI wiring awaits **CI Owner** authorization.
