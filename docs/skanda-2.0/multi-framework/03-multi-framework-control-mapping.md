# 03 — Multi-Framework Control Mapping

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code or schema changed. |
| Rule | A mapping is a **claim about relationship**, never a claim of compliance. One control satisfying one requirement does not satisfy the others mapped to it until each is assessed. |
| Reuse | `UnifiedControlLibrary`, `CrossFrameworkComplianceEngine`, `MappingExplorerEngine`, `cross_framework_mappings` — no new control catalog. |

---

## 1. The required chain, and what exists

| Link | Existing capability | Evidence | Status |
|---|---|---|---|
| Framework | Master catalog | `src/data/frameworkMasterCatalogData.ts:38` | **Real** |
| Requirement | Sections + requirements master data | `src/data/frameworkRequirementsMasterData.ts:15`, `:33` | **Real** |
| Unified control | `UnifiedControl` with `frameworkMappings[]` | `src/types/grcCoreTypes.ts:203-231` | **Real** |
| Risk | `linkedRiskIds` on the control | `grcCoreTypes.ts:225` | **Real** |
| Policy | `linkedPolicyIds` | `grcCoreTypes.ts:228` | **Real** |
| **Procedure** | No `linkedProcedureIds` on `UnifiedControl`; procedures exist as a module (`src/components/policies/…`, `TuvSopEngineView.tsx`) | **Not found in repository** as a control link | **Gap M-1** |
| Evidence | `linkedEvidenceIds`; `governed_evidence_vault` table | `grcCoreTypes.ts:226`; `server/db/migrations/009_cross_framework_compliance_engine.sql:50` | **Real** |
| Assessment | `qualifyEvidenceForRequirement` per requirement; `independent_framework_assessments` | `CrossFrameworkComplianceEngine.ts:178`, `:338`; migration `009:114` | **Real** |
| Audit | Finding/audit modules; audit scope by framework | `server/services/…` audit modules, `internal_audit` module | Partial — audit scope is not yet derived from activations |

**Net:** seven of nine links exist in code. The two real gaps are **procedure↔control** and **audit scope derived from activations**.

---

## 2. Two control catalogs already exist

| Catalog | Evidence | Shape |
|---|---|---|
| `UnifiedControlLibrary` (static, shared) | `src/services/grc/UnifiedControlLibrary.ts:8-16`, `getControlsForFramework` `:247`, `getControlsForRequirement` `:253` | One control → many framework requirements |
| `CoreComplianceAutomationEngine.canonicalControls` | `server/services/compliance/CoreComplianceAutomationEngine.ts:73`, seeded at `:99`, per-tenant overlay `:74` | `CanonicalUnifiedControl` with `mappedFrameworkRequirements` |

These are **two definitions of the same concept** (duplication D-1). The brief forbids a third; the correct action is to consolidate onto `UnifiedControlLibrary` (or make the engine a query layer over it) rather than to build the multi-framework feature on top of both. Nothing has been changed in this gate.

---

## 3. What the existing mapping tables already do correctly

`cross_framework_mappings` (`009:21-45`) is a stronger foundation than a JSON field:

- `relationship_type` is constrained to `FULL | PARTIAL | SUPPORTING | NO_MAPPING` — so "mapped" cannot silently mean "equivalent".
- `mapping_rationale`, `coverage_limitations`, `source_provenance` are NOT NULL — every row must justify itself.
- `verification_status` includes `PROPOSED` — the honest default the brief requires.
- `reviewer`, `approver`, `effective_date`, `last_review_date`, `history` — full traceability.
- Tenant column, composite indexes, FK to `tenants` (`:23-24`).

**One blocker:** the `framework_code` CHECK constraint accepts only `ISO_27001_2022`, `SOC_2_TYPE_2`, `MAS_TRM_2021` (`:25`). Any of the other 23 catalogued frameworks cannot be mapped until the constraint is widened (migration, approval needed). Note also `SOC_2_TYPE_2` here versus `SOC2_TYPE2_TSC` in the catalog — the alias problem from `01` §3 again.

---

## 4. Mapping status model

| Status | Meaning | Render |
|---|---|---|
| `PROPOSED_REQUIRES_GRC_REVIEW` | Machine or template suggestion; not asserted | amber, label always visible |
| `UNDER_REVIEW` | A named reviewer is checking it | grey |
| `VERIFIED` | Reviewer + approver recorded, with rationale | green |
| `DEPRECATED` | Superseded; retained for history | struck-through, still linkable |
| `REJECTED` | Reviewed and found wrong | red, with reason |

Rules:

1. Every new mapping is created `PROPOSED_REQUIRES_GRC_REVIEW` — including any generated from crosswalk logic. The customer never sees a proposed mapping presented as "your control covers this".
2. `VERIFIED` requires `reviewer` ≠ `approver` where the tenant has more than one user.
3. A control's `relationshipType` of `PARTIAL_CONTRIBUTION` must state the limitation in `coverage_limitations`; the UI shows "contributes to" rather than "meets".
4. No mapping row may cite a requirement code absent from `frameworkRequirementsMasterData` — validated at write time (400 `NOT_IN_MASTER_DATA`).

---

## 5. Independence rules (the anti-shortcut section)

The brief is explicit: mapped controls are **not** automatically equivalent, and one evidence item does **not** satisfy every mapped requirement. The code already allows this to be honoured:

| Rule | Mechanism |
|---|---|
| Applicability is assessed per framework | `independent_framework_assessments` (`009:114`) and `evaluateFrameworkIndependently` (`CrossFrameworkComplianceEngine.ts:338`) |
| Evidence is qualified per requirement | `qualifyEvidenceForRequirement` (`:178`) — a qualification record per (evidence, requirement) pair |
| Effectiveness is assessed per control, and re-checked per framework where the requirement differs | `evaluateFrameworkIndependently` returns per-framework verdicts, not one global verdict |
| A shared control's implementation status is not copied to a framework's requirement status | Requirement status derives from assessment records, never from `UnifiedControl.implementationStatus` (`grcCoreTypes.ts:210`) |
| Reused evidence shows its origin | `governed_evidence_vault` + `evidence_qualification_evaluations` (`009:50`, `:82`) |

Consequence the product must state plainly: **adding a second framework can increase work even when controls are reused**, because the second framework may need different evidence, a different sampling period, or a different verifier. The roadmap (`04`) must show that honestly instead of promising "all shared".

---

## 6. Duplicate prevention

| Risk | Control |
|---|---|
| Two controls for the same safeguard | `UnifiedControlLibrary` is the only creation point; the library is keyed by `code` (`:243`) and new controls require an explicit "no existing control matches" decision |
| Same control re-registered per framework | `frameworkMappings[]` on one control; a per-framework copy is rejected at write time |
| Same evidence re-uploaded per framework | Evidence register is per tenant (`governed_evidence_vault`), linked to requirements via qualification rows |
| Same policy authored twice | Policy links live on the control (`linkedPolicyIds`); the roadmap prefers an existing approved policy |

What is **not** deduplicated by design: requirement text. Each framework keeps its own requirement wording and citation — merging them would fabricate equivalence (R6).

---

## 7. Gaps

| ID | Gap | Severity | Action |
|---|---|---|---|
| M-1 | No procedure↔control link | Medium | Add `linkedProcedureIds` (schema-light: same pattern as policy) — approval |
| M-2 | Two control catalogs (`UnifiedControlLibrary` vs `CoreComplianceAutomationEngine.canonicalControls`) | **High** | Consolidate; engine becomes a reader |
| M-3 | `framework_code` CHECK limits mappings to 3 frameworks | **Critical for this feature** | Migration to widen + FK to catalog |
| M-4 | Framework code aliases differ per table | High | Single alias map (`01` §3, C-1) |
| M-5 | Audit scope not derived from activations | Medium | Derive in `04`/`07` |
| M-6 | No UI to show "contributes to" vs "meets" | High | Mapping status text in control detail |
| M-7 | `MappingExplorerEngine` and `CrossFrameworkComplianceEngine` both expose mapping views | Medium | One read model, two entry points at most |

## 8. Decisions needed

- **C-5** — consolidate the two control catalogs (M-2); confirm which one is canonical.
- **C-6** — approve the migration widening `framework_code` and adding the FK to the catalog (M-3).
- **C-7** — approve adding `linkedProcedureIds` to the control model (M-1).
