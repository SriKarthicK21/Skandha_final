# SKANDA QUESTIONNAIRE VERSIONING — Lifecycle, Immutability & Carry-Forward Architecture

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase | `[ONB-4]` Enterprise Dynamic Questionnaire & Organizational Assessment Engine |
| Document ID | `SKD-ONB-VER-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Section 4 & Section 7.2) |
| Author | Principal Enterprise SaaS Architect, Principal Cryptographic & Security Engineer |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE VERSIONING & REPRODUCIBILITY SPECIFICATION** |

---

## 1. Architectural Overview & Invariants

In an enterprise GRC and audit platform, questionnaire definitions and tenant assessment responses are authoritative legal artifacts. They cannot be silently mutated, overwritten, or retroactively edited. 

To guarantee absolute integrity and audit defensibility, the Skanda Questionnaire Engine implements three structural pillars:
1. **Cryptographic Pack Fingerprinting:** Every questionnaire pack version is identified by a deterministic canonical SHA-256 digest computed over its complete normalized structure.
2. **Dual Dual-State Machine Governance:** Strictly governed lifecycles for both Questionnaire Definitions (`QuestionnaireVersionStateMachine`) and Tenant Assessment Sessions (`AssessmentSessionStateMachine`).
3. **Deterministic Carry-Forward Protocol:** Explicit, auditable rules for transporting existing answers across questionnaire pack revisions, categorizing outcomes into `CARRIED`, `CARRIED_NEEDS_CONFIRMATION`, or `DROPPED_WITH_REASON`.

---

## 2. Questionnaire Version State Machine

### 2.1 State Hierarchy & Allowed Transitions

```
                    [ DRAFT ]
                        |
                        | (SUBMIT_FOR_REVIEW)
                        v
                  [ IN_REVIEW ] <---+
                        |           | (REJECT_CHANGES)
                        | (APPROVE) |
                        v           |
                   [ APPROVED ] ----+
                        |
                        | (PUBLISH)  <-- Segregation of Duties Enforced!
                        v
                   [ PUBLISHED ]
                        |
                        | (DEPRECATE)
                        v
                  [ DEPRECATED ]
                        |
                        | (ARCHIVE)
                        v
                   [ ARCHIVED ]
```

### 2.2 Transition Rules & Guards
* **DRAFT -> IN_REVIEW (`SUBMIT_FOR_REVIEW`):** Requires at least 1 valid section and 1 valid question. All question condition graphs must be validated without cycles or forward references.
* **IN_REVIEW -> APPROVED (`APPROVE`):** Approver identity must be recorded.
* **IN_REVIEW -> DRAFT (`REQUEST_REVISIONS`):** Returns the pack to draft status for author corrections.
* **APPROVED -> PUBLISHED (`PUBLISH`):** 
  * **Segregation of Duties (SoD) Invariant:** The actor publishing the pack version **must not** be the author who created or last modified it. `assertCanPublish(author, publisher)` raises `PublicationSegregationError` if `author === publisher`.
  * **Digest Locking:** The canonical SHA-256 digest is permanently stamped.
* **PUBLISHED -> DEPRECATED (`DEPRECATE`):** Marked when a newer pack supersedes it. Existing active assessments may continue to read it, but new assessments default to the newer version.
* **DEPRECATED -> ARCHIVED (`ARCHIVE`):** Terminal archival state for historical audits.

### 2.3 Write Refusal & Immutability Enforcement
Once a pack reaches `PUBLISHED`, `DEPRECATED`, or `ARCHIVED` status:
* Direct updates to questions, options, guidance, conditions, or metadata are strictly refused.
* The repository and domain services throw `ImmutabilityWriteRefusalError` on any mutation attempt.
* Any change requires creating a new `DRAFT` version with an incremented semantic version (e.g., `1.0.0` -> `1.1.0` or `2.0.0`).

---

## 3. Canonical SHA-256 Digest Calculation

To ensure reproducibility across programming languages and database engines, digest calculation follows a strict canonical serialization algorithm:

1. **Object Key Sorting:** All dictionary/object keys are sorted recursively in standard lexicographical ASCII order.
2. **Whitespace Stripping:** All unnecessary formatting whitespace, line breaks, and indentation are removed.
3. **Float & Integer Normalization:** Numbers are converted to their standard IEEE-754 decimal representation without trailing zeroes.
4. **Ordered Arrays:** Question arrays, option lists, and condition branches retain their authored semantic sequence.
5. **Hash Generation:** SHA-256 is computed over the UTF-8 encoded canonical JSON string.

```typescript
// Canonical digest generation formula
const canonicalJson = serializeCanonical(packDefinition);
const canonicalDigest = crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');
```

---

## 4. Assessment Session State Machine

### 4.1 State Flow & Transitions

```
               [ INITIALIZED ]
                      |
                      | (START_ASSESSMENT)
                      v
                [ IN_PROGRESS ] <---------------+
                      |                         |
                      | (COMPLETE_ASSESSMENT)   | (REOPEN_ASSESSMENT)
                      v                         |
                 [ COMPLETED ] -----------------+
                      |
                      | (CONFIRM_PROFILE)
                      v
                 [ CONFIRMED ] (Immutable Baseline)
                      |
                      +------------> [ SUPERSEDED ] (On New Assessment)
                      |
                      +------------> [ ABANDONED ] (On Cancellation)
```

### 4.2 Reopen & Confirmation Rules
* **IN_PROGRESS -> COMPLETED:** All applicable required questions must have valid non-empty responses. Inactive responses from disabled branches are ignored.
* **COMPLETED -> CONFIRMED:** Profile confirmation freezes responses into an immutable historical profile version record (`onb_profile_versions`).
* **COMPLETED -> IN_PROGRESS (`REOPEN_ASSESSMENT`):** Permitted only before formal profile confirmation if an auditor or administrator requires revisions. Emits audit action `assessment.reopened`.

---

## 5. Cross-Version Answer Carry-Forward Protocol

When an organization updates their assessment to a newer version of a questionnaire pack (e.g. migrating from `pack-fw-iso27001-v1` to `pack-fw-iso27001-v2`), the `VersioningEngine.carryForwardAnswers()` algorithm evaluates each previously stored answer against the new pack definition:

```
+-----------------------------------------------------------------------------------------+
| ANSWER CARRY-FORWARD DECISION MATRIX                                                    |
+------------------------+------------------------------------+---------------------------+
| Condition              | Outcome Status                     | Resulting Action          |
+------------------------+------------------------------------+---------------------------+
| Question ID & Options  | CARRIED                            | Answer preserved verbatim.|
| Identical              |                                    | Tag: CARRIED_OVER         |
+------------------------+------------------------------------+---------------------------+
| Question Text Changed  | CARRIED_NEEDS_CONFIRMATION         | Answer preserved; flagged |
| or Option Set Expanded |                                    | for explicit user review. |
+------------------------+------------------------------------+---------------------------+
| Question Type Mismatch | DROPPED_WITH_REASON                | Incompatible data type.   |
| (e.g. TEXT -> BOOLEAN) |                                    | Reason logged in audit.   |
+------------------------+------------------------------------+---------------------------+
| Question Removed from  | DROPPED_WITH_REASON                | Deprecated question.      |
| New Version            |                                    | Stored in historical log. |
+------------------------+------------------------------------+---------------------------+
```

### 5.1 Outcome Classification
1. **`CARRIED`:**
   * Question ID exists in target pack with matching `questionType` and compatible options.
   * Stored value is copied verbatim into the new assessment session.
   * Provenance tag updated to `CARRIED_OVER` with `carriedFromSessionId` and `carriedFromVersion`.
2. **`CARRIED_NEEDS_CONFIRMATION`:**
   * Question definition was materially revised or option choices were updated, but the existing answer remains syntactically valid.
   * Displayed to user with a visual indicator requiring explicit confirmation before final submission.
3. **`DROPPED_WITH_REASON`:**
   * The question was deprecated, removed, or experienced a breaking type change.
   * Answer is excluded from the active session but permanently preserved in the migration audit log with an explicit reason string.

---

## 6. Implementation Reference
* State Machines: [`server/services/onboarding/questionnaire/domain/QuestionnaireVersionStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/questionnaire/domain/QuestionnaireVersionStateMachine.ts) and [`server/services/onboarding/questionnaire/domain/AssessmentSessionStateMachine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/questionnaire/domain/AssessmentSessionStateMachine.ts)
* Versioning & Carry-Forward Engine: [`server/services/onboarding/questionnaire/VersioningEngine.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/onboarding/questionnaire/VersioningEngine.ts)
* Automated Test Suites: [`tests/onboarding/questionnaire-state-machines.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/questionnaire-state-machines.test.ts) and [`tests/onboarding/questionnaire-versioning.test.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/onboarding/questionnaire-versioning.test.ts)
