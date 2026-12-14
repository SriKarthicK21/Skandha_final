# Control Mapping Engine — Iteration 3 Checkpoint (A-0, A-1, A-4, A-5)

| Field | Value |
|---|---|
| Date | 2026-11-16 |
| Branch | `feat/control-mapping-engine` — 6 commits on `ai-guardian/gate-3b` HEAD `0c54634` (+1 docs commit) |
| Working tree | Untouched. You remain on `ai-guardian/gate-3b`; the staged Gate 3b WS-2 work (9 files) is still staged and uncommitted |
| Registers | `SKANDA_Control_Mapping_Iteration0_Registers.xlsx` (updated in place: statuses, 3 new findings, score, decisions) |

## 1. Goal and outcome

Execute the four approved decisions. Both cross-tenant P0s on `/api/v1/tenants` are closed and regression-tested. The 009 RLS defect is closed by migration 014. Fabricated reviewer attestations are removed from the ISO 42001, MAS and catalogue crosswalks. Migration 013 adds the governed, versioned control-mapping schema, verified on PostgreSQL 16 including rollback. All of it sits on a dedicated branch. The live cross-framework engine is unchanged, so three P0s remain open (CM-P0-01/02/03).

## 2. Changes by commit

| Commit | Type | Issue IDs | Files |
|---|---|---|---|
| `9048b14` | fix(tenancy) | Cycle 1 P0-01..03 (dependency of A-0) | 10 routers, `server.ts` (auth-gate hunks only), `server/lib/apiAuthPolicy.ts`, `tests/tenant-isolation/api-auth-policy.test.ts`, `docs/skanda-transformation/**`, `package.json` |
| `d9c140b` | feat(control-mapping) | CM-P0-01 (partial), baseline | `server/services/controlMapping/*`, `tests/control-mapping/readiness-engine.test.ts`, `CrossFrameworkComplianceEngine.ts`, `docs/control-mapping/00–05`, registers |
| `73b6c09` | fix(tenancy) | **CM-P0-05, CM-P0-06** (A-0) | `server/apiV1Routes.ts`, `tests/tenant-isolation/tenant-records.test.ts` |
| `c65c564` | fix(control-mapping) | **CM-P1-12, CM-P1-14** (A-4) | 3 datasets, 2 type files, `ComplianceProgramEngine.ts`, 2 UI components, `tests/control-mapping/seeded-attestations.test.ts` |
| `722690c` | fix(db) | **CM-P0-04** | `server/db/migrations/014_fix_cross_framework_rls.sql` + rollback |
| `ef54873` | feat(db) | A-1; CM-P1-02/08/09, CM-P2-02 (partial) | `server/db/migrations/013_control_mapping_engine.sql` + rollback, `tests/control-mapping/migration-013.pg.test.ts` |

Not included, on purpose:

- The cycle-1 persistence-conflict guard in `server.ts`. It is built on the staged WS-2 `/api/persistence/save` change and must ship with WS-2.
- All staged WS-2 files.
- The deleted tracked files (README.md, electron-builder.json and others), which predate this work.

### A-0 behaviour

- **List tenants (`GET /tenants`):** a tenant user sees only their own tenant. A user with `platform.tenant.read` sees all tenants.
- **Read a tenant (`GET /tenants/:id`):** a request for another tenant returns **404**, not 403, so tenant IDs can't be enumerated. The attempt is logged as a `tenancy.cross_tenant_access` DENY event.
- **Update a tenant (`PUT /tenants/:id`):**
  - The caller must belong to that tenant and hold `admin.tenant_settings.manage`; platform administrators are exempt.
  - Only these fields can be changed: name, displayName, legalName, contactEmail, industry, industryType, country, customDepartments, selectedFrameworks and settings. Each is type-checked.
  - `isDemo`, `isActive` and `subscriptionTier` can be changed by platform administrators only.
  - A request containing any other field is rejected with 400, and the rejected fields are listed. Nothing is written.
- **Audit trail:** entries record the authenticated actor from the token.

### A-4 behaviour

- **Seeded rules:** the 17 unique crosswalk rules (12 MAS, 5 ISO 42001) now carry `humanVerified: false` and `validationStatus: SEEDED_PENDING_VALIDATION`, with no reviewer, date or confidence.
- **Catalogue edges:** the 11 edges are pending validation. The 9 that claimed `OFFICIAL_MAPPING` are now `SKANDA_INTERPRETATION`, because no publisher source is on record.
- **Consumers:** they report `confidence: null` instead of defaulting to 95% or 94%, and default to RELATED_OVERLAP and PARTIAL_SUPPORT instead of EXACT_EQUIVALENT and DIRECT_REUSE.
- **UI:** shows "Seeded — pending validation" instead of a green tick and "Verified by".
- **MAP-AI-05:** now cites `A.5.2`, which is the ID SKANDA's own 42001 list gives "AI system impact assessment process".

### A-1 schema (13 summary)

| Layer | Tables | Enforced in the database |
|---|---|---|
| Global library | `cm_content_provenance`, `cm_framework_versions`, `cm_requirements`, `cm_version_lineage`, `cm_common_control_objectives` | Licence basis per version. Activation is blocked unless the imported count equals the expected count. Requirements of an active version are frozen. No column exists for standard text |
| Mappings | `cm_requirement_mappings`, `cm_mapping_reviews` | Exactly one target, no self-mapping. Related, Dependent and N/A contribute no coverage. Partial needs a band of 25, 50 or 75 plus a residual gap before validation. Mappings are created as SEEDED or PROPOSED only. Allowed transitions are enforced. The validator must differ from the proposer and can't be an `ai:` identity. Validated rows are immutable. One live mapping per scope, source and target. Review history is append-only |
| Tenant scope | `cm_tenant_framework_selections`, `cm_applicability_decisions`, `cm_implementation_links`, `cm_assessments`, `cm_evidence_links`, `cm_residual_gaps` | N/A requires a justification of at least 20 characters, a different approver and a review date. One decision per tenant and requirement. The assessor can't be the implementation owner. References to another tenant's implementation or evidence are rejected |
| History | `cm_readiness_snapshots`, `cm_soa_versions`, `cm_audit_baselines`, `cm_audit_log` | Append-only. Readiness stays between 0 and the denominator, and is NULL when the denominator is 0. SoA approval needs two people. The audit log is a per-tenant SHA-256 chain with `cm_verify_audit_chain()` |
| RLS | all 17 | Enabled and forced. Global tables: anyone reads, only a platform session writes. Tenant tables: own tenant only, with no platform bypass |

## 3. Tests (real results)

| Command | Where | Result |
|---|---|---|
| `tsx tests/tenant-isolation/tenant-records.test.ts` | Linux VM (synthetic data) | **14/14**; run against pre-fix `apiV1Routes.ts`: **fails at TEST 01** |
| `tsx tests/tenant-isolation/api-auth-policy.test.ts` | VM scratch copy + branch tree | **15/15** |
| `tsx tests/control-mapping/seeded-attestations.test.ts` | VM + branch tree | **12/12** |
| `tsx tests/control-mapping/readiness-engine.test.ts` | branch tree | **32/32** |
| `CM_PG_ADMIN_URL=… tsx tests/control-mapping/migration-013.pg.test.ts` | PostgreSQL 16.15, disposable DB, non-superuser role for RLS | **49/49** (forward, idempotent re-apply, governance, isolation, tamper detection, 014, rollback, re-apply) |
| same, without `CM_PG_ADMIN_URL` | — | `SKIPPED`, exit 0 |
| 009 policy before 014 | PostgreSQL 16 | tenant sees **0** of its own rows (confirms CM-P0-04) |
| `tsc --noEmit` | before / after / exact branch tree | **146 / 146 / 146**, identical error set; 0 in touched files |
| `cross-framework-compliance-engine`, `rbac-authorization` | branch tree | pass |
| `governance-foundation.test.ts` | cloud only | fails identically **with and without** these changes ("Provided value cannot be bound to SQLite parameter 4"): cloud SQLite driver; not reproduced on Windows by earlier sessions |

Not run: the full `npm test` chain on Windows, `npm run build`, UI and accessibility checks. Coverage is not measured; the repository has no coverage tooling.

## 4. New issues

| ID | Sev | Issue |
|---|---|---|
| CM-P1-19 | P1 | Token tenant IDs are codes (`tenant_skanda`); 001/002/013 RLS casts `app.current_tenant_id` to UUID, so PostgreSQL mode returns no rows (fails closed). Needs decision Q-3 |
| CM-P1-20 | P1 | Organisation provisioning clones `db.state.tenants[0].controls`, which belong to another tenant, into the new tenant |
| CM-P2-06 | P2 | Static confidence percentages remain in TriHarmonization, FrameworkMappingWidget and the ISO 42001 SoA crosswalk filter |

## 5. Status

| Item | Label |
|---|---|
| Tenant-record isolation (A-0) | Implemented and verified |
| Seeded attestation removal (A-4) | Implemented and verified |
| Cross-framework RLS fix (014) | Implemented and verified (PostgreSQL 16; not applied to any environment) |
| Control-mapping schema (013) | Implemented, not fully verified (schema verified; no application code uses it yet) |
| Dedicated branch (A-5) | Implemented and verified |
| Mapping workflow API, readiness wiring, library import | Not implemented |
| Live cross-framework engine (CM-P0-01/02/03) | Not implemented (unchanged) |

## 6. Decisions needing approval

| ID | Ask | Recommendation | Rollback |
|---|---|---|---|
| 014 | Migration 014 was done alongside A-1 without separate approval | Keep: it is the CM-P0-04 fix, policy-only and reversible | `rollback/014…down.sql` (tested) or drop commit `722690c` |
| A-6 | Next slice: mapping workflow API on `cm_*` (propose, validate, reject; four-eyes on the server) and disable the legacy `POST /cross-framework/mappings` write path behind a flag | Approve. This closes CM-P0-03 and lifts the 50 cap | Flag back |
| A-2 | Hide the legacy cross-framework figures behind a demonstration-data banner | Approve. An empty tenant still shows 80% | Remove flag |
| Q-3 | Canonical tenant key | Have the tenant guard map code → UUID before `set_config` | — |

## 7. Housekeeping on your machine

- `scratch/cm-typecheck-src.tgz`, `scratch/cm-branch-tip.tgz` and `scratch/cm-branch-c1.tgz` (the last one incomplete) are verification archives. `scratch/` is git-ignored, and you can delete them.
- Git couldn't remove 11 `tmp_obj_*` files under `.git/objects/` because this session has no delete permission. They aren't lock files and don't affect git; `git gc --prune=now` removes them.

## 8. Readiness score

Raw **37/100** (was 23), shown with its working on the Readiness Score sheet. The open-P0 cap (60) and the governance cap (50) both still apply, so the capped score is **37**.
