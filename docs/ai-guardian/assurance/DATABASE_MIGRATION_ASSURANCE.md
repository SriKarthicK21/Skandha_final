# SKANDA ENTERPRISE AI GUARDIAN – DATABASE & MIGRATION ASSURANCE
## Proposed Migration Isolation, Runner Path Exclusion, Rehearsal Verification, and Rollback Safety

- **Directive Reference:** `SKANDA-AIG-EXT-INC3.1-001` (WS-10)
- **Programme:** SKANDA AI GUARDIAN (parent `SKANDA-AIG-FINAL-001`)
- **Phase:** Increment 3.1 Security Assurance & Hardening
- **Execution Timestamp:** `2026-11-20T05:40:00.000Z`
- **Independence Level:** `SAME_SESSION_AGENT` (Adversarial re-verification by implementer's lineage)

---

## 1. Migration Architecture & Discovery Runner Path Isolation

The Skanda enterprise platform executes database migrations via an automated runner inspecting `server/db/migrations/`:
- **Active Runner Discovery Path:** `server/db/migrations/*.sql` (Currently contains 001–017).
- **Proposed Migration Location:** `docs/ai-guardian/proposed-migrations/*.sql`
  - `020_ai_guardian_device_enrollment_registry.sql` (Increment 2)
  - `021_ai_guardian_telemetry_policy_sync.sql` (Increment 3)
  - Rollbacks in `docs/ai-guardian/proposed-migrations/rollback/`

### 1.1 Discovery Runner Path Proof
Static and code inspection confirms:
- The migration discovery glob (`server/db/migrations/*.sql`) strictly confines itself to `server/db/migrations/`.
- Files located under `docs/` are **completely invisible** to the runner.
- The authoritative database `data/skanda.sqlite` has **never** been mutated or migrated by proposed migrations 020 or 021.

---

## 2. Migration 021 Schema & Table Indexing

Proposed migration 021 introduces 5 additive tables:
1. `aig_telemetry_events`: High-throughput append-only event log.
   - Indexes: `idx_aig_tel_tenant_time`, `idx_aig_tel_device`, `idx_aig_tel_domain`, `idx_aig_tel_type`.
2. `aig_telemetry_deduplication`: Idempotency tracking cache.
   - Composite Primary Key: `(tenant_id, device_id, event_id)`.
   - Indexes: `idx_aig_tel_dedup_digest`, `idx_aig_tel_dedup_time`.
3. `aig_policy_packages`: Governed policy package repository.
   - Primary Key: `package_id`.
   - Indexes: `idx_aig_pol_tenant_status`, `idx_aig_pol_seq`, `idx_aig_pol_version`.
4. `aig_policy_trust_manifest`: Monotonic public key manifest registry.
   - Primary Key: `manifest_epoch`.
5. `aig_policy_acknowledgments`: Endpoint policy receipt log.
   - Primary Key: `id AUTOINCREMENT`.
   - Indexes: `idx_aig_pol_ack_device`, `idx_aig_pol_ack_pkg`.

---

## 3. Rehearsal and Rollback Verification (Disposable Database)

Rehearsals were executed on isolated in-memory and file-backed SQLite databases in `scratch/`:
- **Prerequisite Migration 020 Apply:** Succeeded (created 5 device registry tables).
- **Migration 021 Apply:** Succeeded (created all 5 telemetry and policy sync tables).
- **Schema Presence Guard:** Verified that `TelemetrySchemaPresenceGuard` and `PolicySchemaPresenceGuard` report `true` on migrated database, and `false` on unmigrated database.
- **Rollback Apply (`021_..._rollback.sql`):** Succeeded (cleanly dropped all 5 tables in reverse dependency order).
- **Post-Rollback Cleanliness:** Confirmed zero orphaned triggers or indexes remaining.
- **PostgreSQL RLS Status:** `NOT_VERIFIED` (Local environment is SQLite; cloud PostgreSQL RLS policies remain an owner action for production deployment).
