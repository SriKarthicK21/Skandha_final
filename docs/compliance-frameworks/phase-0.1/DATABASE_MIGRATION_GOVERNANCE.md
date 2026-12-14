# PHASE 0.1 — DATABASE MIGRATION GOVERNANCE & COLLISION RESOLUTION REGISTER

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Primary Finding Remediated:** `CF-F-06`
- **Authoritative DB Safety:** Zero reads, copies, queries, or migrations executed against `data/skanda.sqlite`.
- **CI Script Added (Isolated Worktree):** [checkMigrationAllocation.cjs](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/scripts/checkMigrationAllocation.cjs)

---

## 1. Existing Live SQL Migrations (`server/db/migrations/`)

16 migrations (`001` through `016`) are currently present in `server/db/migrations/`, with rollback companions (`013`–`016`) in `server/db/migrations/rollback/`. Running `node scripts/checkMigrationAllocation.cjs --live-only` returns `liveCount: 16`, `highestLivePrefix: "016"`, `collisionCount: 0`.

---

## 2. Observed Cross-Programme Proposed Collisions

Scanning both `server/db/migrations/` and all `docs/*/proposed-migrations/` / `docs/*/migrations/` with `node scripts/checkMigrationAllocation.cjs` detects **two active numbering collisions** (`exit 1`):

| Prefix | Colliding Files Discovered in Repo | Programmes in Collision |
|---|---|---|
| **`017`** | `docs/policy-procedure-remediation/PPG_003/migrations/017_policy_procedure_relationships.sql`<br>`docs/skanda-onboarding/proposed-migrations/017_tenant_onboarding_foundation.sql` | Policy Procedure Generation (`PPG_003`) vs. Skanda Onboarding |
| **`018`** | `docs/ai-guardian/proposed-migrations/018_ai_guardian_security_foundation.sql`<br>`docs/skanda-onboarding/proposed-migrations/018_enterprise_questionnaire_engine.sql` | AI Guardian vs. Skanda Onboarding |

Additional uncolliding proposed migrations observed under `docs/ai-guardian/proposed-migrations/`:
- `019_ztna_webhook_credentials.sql`
- `020_ai_guardian_device_enrollment_registry.sql`
- `021_ai_guardian_telemetry_policy_sync.sql`

*(Note: `docs/ztna/migrations/ztna_decision_intelligence_rollback.sql` exists without a numbered prefix, and ZTNA Item 7 ledger/webhook stores require formal sequential allocation if promoted.)*

---

## 3. Proposed Authoritative Allocation Table (Requires Programme Owner Ratification)

To eliminate collisions without breaking sequential order (`016` highest live):

| Proposed Number | Owning Programme | Target Artifact / Purpose | Required Change Request Action |
|---|---|---|---|
| `017` | Policy & Procedure Governance (`PPG_003`) | `017_policy_procedure_relationships.sql` | Retain `017` |
| `018` | Skanda Onboarding | Relocate `017_tenant_onboarding_foundation.sql` -> **`018`** | Change Request to Onboarding owner |
| `019` | Skanda Onboarding | Relocate `018_enterprise_questionnaire_engine.sql` -> **`019`** | Change Request to Onboarding owner |
| `020` | ZTNA / AI Guardian Shared Credential Store | Relocate `019_ztna_webhook_credentials.sql` -> **`020`** | Change Request to ZTNA & AI Guardian owners |
| `021` | AI Guardian | Relocate `018_ai_guardian_security_foundation.sql` -> **`021`** | Change Request to AI Guardian owner |
| `022` | AI Guardian | Relocate `020_ai_guardian_device_enrollment_registry.sql` -> **`022`** | Change Request to AI Guardian owner |
| `023` | AI Guardian | Relocate `021_ai_guardian_telemetry_policy_sync.sql` -> **`023`** | Change Request to AI Guardian owner |
| `024` | ZTNA Item 7 (Audit Ledger / Webhook Stores) | Consolidated ZTNA Item 7 DDL (if SQL-backed) | Change Request to ZTNA owner |
| **`025+`** | **Enterprise Compliance Framework Engine (Sprints 1–4)** | Registry persistence, provenance, HIPAA/NIST/PCI/CIS ingested structures (only upon authorized sprints) | Reserved; zero migrations created in Phase 0.1 |

---

## 4. Schema Naming & SQLite Safety Rules for Future Sprints

1. Every framework DDL table in Sprint 1+ MUST include explicit `tenant_id` (where tenant-scoped), foreign key constraints, and provenance (`source_hash`, `licence_status`, `release_lifecycle`).
2. Every forward migration MUST ship with an idempotent rollback script verified on a disposable SQLite copy before PR submission.
3. CI gate must run `node scripts/checkMigrationAllocation.cjs` across both live and proposed directories and fail any PR introducing duplicate numeric prefixes.
