# SKANDA ENTERPRISE GRC — DATABASE SCHEMA PROPOSAL (`PROPOSED_SCHEMA`)

**Document ID:** `SKD-CF-P1-006`  
**DDL Artifacts (Strictly Outside `server/db/migrations/` Until `CF-DEC-07`):**  
- Forward Proposal: [`cf_phase1_proposed_schema.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/db/proposals/cf_phase1_proposed_schema.sql)  
- Rollback Proposal: [`cf_phase1_proposed_schema.rollback.sql`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/db/proposals/cf_phase1_proposed_schema.rollback.sql)

---

## 1. Entity Groups & Constraints (`SQLite 3, PRAGMA foreign_keys = ON`)

1. **Global Authoritative Tables (`Read-Only to Tenants`):**
   - `ufe_frameworks` (`PK id`, `UNIQUE framework_code`, indexed `(release_lifecycle, licence_status, framework_code)`)
   - `ufe_framework_versions` (`PK id`, `FK framework_id`, `UNIQUE(framework_id, version_tag)`, append-only triggers `trg_ufe_fv_published_immutable_upd` & `trg_ufe_fv_prevent_delete`)
   - `ufe_regulatory_sources` (`PK id`, `FK framework_version_id`, validated SHA-256 lock trigger `trg_ufe_src_validated_immutable`)
   - `ufe_requirements` (`PK id`, `FK framework_version_id`, self-FK `parent_requirement_id`, `superseded_by_id`, `UNIQUE(framework_version_id, requirement_code)`, `trg_ufe_req_prevent_delete`, `trg_ufe_req_history_on_update`) + append-only `ufe_requirement_history`
   - `ufe_release_gate_approvals` (`PK id`, `UNIQUE(framework_id, role_slot)`, SoD trigger `trg_ufe_release_sod_enforce`)
2. **Tenant-Owned Tables (`Composite (tenant_id, id)` Keys & Cross-Tenant Triggers):**
   - `ufe_tenant_framework_activations` (`PRIMARY KEY (tenant_id, id)`, `UNIQUE (tenant_id, framework_id)`, `tenant_id CHECK (length(trim(tenant_id)) > 0)`)
   - `ufe_tenant_requirement_annotations` (`PRIMARY KEY (tenant_id, id)`, composite `FOREIGN KEY (tenant_id, activation_id) REFERENCES ufe_tenant_framework_activations(tenant_id, id) ON DELETE CASCADE`, triggers `trg_ufe_annot_cross_tenant_ins` & `trg_ufe_annot_cross_tenant_upd`)
3. **Reliability & Tamper-Evident Infrastructure:**
   - `ufe_idempotency_keys` (`PRIMARY KEY (tenant_id, idempotency_key, route_key)`)
   - `ufe_domain_outbox` (`PK event_id`, indexed `(published_at, occurred_at)`, triggers `trg_ufe_outbox_immutable_upd` & `trg_ufe_outbox_immutable_del`)
   - `ufe_audit_log` (`PK audit_id`, indexed `(tenant_id, recorded_at)`, strict append-only `UPDATE`/`DELETE` abort triggers)

---

## 2. Sprint 2–8 Forward Schema Extensions (`Design Delta`)

Upon Sprint 2–6 authorization and `CF-DEC-07` allocation, extending without altering Sprint 1 PKs/FKs:
- **Sprint 2:** `ufe_organizational_controls(tenant_id, id)` + composite FKs to UCME canonical controls (`cm_common_control_objectives`).
- **Sprint 3:** `ufe_tenant_mapping_overlays(tenant_id, id)` isolated per `tenant_id`.
- **Sprint 4:** `ufe_applicability_decisions(tenant_id, id)` with approver-separation trigger (`approver_id <> requester_id`).
- **Sprint 5:** `ufe_assessments(tenant_id, id)` & `ufe_assessment_responses(tenant_id, id)` bound to immutable `framework_version_id`, plus `ufe_evidence_links` composite FK checking tenant match and active/non-expired status.

---

## 3. Rehearsal & DB-Level Security Proof (`VERIFIED_BY_EXECUTION`)

Executed in `phase-1-sprint-1-foundation.test.ts` on a fresh disposable SQLite database:
- Cross-tenant annotation insertion (`tenant-p1-beta` linking to `tenant-p1-alpha`'s `act-alpha-1`) aborted directly by SQLite (`CROSS_TENANT_REFERENCE_BLOCKED` / `FOREIGN KEY constraint failed`).
- Mutation/deletion on `ufe_audit_log`, `ufe_domain_outbox`, and `ufe_requirement_history` aborted by triggers (`TAMPER_EVIDENT_VIOLATION`).
- Full rollback execution (`cf_phase1_proposed_schema.rollback.sql`) left `0` residual `ufe_*` tables.
