# 04 — Integrated Implementation Roadmap

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Proposal.** No code changed. |
| Rule | **One programme, one task store.** A customer with three frameworks gets one roadmap, not three. |
| Reuse | `src/utils/isoImplementationWorkflow.ts:33-63` (ordering, prerequisites, owners), `ComplianceProgramEngine` (`src/services/compliance/ComplianceProgramEngine.ts:60,112,201`), `implementationOrchestrationService`, `GuidedImplementationEngine` |

---

## 1. What exists

| Capability | Evidence | Constraint |
|---|---|---|
| 24-stage implementation workflow with prerequisites, owners and target modules | `src/utils/isoImplementationWorkflow.ts:33-63` | **ISO 27001-shaped**: stages point at `iso27001_workbench` (`:57`), `iso27001_dashboard` (`:60`) |
| Programme harmonisation | `ComplianceProgramEngine.harmonizeControls` (`:60`), `evaluateProgramSummary` (`:112`), `getEvidenceCrossFrameworkLinkages` (`:201`) | Static utilities over mappings |
| Orchestration | `server/services/ImplementationOrchestrationService.ts` (referenced by `02` of the CX pack) | Generates plans from assessment data |
| Task generation on activation | `CoreComplianceAutomationEngine.generateComplianceTask` via `activateFramework` (`:379-405`) | One task per matching control; in-memory; fabricates owner |
| Roadmap UI | `GuidedImplementationEngine.tsx`, `ImplementationJourneyLifecycle.tsx` | Single-framework presentation |

**Consequence:** the ordering engine is reusable; the **content** of each stage is not framework-neutral, and activity generation is per-control rather than per-programme. A second framework today would either add 20+ near-duplicate tasks or none at all.

---

## 2. Activity model (extends the existing task, does not replace it)

Every generated activity carries the eleven fields the brief requires:

| Field | Source | Rule |
|---|---|---|
| `taskName` | stage/template | ≤ 80 chars, plain language |
| `businessExplanation` | stage description + framework reason | ≤ 2 sentences, no clause numbers in the title |
| `frameworkReferences[]` | **every** framework code + requirement code the activity serves | one row per framework — this is the traceability the brief demands |
| `controlMappings[]` | `UnifiedControl.code` + mapping status | proposed mappings never shown as satisfied |
| `department` | scope + stage default | — |
| `suggestedOwner` | responsibility model (CX pack `08`), **never a hard-coded email** | suggestion only |
| `priority` | deterministic ranker (CX pack `05` §3) | no invented scores |
| `dependencies[]` | `prerequisiteStageIds` + cross-framework deltas | acyclic, validated |
| `expectedEvidence[]` | evidence requirements per mapped requirement | lists the *union*, and marks which are framework-specific |
| `completionCriteria` | requirement-level, per framework | one criterion per referenced framework |
| `approvalRequirements` | who approves, SoD flag | per activity, not per framework |

Stored in the **existing** task entity (canonical workflow service). No second task management system.

---

## 3. How one activity serves several frameworks

### 3.1 Classification

| Class | Definition | Example |
|---|---|---|
| **Shared** | The same work satisfies the referenced requirement in every selected framework, at the same depth | "Approve an information security policy" — ISO 27001 cl. 5.2, SOC 2 CC1.1, ISO 27701 cl. 5.2 |
| **Partially shared** | One activity produces the artefact; a framework needs **additional** evidence or scope | Access review: shared artefact, but SOC 2 needs the period sample |
| **Framework-specific** | Only one framework requires it | AI impact assessment (ISO 42001 only) |

Classification is a property of the requirement→control→activity chain (`03`), **not** a guess by the roadmap generator, and not something the AI decides.

### 3.2 Generation algorithm (deterministic)

```
inputs: activations[], mappings[VERIFIED only], requirements[], existingActivities[]
1. candidate = for each requirement in scope → mapped controls → activity template
2. group candidates by (activity template, target artefact)
3. for each group:
     - shared          → one activity, frameworkReferences = all frameworks in the group
     - partially shared→ one activity + per-framework "additional evidence" checklist items
     - specific        → separate activity
4. dedupe against existingActivities by (template, artefact) → reuse, add reference
5. order by prerequisite graph; assign stage from the 24-stage model
6. compute counts: shared / partially shared / specific / reused / new
7. return the plan with its derivation trace
```

**No activity is created twice for the same (template, artefact) pair.** When a second framework is added later, step 4 is what prevents a duplicate programme.

### 3.3 What the customer sees

```
Your implementation plan · ISO 27001 + ISO 42001 · 34 activities
18 shared · 9 partially shared · 7 AI-specific        (3 reused from your existing plan)

▸ Establish an approved information security policy      Shared · 2 standards
  Why: ISO 27001 requires leadership approval; ISO 42001 accepts the same policy
  when it covers AI. Evidence: approved policy + approval record.
▸ Check how our AI systems could fail                    ISO 42001 only
▸ Review who has admin access                            Shared artefact · extra
  SOC 2 needs the sample for the audit period.
```

Counts are computed from plan records at render time (`shared`/`reused` are derived, never stored as a marketing number).

---

## 4. Per-framework visibility rules

- The roadmap shows an activity if **at least one active framework** references it.
- An activity's framework chips list every referenced framework; clicking a chip filters the plan to that framework without changing the plan.
- A framework-specific activity is **never** shown to a tenant that has not activated that framework (`§4` of the brief: "do not expose unrelated framework-specific tasks").
- In Guided mode, activities whose only framework is deactivated are hidden but not deleted; they reappear if it is reactivated.
- Enforced **server-side** in the plan query (see `06` §4 and `10` §3); the client filter is presentation only.

---

## 5. Stage mapping across frameworks

The 24-stage model is retained as the spine. Stage content is parameterised:

| Spine stage (examples) | ISO 27001 | ISO 27701 | ISO 42001 | SOC 2 | GDPR/DPDP |
|---|---|---|---|---|---|
| Scope & context | cl. 4 | cl. 5 | cl. 4 | CC1–CC2 | Art. 30 / §8 |
| Risk assessment | cl. 6.1 | cl. 5.4 | cl. 6.1.2 | CC3 | DPIA / §8(2) |
| Policy framework | cl. 5.2 | cl. 5.2 | cl. 5.2 | CC5 | Notices / §8 |
| Control operation | Annex A | Annex A/B | Annex A | CC6–CC9 | Measures / §8(5) |
| Internal audit | cl. 9.2 | cl. 9.2 | cl. 9.2 | CC4 | §8(7) |
| Management review | cl. 9.3 | cl. 9.3 | cl. 9.3 | CC1.4 | §8(7) |
| Improvement | cl. 10 | cl. 10 | cl. 10 | CC7 | §8(6)/§8(9) |

**These cross-references are illustrative and must be verified against `frameworkRequirementsMasterData` before display.** Any stage-to-clause statement that cannot be resolved from master data is rendered as **"Proposed – requires GRC review"** (R6). The table above must not be shipped as authoritative copy.

---

## 6. Gaps

| ID | Gap | Severity |
|---|---|---|
| R-01 | 24-stage engine is ISO 27001-specific (module targets, wording) | High |
| R-02 | Activation generates per-control tasks with no dedupe or framework traceability | **Critical** |
| R-03 | No `frameworkReferences[]` on the existing task entity | **Critical** |
| R-04 | Owner defaults to a hard-coded email (`CoreComplianceAutomationEngine.ts:404`) | **Critical (privacy/truthfulness)** |
| R-05 | No partially-shared concept; evidence checklist is per framework but not merged | High |
| R-06 | Priority ordering duplicated (engine scores vs. ranker) | High |
| R-07 | Plan regeneration after adding a framework has no reuse step (see `05`) | High |

## 7. Decisions needed

- **C-8** — approve adding `frameworkReferences[]` + `sharedClass` to the existing task entity (schema-light, approval required).
- **C-9** — confirm the 24-stage spine is the ordering model for all frameworks (recommended: yes), with framework-specific content layered on.
- **C-10** — confirm that shared-activity classification is **human-reviewable** metadata, defaulting to `PROPOSED` until a GRC reviewer confirms it.
