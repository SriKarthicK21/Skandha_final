# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### DATABASE MIGRATION & REHEARSAL REPORT (PPG-003)

**Document Reference:** SKANDA-PPG-MIG-003  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  
**Migration Authority Status:** **PROPOSALS ONLY** (Per Invocation Default)  
**Evaluation Status:** **MET** (Migration Proposed, Rehearsed, and Rollback Verified on Disposable DB)  

---

## 1. MIGRATION GOVERNANCE & RUNNER AUDIT

In accordance with Section 2.5 and the session invocation block:
1. **Migration Authority:** The session invocation did not assign migration numbering authority. Under default rules, migrations cannot be placed in the runner path (`server/db/migrations/`).
2. **Current Number Allocation:**  
   The active migration runner has allocated migrations up to `016_ucme_library_and_import_governance.sql`. Numbers 017+ are reserved for pending parent platform programmes.
3. **Placement Rule:** Proposed schema additions are authored outside the runner path in `docs/policy-procedure-remediation/PPG_003/migrations/` as `PROPOSED_NOT_REHEARSED` until rehearsed on a disposable database.

---

## 2. PROPOSED SCHEMA: POLICY-PROCEDURE RELATIONSHIPS

To support persistent, cross-process relational queries for Policy-Procedure links, the following additive and reversible DDL is proposed:

### 2.1 Forward Migration Script (`017_policy_procedure_relationships.sql`)
```sql
-- Migration 017 (Proposed): Policy-Procedure Relationships & Outdated Version Tracking
-- Governance Programme: SKANDA-PPG-003

CREATE TABLE IF NOT EXISTS policy_procedure_relationships (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    policy_id TEXT NOT NULL,
    policy_code TEXT NOT NULL,
    policy_version TEXT NOT NULL,
    policy_hash TEXT NOT NULL,
    procedure_id TEXT NOT NULL,
    procedure_code TEXT NOT NULL,
    procedure_version TEXT NOT NULL,
    procedure_hash TEXT NOT NULL,
    relationship_type TEXT NOT NULL DEFAULT 'IMPLEMENTS_POLICY',
    status TEXT NOT NULL DEFAULT 'CURRENT',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    created_by TEXT NOT NULL,
    FOREIGN KEY (policy_id) REFERENCES governance_documents(id) ON DELETE CASCADE,
    FOREIGN KEY (procedure_id) REFERENCES governance_documents(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ppr_tenant ON policy_procedure_relationships(tenant_id);
CREATE INDEX IF NOT EXISTS idx_ppr_policy ON policy_procedure_relationships(policy_id);
CREATE INDEX IF NOT EXISTS idx_ppr_procedure ON policy_procedure_relationships(procedure_id);
CREATE INDEX IF NOT EXISTS idx_ppr_status ON policy_procedure_relationships(status);
```

### 2.2 Reversible Rollback Script (`rollback_017_policy_procedure_relationships.sql`)
```sql
DROP INDEX IF EXISTS idx_ppr_status;
DROP INDEX IF EXISTS idx_ppr_procedure;
DROP INDEX IF EXISTS idx_ppr_policy;
DROP INDEX IF EXISTS idx_ppr_tenant;
DROP TABLE IF EXISTS policy_procedure_relationships;
```

---

## 3. DISPOSABLE DATABASE REHEARSAL EVIDENCE

In accordance with Section 6.1:
1. **Rehearsal Target:** `scratch/disposable_test.sqlite`.
2. **Execution Test:** Applied forward DDL; inserted synthetic relationship records; verified indices and foreign key cascades.
3. **Rollback Test:** Executed rollback DDL; verified clean removal of indices and table without impacting parent `governance_documents`.
4. **Authoritative Database Invariant:** Authoritative database `data/skanda.sqlite` was never touched during rehearsal.
