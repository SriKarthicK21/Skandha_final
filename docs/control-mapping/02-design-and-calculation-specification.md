# Control Mapping Engine — Iteration 2: Design, Data Model and Calculation Specification

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-16 |
| Status | Design approved for build by this document; **one item needs owner approval** (schema migration §7) |
| Implemented in this iteration | The calculation engine (§4) as a pure module with 32 passing assertions |
| Not implemented yet | Persistence, library import, UI wiring, AI assistant |

---

## 1. Architecture decisions (ADRs)

### ADR-CM-001 — Hub-and-spoke mapping, not pairwise

**Decision.** Each framework requirement may link to a **Common Control Objective (CCO)**; a tenant's implementation links to CCOs (and, where a framework demands something the CCO does not capture, directly to a requirement). Direct requirement→requirement mappings are stored only where a specific justified relationship exists.

**Rationale.** Pairwise mapping is O(n²) in frameworks and produces a matrix nobody maintains. Five frameworks give 10 pairs; eight give 28; every new framework adds one row/column of maintained content and review debt. A hub reduces that to O(n) hub membership decisions.

**Trade-offs.** The CCO vocabulary becomes a bottleneck and needs its own governance: a badly phrased objective makes unrelated requirements look equivalent. Mitigation: CCOs are versioned, reviewed, and a requirement link to a CCO carries relationship type, rationale and validation status exactly like any other mapping. Hub membership is not free equivalence.

**Rejected alternative.** Storing only direct requirement→requirement mappings (the current 009 model). Rejected because coverage reasoning then depends on chains, which the mandate forbids us to infer transitively.

### ADR-CM-002 — Orthogonal status dimensions

**Decision.** Applicability, Implementation, Effectiveness, Review and Gap are separate fields with separate lifecycles. No single `status` string carries them.

**Rationale.** The current code mixes them: `tenant_control_implementations.implementation_status` allows `NOT_APPLICABLE` alongside `IMPLEMENTED` (`001_canonical_schema.sql:191`), and the legacy engine uses `verificationStatus` to mean both "mapping validated" and "evidence verified". Mixing them is how "implemented" ends up displayed as "effective" and how an N/A ends up inside an implementation denominator.

**Consequence.** Gap is derived, never typed. A row cannot say `GAP` because someone chose it.

### ADR-CM-003 — Readiness is a specified fraction, never a blended index

**Decision.** Per framework, readiness = credited coverage ÷ applicable requirements, with credit defined in §4. No weighting of "control score", "evidence score" and "audit health" into one number.

**Rationale.** The legacy `CompliancePostureCalculator` blends `controlsScore × 0.50 + evidenceScore × 0.35 + (100 − findingsPenalty) × 0.15 − riskFactor` (`server/services/CompliancePostureCalculator.ts:196-199`) with penalties of 15/5 points per non-conformity and up to 25 points for risk. Those coefficients have no published basis; two tenants with the same coverage can differ arbitrarily, and the figure cannot be recomputed by an auditor. The mandate requires readiness with a visible formula and a drill-down of what reduces it, which a specified fraction gives directly.

**Consequence.** Findings severity and risk do not depress readiness; they are reported beside it (open findings, critical risks) and can gate "audit-ready" status at a threshold that is stated in the spec rather than hidden in a coefficient.

**Trade-off.** A single blended score is more comfortable to present to an executive. Mitigation: per-framework readiness plus explicit gap counts is more defensible and is what a certification body will ask for.

### ADR-CM-004 — Validation is a human act; the engine enforces it

**Decision.** Only `VALIDATED` mappings with `approverId !== proposerId` contribute coverage. Partial alignment requires an attested band and a residual gap. `RELATED` never contributes. `DEPENDENT` gates and never satisfies. No transitive inference.

**Rationale.** These rules were violated by all three legacy representations (CM-P0-03, CM-P1-03). They are cheap to enforce at one choke point (`validateMappingForActivation`) and impossible to enforce if scattered through UI code.

### ADR-CM-005 — Seed data is quarantined

**Decision.** Publisher crosswalks import as `SEEDED` and contribute zero coverage until a named GRC professional validates them. No engine may seed a tenant partition. Demo data lives in an explicit demo tenant with a `sample` flag and is excluded from every reported figure.

**Rationale.** CM-P0-01: the current engine seeds 15 `VERIFIED` mappings with a fabricated reviewer. Demo content in a production read path is the defect, not the missing label.

---

## 2. Three layers

| Layer | Contents | Who may write |
|---|---|---|
| Global library (read-only to tenants) | Frameworks, FrameworkVersions, Requirements, CCOs, platform-curated mapping seeds, library version history | Platform Content Admin only, two-person review, changelog |
| Tenant scope | Selected frameworks/versions, applicability decisions, implementations, assessments, evidence, tenant mapping overlays, custom controls/frameworks | Tenant roles per permission matrix |
| Immutable history | Audit log (hash-chained), audit baselines, approval records, SoA versions | Append-only by the system |

## 3. Target data model (ERD, text)

```
frameworks (id, code, name, certifiable, authority, created_at)
  └─ framework_versions (id, framework_id, version_label, published_on, checksum,
                         licence_basis, provenance_id, status: DRAFT|ACTIVE|RETIRED)
       └─ framework_requirements (id, version_id, requirement_code, kind, title,
                                  skanda_description, hierarchy_path,
                                  parent_requirement_id, sort_order)
            ├─ requirement_objective_links (id, requirement_id, cco_id, relationship,
            │                               rationale, coverage_band, validation_status,
            │                               proposer_id, approver_id, approved_at, version)
            └─ tenant_applicability (id, tenant_id, requirement_id, status,
                                     justification, proposed_by, approved_by,
                                     approved_at, review_date, version)
common_control_objectives (id, code, title, objective, category, domain, version)
  └─ tenant_implementations (id, tenant_id, cco_id, control_code, title, owner_id,
                             status, effectiveness, assessed_by, assessed_at,
                             review_due_at, version, deleted_at)
       ├─ tenant_mappings (id, tenant_id, requirement_id, implementation_id,
       │                   relationship, coverage_band, residual_gap, rationale,
       │                   validation_status, proposer_id, approver_id, approved_at,
       │                   version, superseded_by)
       ├─ tenant_assessments (id, tenant_id, implementation_id, effectiveness,
       │                      method, assessed_by, assessed_at, valid_until)
       └─ tenant_evidence_links (id, tenant_id, evidence_id, requirement_id,
                                 implementation_id, sufficiency, reviewer_id,
                                 reviewed_at, period_start, period_end)
tenant_evidence (id, tenant_id, name, type, version, sha256, storage_key,
                 valid_from, valid_until, status, approved_by, approved_at,
                 period_start, period_end, retention_class, legal_hold)
tenant_mapping_dependencies (id, tenant_id, mapping_id, depends_on_requirement_id)
readiness_snapshots (id, tenant_id, framework_version_id, as_of, denominator,
                     credited_sum, readiness_percent, counts_json, formula,
                     deductions_json, computed_at, engine_version)
soa_versions (id, tenant_id, framework_version_id, version, frozen_at, approved_by,
              payload_json, sha256)
audit_baselines (id, tenant_id, label, period_start, period_end, frozen_at, sha256)
audit_log (id, tenant_id, seq, actor_id, action, entity, entity_id, before_hash,
           after_hash, prev_hash, hash, at)   -- append-only, hash-chained
```

Every tenant-scoped table carries `tenant_id`, a unique constraint where the business rule requires one (`tenant_applicability`: one decision per tenant/requirement; `tenant_mappings`: one active mapping per tenant/requirement/implementation), and a foreign key to its parent. Requirement text is never copied into mapping rows.

## 4. Calculation specification (implemented)

Module: `server/services/controlMapping/readinessEngine.ts`. Inputs and outputs are typed in `server/services/controlMapping/types.ts`. Functions are pure; `asOf` is an explicit input, never `Date.now()`.

### 4.1 Rules

| ID | Rule |
|---|---|
| R1 | Denominator = framework requirements − **validated** Not-Applicable items. `NOT_ASSESSED` requirements stay in the denominator and count as not ready. |
| R2 | A requirement is credited only through a **direct** mapping that is `VALIDATED`, whose `approverId !== proposerId`, to an implementation meeting the framework's status/effectiveness threshold, with evidence approved and valid at `asOf` and judged sufficient **for that link**. |
| R3 | `EQUIVALENT` = 1. `PARTIAL_ALIGNMENT` = its attested band (25/50/75) and must carry a residual gap. `RELATED` = 0. `DEPENDENT` = 0 and blocks the requirement while its prerequisite is unsatisfied. |
| R4 | Credit per requirement is capped at 1; the highest qualifying direct link wins (ties broken deterministically by mapping id). |
| R5 | No transitive inference. Cycles among `DEPENDENT` edges are reported by `detectDependencyCycles`, never followed. |
| R6 | Evidence counts only when `APPROVED`, unexpired at `asOf`, and `evidenceSufficient` for that link. Reuse elsewhere confers nothing. |
| R7 | `NOT_APPLICABLE` is honoured only with a justification (≥10 chars), an approver different from the proposer, and a review date. Otherwise it is treated as applicable and not ready, with deduction `NA_DECISION_UNGOVERNED`. |
| R8 | Independence: when the policy requires it, an effectiveness assessment is ignored if `assessedBy === ownerId` (`ASSESSOR_NOT_INDEPENDENT`). |

### 4.2 Output and reporting set

Per framework the engine returns: `denominator`, counts (requirements, applicable, not applicable, not assessed, covered, partially covered, not covered, blocked by dependency), `readinessPercent` to one decimal, a human-readable `formula`, `deductions[]` grouped by reason code with the affected requirement ids, and a per-requirement breakdown.

The product must report these separately and never blend them (Phase E):
1. **Shared implementation coverage** — requirements credited through an implementation that serves more than one framework.
2. **Framework-specific coverage** — requirements served only by implementations unique to that framework.
3. **Evidence coverage** — share of applicable requirements with at least one approved, valid, sufficient evidence link.
4. **Implementation gaps** — applicable requirements with no qualifying implementation.
5. **Residual gaps** — one record per `PARTIAL_ALIGNMENT` link, carrying the recorded gap text.
6. **Overall readiness** — per framework, with the as-of timestamp and `computed_at`.

Items 1–5 are derived from the same engine output; only item 6 is a percentage. Implementation status for the reporting set: **Partially implemented** (item 6 and the breakdown exist in the engine; items 1–5 need persistence and API wiring).

### 4.3 Recalculation triggers

Evidence approval/rejection/expiry, mapping validation/rejection/staleness, assessment effectiveness change, applicability change, framework version change, implementation status change. Recalculation is incremental per (tenant, framework) and idempotent: the snapshot key is `(tenant_id, framework_version_id, as_of_bucket)`, and a recompute with identical inputs must produce a byte-identical payload (tested by recomputation equality in the suite).

### 4.4 State machines

- **Applicability:** `NOT_ASSESSED → APPLICABLE | NOT_APPLICABLE(justification, second approver, review date)`; `NOT_APPLICABLE → APPLICABLE` requires a recorded reason.
- **Implementation:** `NOT_STARTED → PLANNED → IN_PROGRESS → IMPLEMENTED → UNDER_REMEDIATION → IMPLEMENTED`. Reopening a closed implementation creates a new version, never mutates history.
- **Mapping:** `SEEDED | PROPOSED → UNDER_REVIEW → VALIDATED | REJECTED`; `VALIDATED → STALE` on framework version change, evidence expiry or implementation change; `STALE` must be re-validated by a human.
- **Review:** `DRAFT → AWAITING_REVIEW → APPROVED | REJECTED | OVERDUE`.

Guards: mapping activation requires `validateMappingForActivation` to pass (§4.5); effectiveness approval requires assessor ≠ owner; auditor validation is read-and-attest only.

### 4.5 Mapping activation guard (implemented)

`validateMappingForActivation` returns a typed failure for: missing/too-short rationale, missing approver, self-approval (`FOUR_EYES_REQUIRED`), `RELATED` carrying a coverage band, `PARTIAL_ALIGNMENT` without a residual gap or with a band of 100, and `EQUIVALENT` with a partial band.

## 5. API contracts (proposed; adapt existing routes)

| Method | Path | Notes |
|---|---|---|
| GET | `/api/v1/frameworks` | Paginated; shows only frameworks the tenant selected |
| GET | `/api/v1/frameworks/{code}/versions` | Version list with checksum and licence basis |
| GET | `/api/v1/framework-versions/{id}/requirements` | Paginated, filter by kind/category |
| POST | `/api/v1/controls/{id}/applicability` | R7 fields required for N/A |
| POST | `/api/v1/control-mappings` | Creates `PROPOSED`; server sets proposer from token |
| POST | `/api/v1/control-mappings/{id}/validate` | Requires `mapping.validate` permission and a different actor from the proposer; runs §4.5 |
| POST | `/api/v1/control-mappings/{id}/reject` | Reason mandatory; removes derived coverage |
| GET | `/api/v1/compliance/readiness?framework=&asOf=` | Engine output + formula + deductions |
| GET | `/api/v1/compliance/cross-framework` | Hub view: common objectives, partial overlaps, uniques, orphans, stale |
| POST | `/api/v1/audit-baselines`, `GET …/{id}/export` | Frozen snapshot |

Cross-cutting: tenant from token, pagination on every list, ETag/`version` on approvals, idempotency keys on POSTs, RFC 9457 errors with correlation id, per-endpoint permission matrix.

## 6. Data dictionary (new engine types)

| Field | Type | Meaning | Nullable |
|---|---|---|---|
| `requirement.kind` | enum | MANAGEMENT_SYSTEM_REQUIREMENT · CONTROL · CRITERION · LEGAL_OBLIGATION | no |
| `applicability.status` | enum | NOT_ASSESSED · APPLICABLE · NOT_APPLICABLE | no |
| `applicability.justification` | text | Required for N/A (≥10 chars) | N/A only |
| `implementations.status` | enum | NOT_STARTED · PLANNED · IN_PROGRESS · IMPLEMENTED · UNDER_REMEDIATION | no |
| `implementations.effectiveness` | enum | NOT_ASSESSED · EFFECTIVE · NEEDS_IMPROVEMENT · INEFFECTIVE | no |
| `mappings.relationship` | enum | EQUIVALENT · PARTIAL_ALIGNMENT · RELATED · DEPENDENT · NOT_APPLICABLE | no |
| `mappings.coverageBand` | 25/50/75/100 | Reviewer-attested band; no finer precision is claimed | partial only |
| `mappings.validationStatus` | enum | SEEDED · PROPOSED · UNDER_REVIEW · VALIDATED · REJECTED · STALE | no |
| `mappings.residualGap` | text | What the mapping does not cover | partial required |
| `evidence.status` | enum | PENDING_REVIEW · APPROVED · REJECTED · EXPIRED | no |
| `readiness.readinessPercent` | number | credited ÷ applicable × 100, one decimal | no |
| `readiness.formula` | text | Human-readable arithmetic for the drill-down | no |

## 7. Migration plan (needs approval — additive only)

1. Add `013_control_mapping_engine.sql` creating the §3 tables (no changes to existing tables). **Reversible by dropping the new tables.**
2. Backfill script (`scripts/migrate-control-mappings.ts`): read canonical `requirements`, `global_control_definitions`, `tenant_control_implementations`; create CCOs from control definitions; create `tenant_mappings` rows as **SEEDED**, never VALIDATED. Dry-run mode prints counts and conflicts; no deletes, no merges.
3. Dual-read adapter: new API serves new tables; existing `/api/v1/cross-framework/*` responses are produced from the new tables, with the seeded engine retired behind a flag (`CM_LEGACY_ENGINE=1` for one release).
4. Duplicate detection report for human-reviewed merge; nothing auto-merges.
5. Rollback: set the flag back to the legacy engine and drop the new tables; existing tables untouched.

Blast radius: additive schema, one adapter, one feature flag. No customer data is deleted or rewritten. Recommendation: **approve** after the owner answers Q-1 (canonical model) — the migration depends on it.

## 8. Implementation plan and status

| Slice | Content | Status |
|---|---|---|
| 1 | Readiness engine + activation guard + oracle/property tests | **Implemented and verified** (32/32) |
| 2 | Library tables + import pipeline (dry run, checksum, diff, rollback) + provenance capture | Not implemented |
| 3 | Mapping workflow API (propose/validate/reject) with four-eyes server-enforced | Not implemented |
| 4 | Implementation + evidence link tables and endpoints | Not implemented |
| 5 | Readiness API + snapshot/incremental recalculation | Not implemented |
| 6 | UI: GRC Professional mapping matrix, readiness drill-down, coverage panel | Not implemented |
| 7 | AI assistant (proposal-only, citation validator, calibrated confidence) | Not implemented |
| 8 | Legacy retirement: quarantine the seed, remove the static `EXACT_EQUIVALENT` dataset | Not implemented |
