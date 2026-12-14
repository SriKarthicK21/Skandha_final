# SKANDA ADAPTIVE TENANT ONBOARDING — Questionnaire Architecture & Semantic Contract
## Unified Engine Architecture, Three-Valued Logic, Branch Invalidation & Reuse Model

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Intelligent Tenant Onboarding |
| Phase | `ONB-4` (Enterprise Dynamic Questionnaire and Organizational Assessment Engine) |
| Document ID | `SKD-ONB-ARCH-004` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Sections 1, 3, 5) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, Security Architect |
| Status | **AUTHORITATIVE SEMANTIC CONTRACT & ARCHITECTURAL SPECIFICATION** |

---

## 1. Architectural Philosophy & Core Principles

The SKANDA Assessment Engine is built upon a fundamental architectural principle:
**Ask only what is strictly relevant to the customer's business, and use earlier answers to deterministically decide what to ask next.**

Every question shown, skipped, or scored must be explainable, reproducible, and verifiable.

### The Five Architectural Separation Invariants
The engine strictly enforces architectural and semantic separation across five distinct evaluation concepts:
1. **Assessment Completeness:** Mathematical percentage of applicable questions that have affirmative or recorded answers.
2. **Self-Declared Practice Maturity:** Qualitative, self-declared practice maturity (Levels 0 through 5) based strictly on affirmative customer declarations.
3. **Control Effectiveness:** Operational effectiveness of underlying security controls (`NOT_ASSESSED` in ONB-4; requires independent audit and control testing).
4. **Compliance Status:** Legal and regulatory compliance standing (`NOT_ASSESSED` in ONB-4; requires formal certification or legal opinion).
5. **Risk Exposure:** Qualitative prompts and flags highlighting practice omissions or high-exposure activities (never presented as actuarial or quantitative risk ratings).

> [!IMPORTANT]
> Under no circumstances may completeness, maturity, control effectiveness, or compliance status be merged into a single composite score or inferred from one another.

---

## 2. Formal Semantic Contract (§3)

### 2.1 Answer States
An answer stored within an assessment session must occupy exactly one of the following five states:

| Answer State | Description | In Completeness? | In Scoring? | Restorable? |
|---|---|---|---|---|
| `UNANSWERED` | The question is applicable, but no response has been recorded. | Counted as gap | Excluded (never Level 0) | N/A |
| `ANSWERED` | The respondent supplied a valid, schema-validated answer. | Yes | Yes (if affirmative) | N/A |
| `NOT_SURE` | Valid, recorded answer indicating the respondent does not know. | Yes (answered) | Excluded (never Level 0) | N/A |
| `DECLINED` | The respondent explicitly opted not to answer (if permitted). | Yes (answered) | Excluded (never Level 0) | N/A |
| `INACTIVE` | Answer was recorded earlier, but a change to a controlling answer rendered the branch non-applicable. | Excluded | Excluded | **Yes** (restores if branch reactivates) |

### 2.2 Question Applicability States
At any point in time during an assessment session, every defined question has exactly one applicability state:

| Applicability State | Definition | Client Presentation | Server Save Rule |
|---|---|---|---|
| `APPLICABLE` | All conditions evaluated to `TRUE`. | Rendered as active input | Allowed |
| `NOT_APPLICABLE` | A controlling condition evaluated to `FALSE`. | Collapsed read-only view with human-readable reason | **Rejected with HTTP 422** |
| `PENDING_DEPENDENCY` | A controlling condition evaluated to `UNKNOWN` and condition declares `onUnknown: 'PENDING_DEPENDENCY'`. | Hidden (awaiting parent answer) | **Rejected with HTTP 422** |
| `OUTSTANDING` | Sub-state of `APPLICABLE` where the answer state is `UNANSWERED`. | Highlighted required item | N/A |

---

## 3. Three-Valued Condition Logic & Truth Tables

Real-world assessments operate under incomplete information. A simple boolean `true`/`false` model fails when dependencies have not yet been reached or when respondents answer "Not Sure". The SKANDA Condition Engine implements formal Kleene Three-Valued Logic (`TRUE`, `FALSE`, `UNKNOWN`).

### 3.1 Unknown Derivation
A condition reference to a question evaluates to `UNKNOWN` if:
1. The target question is `UNANSWERED` (or not yet encountered in the wizard sequence).
2. The target question received a `NOT_SURE` answer.
3. The target question's answer is `INACTIVE`.

### 3.2 Kleene Truth Tables

#### Logical AND (`∧`)
| Operand A | Operand B | Result |
|---|---|---|
| `TRUE` | `TRUE` | `TRUE` |
| `TRUE` | `FALSE` | `FALSE` |
| `TRUE` | `UNKNOWN` | `UNKNOWN` |
| `FALSE` | `TRUE` | `FALSE` |
| `FALSE` | `FALSE` | `FALSE` |
| `FALSE` | `UNKNOWN` | `FALSE` |
| `UNKNOWN` | `TRUE` | `UNKNOWN` |
| `UNKNOWN` | `FALSE` | `FALSE` |
| `UNKNOWN` | `UNKNOWN` | `UNKNOWN` |

*Rule:* If any operand is `FALSE`, the conjunction is definitively `FALSE` regardless of unknown inputs.

#### Logical OR (`∨`)
| Operand A | Operand B | Result |
|---|---|---|
| `TRUE` | `TRUE` | `TRUE` |
| `TRUE` | `FALSE` | `TRUE` |
| `TRUE` | `UNKNOWN` | `TRUE` |
| `FALSE` | `TRUE` | `TRUE` |
| `FALSE` | `FALSE` | `FALSE` |
| `FALSE` | `UNKNOWN` | `UNKNOWN` |
| `UNKNOWN` | `TRUE` | `TRUE` |
| `UNKNOWN` | `FALSE` | `UNKNOWN` |
| `UNKNOWN` | `UNKNOWN` | `UNKNOWN` |

*Rule:* If any operand is `TRUE`, the disjunction is definitively `TRUE` regardless of unknown inputs.

#### Logical NOT (`¬`)
| Operand A | Result |
|---|---|
| `TRUE` | `FALSE` |
| `FALSE` | `TRUE` |
| `UNKNOWN` | `UNKNOWN` |

### 3.3 The `onUnknown` Declaration
Every condition declaration can declare an `onUnknown` resolution directive:
* `PENDING_DEPENDENCY` (Default): The question remains hidden and non-applicable until the controlling question is answered.
* `SHOW`: The question is rendered immediately if its controlling question evaluates to `UNKNOWN`. This allows questions designed for uncertain states (e.g., "Do you need help identifying your data processing locations?") to trigger when the parent answer is `NOT_SURE`.

---

## 4. Branch State Management: Retention & Restoration

Traditional web forms silently delete child answers when a parent toggle is switched off. If a user toggles "Cloud Infrastructure" to "No" by mistake, all previously entered AWS account details, regions, and VPC configs are erased.

### 4.1 Inactivation Protocol
When a controlling response changes:
1. The engine computes the new applicability graph.
2. Questions transitioning from `APPLICABLE` to `NOT_APPLICABLE` do **not** have their responses deleted.
3. Their responses are transitioned to state `INACTIVE`:
   - `status = 'INACTIVE'`
   - `inactivatedAt = '<UTC_TIMESTAMP>'`
   - `inactivatedReason = 'Controlling question [q_cloud_used] changed to NO'`
4. Inactive responses are strictly excluded from completeness calculations, scoring models, and snapshot exports.

### 4.2 Restoration Protocol
If the user switches the controlling response back (e.g., changing "Cloud Infrastructure" back to "Yes"):
1. The engine evaluates the condition graph; dependent questions transition back to `APPLICABLE`.
2. Any previously recorded response for that question with `status = 'INACTIVE'` is automatically transitioned back to `status = 'ANSWERED'`.
3. The UI restores the user's previously entered values with a helpful banner: *"Restored prior response recorded on 2026-11-19."*
4. No re-keying is required.

---

## 5. Answer Provenance & Cross-Pack Reuse

### 5.1 Answer Provenance Register
Every recorded answer maintains a strict cryptographic provenance tag:

| Provenance Tag | Source | Human Confirmation Required? |
|---|---|---|
| `CUSTOMER_DECLARED` | Explicitly typed or selected by customer in UI. | No (primary declaration) |
| `CUSTOMER_CONFIRMED` | Pre-populated or reused answer explicitly approved by customer. | Yes (recorded with timestamp & actor) |
| `SYSTEM_DERIVED` | Inferred deterministically by engine rules from profile data. | Yes (cannot be scored until confirmed) |
| `REUSED_FROM_PRIOR_ANSWER` | Reused from another question pack using canonical `questionKey`. | Yes (must be displayed for confirmation) |
| `UNKNOWN` | Field has not been answered. | N/A |

### 5.2 Canonical Key Reuse: Ask Once, Reuse Everywhere
A major source of user fatigue in GRC assessments is answering identical questions across multiple frameworks (e.g., ISO 27001 Access Control vs SOC 2 CC6.1 Logical Access).

The engine implements canonical `questionKey` abstraction:
1. Every question definition declares both a pack-local `id` (e.g., `iso27001_a9_mfa`) and a stable canonical `questionKey` (e.g., `sec.auth.mfa_enforced`).
2. When starting an assessment or loading a stage, the engine scans the tenant's active answer store for matching `questionKey` entries.
3. Reused answers are populated if and only if:
   - Same `tenantId`.
   - Same `scope` (organization unit, BU, or country).
   - Age of answer does not exceed the question's `reviewAfterDays` threshold.
   - Semantic version of the question definition is backward-compatible.
4. **Boundary Guard:** Reuse NEVER crosses tenants or scopes. Reused answers are marked `REUSED_FROM_PRIOR_ANSWER` and require confirmation.

---

## 6. Immutability & Concurrency Model

### 6.1 Publication Immutability
1. Once a `QuestionnaireVersion` transitions to `PUBLISHED`, its entire question definition graph is serialized, canonicalized (sorted keys), and hashed with SHA-256.
2. The publication record records `contentHash`, `publishedAt`, `publishedBy`, and `approvedBy`.
3. Application-level write refusal is enforced at the domain service layer, repository layer, and REST route layer. Any attempt to mutate a published version emits HTTP 403 `FORBIDDEN_VERSION_IMMUTABLE`.

### 6.2 Assessment Session Optimistic Concurrency
1. `AssessmentSession` and `AssessmentResponse` records maintain a monotonic integer `revision` and `rowVersion`.
2. Every mutating request must submit an `If-Match: "<rowVersion>"` header or payload property.
3. Concurrent writes with stale versions fail closed with HTTP 409 `CONFLICT`.
4. Idempotent replays with an identical `Idempotency-Key` return the cached response without re-evaluating mutations.
