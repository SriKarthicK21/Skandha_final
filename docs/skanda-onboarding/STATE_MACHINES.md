# SKANDA ADAPTIVE TENANT ONBOARDING — State Machine Specifications (v2)

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase | `ONB-2` Implementation (Domain Model, State Machines, Idempotent Saga) |
| Document ID | `SKD-ONB-STATE-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Resolution 9) & `ONB_2_PHASE_DIRECTIVE.md` (Section 3.1) |
| Author | Principal Enterprise SaaS Architect, Senior Systems Architect |
| Status | **AUTHORITATIVE TRANSITION TABLES, GUARDS & AUDIT EVENT SPECIFICATION** |

---

## 1. Architectural Partitioning of States

In accordance with ADR-ONB-001, Master Directive Section 3 (Resolution 9), and ONB-2 Implementation, onboarding partitions state across **three independent, orthogonal state machines**:

```
[OnboardingSession Machine]              [ProvisioningJob Saga Machine]         [TenantLifecycle Machine]
      ┌─────────────┐                           ┌─────────────┐                    ┌─────────────┐
      │ NOT_STARTED │                           │   PENDING   │                    │ PROVISIONING│
      └──────┬──────┘                           └──────┬──────┘                    └──────┬──────┘
             │ (START)                                 │ (START)                          │ (provision ok)
      ┌──────▼──────┐                           ┌──────▼──────┐                    ┌──────▼──────┐
      │ IN_PROGRESS │                           │ PROVISIONING│                    │   ACTIVE    │
      └──────┬──────┘                           └──────┬──────┘                    └──────┬──────┘
             ├──(SUBMIT_FOR_ASSESSMENT)──┐             ├──(SUCCEED)────────┐              │ (subscription end)
             │                           ▼             │                   ▼       ┌──────▼──────┐
             │                  ┌─────────────────┐    │             ┌───────────┐ │  SUSPENDED  │
             │                  │ASSESSMENT_PENDNG│    │             │ COMPLETED │ └──────┬──────┘
             │                  └────────┬────────┘    │             └───────────┘        │ (purge retention)
             │ (SKIP_ASSESSMENT)         │(COMPLETE)   ├──(FAIL)───────────┐       ┌──────▼──────┐
             ▼                           ▼             ▼                   ▼       │  ARCHIVED   │
      ┌───────────────────────────────────────────┐ ┌─────────────┐ ┌─────────────┐└─────────────┘
      │              REVIEW_REQUIRED              │ │   FAILED    │ │COMPENSATING │
      └────────────────────┬──────────────────────┘ └──────▲──────┘ └──────┬──────┘
                           │ (SUBMIT_FOR_APPROVAL)         │(RETRY)        │(COMPENSATION_COMPLETE)
                    ┌──────▼────────┐                      └───────────────┘
                    │APPROVAL_PENDNG│
                    └──────┬────────┘
                           │ (APPROVE)
                    ┌──────▼────────┐
                    │   APPROVED    │
                    └───────────────┘
```

---

## 2. State Machine 1: `OnboardingSession`

Pure transition function implemented in `server/services/onboarding/OnboardingStateMachine.ts`.

### State Transition Table & Guard Rules
| Current State | Target State | Event Trigger | Guard Condition | Audit Action Emitted |
|---|---|---|---|---|
| `NOT_STARTED` | `IN_PROGRESS` | `START` | None (initializes session) | `ONBOARDING_SESSION_STARTED` |
| `NOT_STARTED` | `ABANDONED` | `ABANDON` | Actor confirmation | `ONBOARDING_SESSION_ABANDONED` |
| `IN_PROGRESS` | `ASSESSMENT_PENDING` | `SUBMIT_FOR_ASSESSMENT` | Standard assessment required | `ONBOARDING_ASSESSMENT_SUBMITTED` |
| `IN_PROGRESS` | `REVIEW_REQUIRED` | `SKIP_ASSESSMENT` | **Skip Rule:** Permitted when `skipAssessmentAllowed !== false` | `ONBOARDING_ASSESSMENT_SKIPPED` |
| `IN_PROGRESS` | `EXPIRED` | `EXPIRE` | TTL expired | `ONBOARDING_SESSION_EXPIRED` |
| `IN_PROGRESS` | `ABANDONED` | `ABANDON` | Administrator reset | `ONBOARDING_SESSION_ABANDONED` |
| `ASSESSMENT_PENDING` | `REVIEW_REQUIRED` | `COMPLETE_ASSESSMENT` | Assessment scoring / extraction complete | `ONBOARDING_ASSESSMENT_COMPLETED` |
| `ASSESSMENT_PENDING` | `EXPIRED` | `EXPIRE` | Assessment TTL elapsed | `ONBOARDING_SESSION_EXPIRED` |
| `REVIEW_REQUIRED` | `APPROVAL_PENDING` | `SUBMIT_FOR_APPROVAL` | Mandatory profile fields completed | `ONBOARDING_APPROVAL_REQUESTED` |
| `REVIEW_REQUIRED` | `IN_PROGRESS` | `RESTART` | **Guard:** Requires explicit `authorizedRestart === true` | `ONBOARDING_SESSION_RESTARTED` |
| `APPROVAL_PENDING` | `APPROVED` | `APPROVE` | Valid approval basis recorded | `ONBOARDING_SESSION_APPROVED` |
| `APPROVAL_PENDING` | `REVIEW_REQUIRED` | `REJECT_APPROVAL` | Rejection notes provided | `ONBOARDING_APPROVAL_REJECTED` |
| `APPROVED` | `IN_PROGRESS` | `RESTART` | **Executive Guard:** Requires explicit `authorizedRestart === true` | `ONBOARDING_APPROVED_RESTARTED` |
| `EXPIRED` | `IN_PROGRESS` | `RESTART` | **Guard:** Requires explicit `authorizedRestart === true` | `ONBOARDING_EXPIRED_RESTARTED` |
| `ABANDONED` | `IN_PROGRESS` | `RESTART` | **Guard:** Requires explicit `authorizedRestart === true` | `ONBOARDING_ABANDONED_RESTARTED` |

### Guard & Skip Rule Specifications
1. **Assessment Skip Rule (`DEC-02` / `Section 3.1`):** Tenants on self-guided paths or tiers with disabled assessment can transition directly from `IN_PROGRESS` to `REVIEW_REQUIRED` via `SKIP_ASSESSMENT`.
2. **Restart Authority:** Transitions from `APPROVED`, `REVIEW_REQUIRED`, `EXPIRED`, or `ABANDONED` to `IN_PROGRESS` are strictly prohibited unless `authorizedRestart: true` is verified in the transition context.
3. **Optimistic Concurrency:** All session state changes enforce `row_version` matching. Version mismatch aborts with `OptimisticLockError`.

---

## 3. State Machine 2: `ProvisioningJob` Saga

Pure transition function implemented in `server/services/onboarding/ProvisioningStateMachine.ts` and orchestrated by `server/services/onboarding/saga/ProvisioningSaga.ts`.

### State Transition Table & Compensation Lifecycle
| Current State | Target State | Event Trigger | Guard Condition | Audit Action Emitted |
|---|---|---|---|---|
| `PENDING` | `PROVISIONING` | `START` | Entitlements verified | `PROVISIONING_JOB_STARTED` |
| `PENDING` | `FAILED` | `FAIL` | Pre-flight validation error | `PROVISIONING_JOB_FAILED` |
| `PROVISIONING` | `COMPLETED` | `SUCCEED` | All saga steps successfully committed | `PROVISIONING_JOB_COMPLETED` |
| `PROVISIONING` | `FAILED` | `FAIL` | Any step execution error | `PROVISIONING_JOB_FAILED` |
| `FAILED` | `PROVISIONING` | `RETRY` | **Retry Cap Guard:** `attemptCount < maxAttempts` (default 3) | `PROVISIONING_JOB_RETRIED` |
| `FAILED` | `COMPENSATING` | `START_COMPENSATION` | Compensation rollback triggered | `PROVISIONING_COMPENSATION_STARTED` |
| `COMPENSATING` | `FAILED` | `COMPENSATION_COMPLETE` | All executed steps compensated in reverse | `PROVISIONING_COMPENSATED` |
| `COMPLETED` | `COMPLETED` | `START` / `SUCCEED` | **Terminal Idempotency:** Returns cached job result | *(Cached response)* |

### Saga Step Inventory & Compensation Ordering
Discovered from existing provisioning paths in A7:
1. `INITIALIZE_PROGRAMS` $\leftrightarrow$ Compensate: Purge program record
2. `INITIALIZE_CONTROLS` $\leftrightarrow$ Compensate: Purge framework control associations
3. `INITIALIZE_PROCESSES` $\leftrightarrow$ Compensate: Purge tenant process catalog
4. `INITIALIZE_APPLICATIONS` $\leftrightarrow$ Compensate: Purge system inventory items
5. `ACTIVATE_MODULES` $\leftrightarrow$ Compensate: Deactivate modules in `tenant_module_activations`

---

## 4. State Machine 3: `TenantLifecycle` (External System)

Governs macroscopic operational state in the existing platform. Read-only in onboarding.
* `PROVISIONING` $\rightarrow$ `ACTIVE` $\rightarrow$ `SUSPENDED` $\rightarrow$ `ARCHIVED`

---

## 5. Audit Ledger Transactional Invariants
* Every mutating state transition executes in an atomic SQLite transaction alongside the entity update.
* Hash-chained audit event written to `platform_audit_ledger`.
* Failed transitions roll back the transaction entirely, guaranteeing zero phantom audit events.

---

## 6. State Machine 4: `QuestionnaireVersion` Lifecycle (ONB-4)

Governs the versioned lifecycle of questionnaire definitions and packs. Implemented as a pure state transition function in `server/services/onboarding/questionnaire/domain/QuestionnaireVersionStateMachine.ts`.

```
[QuestionnaireVersion Lifecycle]
 ┌──────────────┐
 │    DRAFT     │◄───────────────────┐
 └──────┬───────┘                    │
        │ (SUBMIT_FOR_REVIEW)        │ (REJECT with reason)
 ┌──────▼───────┐                    │
 │ UNDER_REVIEW │────────────────────┘
 └──────┬───────┘
        │ (APPROVE: segregation of duties)
 ┌──────▼───────┐
 │   APPROVED   │
 └──────┬───────┘
        │ (PUBLISH: content-hash & immutable freeze)
 ┌──────▼───────┐
 │  PUBLISHED   │ (IMMUTABLE — application & DB write refusal)
 └──────┬───────┘
        │ (DEPRECATE)
 ┌──────▼───────┐
 │  DEPRECATED  │ (In-flight sessions pinned; no new sessions)
 └──────┬───────┘
        │ (ARCHIVE)
 ┌──────▼───────┐
 │   ARCHIVED   │ (Terminal read-only historical archive)
 └──────────────┘
```

### State Transition Table & Guard Rules
| Current State | Target State | Event Trigger | Guard Conditions | Emitted Audit Action |
|---|---|---|---|---|
| `DRAFT` | `UNDER_REVIEW` | `SUBMIT_FOR_REVIEW` | Condition graph valid (no cycles, no dangling refs); questions > 0; author ID present. | `QUESTIONNAIRE_SUBMITTED_FOR_REVIEW` |
| `UNDER_REVIEW` | `APPROVED` | `APPROVE` | **Segregation of Duties Guard:** `reviewerId !== authorId` (or flagged per DEC-06 single-person fallback); review checklist recorded. | `QUESTIONNAIRE_VERSION_APPROVED` |
| `UNDER_REVIEW` | `DRAFT` | `REJECT` | Rejection reason string provided (min 10 chars). | `QUESTIONNAIRE_VERSION_REJECTED` |
| `APPROVED` | `PUBLISHED` | `PUBLISH` | **Publisher Guard:** Authorized publisher role; canonical SHA-256 computed; immutable lock applied. | `QUESTIONNAIRE_VERSION_PUBLISHED` |
| `PUBLISHED` | `DEPRECATED` | `DEPRECATE` | Successor version specified (or end-of-life reason provided). In-flight sessions remain pinned. | `QUESTIONNAIRE_VERSION_DEPRECATED` |
| `DEPRECATED` | `ARCHIVED` | `ARCHIVE` | Zero active in-progress assessment sessions referencing this version. | `QUESTIONNAIRE_VERSION_ARCHIVED` |

### Immutability Invariant:
* Transition to `PUBLISHED` generates a SHA-256 content digest of all questions, options, and conditions.
* Once in `PUBLISHED`, `DEPRECATED`, or `ARCHIVED`, any update, delete, or option modification is rejected with `VersionImmutabilityError` across domain, repository, and API layers.
* Edits require creating a new `DRAFT` version with an incremented semantic version number.

---

## 7. State Machine 5: `AssessmentSession` Lifecycle (ONB-4)

Governs individual tenant assessment execution sessions (serving onboarding, framework discovery, vendor assessments, or maturity assessments). Implemented in `server/services/onboarding/questionnaire/domain/AssessmentSessionStateMachine.ts`.

```
[AssessmentSession Lifecycle]
 ┌──────────────┐
 │ IN_PROGRESS  │◄───────────────────┐
 └──────┬───────┘                    │
        │                            │
        ├──(SUBMIT: all req. ok)──┐  │ (REOPEN: creates new revision)
        │                         │  │
        │ (ABANDON)               ▼  │
 ┌──────▼───────┐          ┌─────────┴─────┐
 │  ABANDONED   │          │   SUBMITTED   │ (LOCKED: immutable snapshot)
 └──────────────┘          └───────────────┘
```

### State Transition Table & Concurrency Guards
| Current State | Target State | Event Trigger | Guard Conditions | Emitted Audit Action |
|---|---|---|---|---|
| `IN_PROGRESS` | `SUBMITTED` | `SUBMIT` | All applicable required questions answered (`gapCount === 0`); immutable `AssessmentSnapshot` and `AssessmentResult` generated. | `ASSESSMENT_SESSION_SUBMITTED` |
| `IN_PROGRESS` | `ABANDONED` | `ABANDON` | Actor confirmation recorded; reason provided. | `ASSESSMENT_SESSION_ABANDONED` |
| `SUBMITTED` | `IN_PROGRESS` | `REOPEN` | Authorized assessor or admin; creates incremented `revision`, preserving prior submitted snapshot immutably. | `ASSESSMENT_SESSION_REOPENED` |

### Concurrency & Scope Rules:
1. Every state mutation checks optimistic lock `rowVersion`. Mismatches emit HTTP 409 `OptimisticLockError`.
2. Submitted sessions are completely read-only.
3. Every assessment session carries a required `scope` (`organizationUnit`, `businessUnit`, or `country`) to guarantee multi-unit tenant isolation.

