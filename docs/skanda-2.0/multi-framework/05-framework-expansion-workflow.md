# 05 — Framework Expansion Workflow

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Scenario | An existing ISO 27001 customer adds ISO 42001 (the brief's worked example), and the general case. |
| Rule | **Never restart onboarding.** Expansion is a delta on the existing programme; all prior assessments, evidence, mappings and audit history are preserved. |

---

## 1. Prerequisites the platform already has

| Need | Existing capability |
|---|---|
| Retrieve organisation profile | `EnterpriseOnboardingWizard.tsx` discovery data (19-step engine, `:5`), `BusinessDiscoveryService`, `org_scope` module |
| Existing controls | `UnifiedControlLibrary.getAllControls()` (`src/services/grc/UnifiedControlLibrary.ts:239`) |
| Existing mappings | `cross_framework_mappings` (`009:21`), `CrossFrameworkComplianceEngine.getMappingsByFramework` (`:87`) |
| Existing evidence | `governed_evidence_vault` (`009:50`), `getAllEvidence` (`:143`) |
| Existing assessments | `independent_framework_assessments` (`009:114`) |
| Activation with approval | `02` (proposed) |
| Delta plan generation | `04` §3.2 step 4 (reuse before create) |

---

## 2. The ten steps, as implemented behaviour

| # | Step (brief) | How | Output |
|---|---|---|---|
| 1 | Retrieve existing profile | Read the stored discovery record for the tenant — no re-asking | Profile summary shown for confirmation, with "edit" links |
| 2 | Understand the additional objective | One question: "What are you trying to achieve with AI governance?" (8 options, plus free text) | `business_objective` on the activation (`02` §1) |
| 3 | Additional discovery where necessary | Framework-scoped questions only — for ISO 42001: AI systems in use, third-party models, AI customer impact, human oversight. Reuses the Stage 2 renderer; 6–9 questions | Delta answers stored with author + timestamp |
| 4 | Activate after approval | `DRAFT → PENDING_APPROVAL → ACTIVE` (`02` §2), entitlement-checked | Activation record |
| 5 | Identify relevant existing controls | Query controls mapped to ISO 27001 requirements that also map to ISO 42001; classify shared / partial | Reuse list with mapping status |
| 6 | Identify supporting evidence | `qualifyEvidenceForRequirement` (`CrossFrameworkComplianceEngine.ts:178`) per new requirement | Evidence that **may** qualify, marked "needs review", plus the gaps |
| 7 | Identify additional AI governance requirements | Requirements in scope minus those already satisfied by step 5 | Requirement gap list |
| 8 | New gap assessment | Runs scope-limited (ISO 42001 only), preserving the ISO 27001 assessment untouched | A **new** assessment record, versioned |
| 9 | Additional implementation tasks | `04` §3.2: reuse existing activities by (template, artefact), create only the delta | Plan v2 with `deltaFrom: plan_v1` |
| 10 | Integrate into the programme | Plan, controls, evidence and audit scope all reference the new activation; one dashboard (`07`) shows both frameworks | Combined programme |

### 2.1 Sequence

```mermaid
sequenceDiagram
  participant U as Customer
  participant A as Activation API
  participant P as Plan (04)
  participant M as Mapping (03)
  U->>A: request ISO 42001
  A->>U: delta questions (6-9)
  U->>A: answers + objective
  A->>A: DRAFT → PENDING_APPROVAL
  A->>U: approver confirmation
  U->>A: approve (different user if >1)
  A->>M: reuse scan (shared / partial / new)
  A->>P: generate delta plan (reuse first)
  P->>U: "9 new activities, 6 reused, 11 controls reused"
```

---

## 3. What "do not restart the journey" means concretely

| Must not happen | Enforcement |
|---|---|
| Asking the organisation profile again | Step 1 reads stored data; the UI shows it read-only with edit links |
| Re-running the full 20-stage onboarding | Expansion enters at a dedicated delta flow, never at Stage 2 |
| Deleting or superseding the ISO 27001 assessment | New assessment rows only; prior rows keep their `framework_code` |
| Re-uploading existing evidence | Evidence register is per tenant; new requirements link to existing items via qualification rows |
| Duplicating activities that already exist | Dedupe key `(template, artefact)` in `04` §3.2 |
| Resetting the roadmap position | Existing activities keep their state; the new plan is additive |
| Marking new requirements "implemented" because a shared control exists | Every new requirement starts at `Not Started` with mapping status `PROPOSED` |

---

## 4. Timing and expectations (truthful)

The UI must state what actually changes, before approval:

> **What adding ISO 42001 will do**
> • 42 requirements come into scope.
> • 11 controls you already have are relevant (proposed, needs review).
> • 6 activities you already have can serve both standards.
> • 9 new activities will be added.
> • Your ISO 27001 work is unchanged. Your audit scope grows.
> • We cannot tell yet whether your existing evidence is sufficient — a reviewer checks that.

No "zero extra work because controls overlap" claim is permitted; overlap reduces work, it does not eliminate it (`03` §5).

---

## 5. Reversibility

- An expansion can be deactivated (`02` §7) within the standard deactivation rules; the added activities are dispositioned, never silently deleted.
- Plan v2 keeps `deltaFrom: plan_v1`, so a reviewer can see exactly what the expansion added and when.
- Re-expansion after deactivation creates a new activation and a new delta; the old records remain.

---

## 6. Failure modes and handling

| Failure | Handling |
|---|---|
| Entitlement does not allow another framework | Blocked at step 4 with the limit and the upgrade path (`08`), not at approval |
| No existing controls map to the new framework | Plan creates all activities; the UI says "no reuse found" instead of inventing shared work |
| Delta questions skipped | Activation stays `DRAFT`; the objective is required |
| Approver is the requester (single-user tenant) | Allowed with recorded exception (`02` §2, `09` §5 of the CX pack pattern) |
| Mapping table rejects the framework code (current CHECK constraint, `03` M-3) | Blocked until the migration is approved — this is a **hard blocker** for any framework beyond the three allowed today |

## 7. Acceptance for this workflow

1. Adding a second framework creates no duplicate activity for an existing (template, artefact) pair.
2. Every new requirement starts unverified, with its mapping `PROPOSED`.
3. The first framework's assessment, evidence and plan are byte-identical before and after the expansion (except additive references).
4. The delta summary counts equal a direct database query.
5. Removing the new framework restores the original dashboard denominators without deleting records.
