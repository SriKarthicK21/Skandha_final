# SKANDA GUIDED GRC EXPERIENCE (AGX) — Test Strategy & Quality Verification Plan

| Field | Value |
|---|---|
| Document ID | `AGX-0-TST-001` |
| Title | Quality Engineering Strategy, Deterministic Test Suites & CI Claims Scanner |
| Phase | `[AGX-0]` Design Gate |
| Status | Approved Verification Strategy |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 12 |

---

## 1. Quality Engineering Principles & Test Pyramid

The Guided GRC Experience governs high-stakes enterprise compliance representations, digital signatures, and regulatory terminology. Verification must be absolute, automated, and mathematically verifiable.

```
                  / \
                 /   \      E2E Journey Acceptance (AGX-5)
                / E2E \     - 7 Customer Personas & 5 Negative Journeys
               /-------\
              /         \   Integration & Security Suites (AGX-2 / AGX-4)
             /   INT     \  - SoD Enforcement, Gateway Mode P Seam, DB Integrity
            /-------------\
           /               \ Unit & Deterministic Suites (AGX-1 / AGX-2)
          /      UNIT       \- Generator Pure Function, Variable Resolution
         /-------------------\- CI Claims Scanner, 10 Terminology Equivalences
```

---

## 2. Test Suites & Verification Levels

### 2.1 Deterministic Generator Test Suite (`tests/agx/document-generator.test.ts`)
* **Pure Invariance Test:** Run `generateDraft()` 100 times with identical inputs; assert SHA-256 digest of output Markdown is 100% identical on every execution.
* **Variable Interpolation Test:** Assert all `{{tenant.*}}` and `{{answers.*}}` fields render accurately.
* **Missing Variable Gap Handling:** Pass incomplete questionnaire; verify output renders `[TO BE CONFIRMED – <label> not provided]` and `unresolvedPlaceholders` array contains exact missing fields.
* **Conditional Logic Test:** Assert sections governed by boolean flags (e.g. `uses_byod`, `subject_to_gdpr`) appear or disappear deterministically.
* **No AI Seam Test:** Verify deterministic generator executes with zero network I/O and zero dependency on AI Gateway.

### 2.2 Dual Terminology & Meaning Equivalence Test (`tests/agx/terminology.test.ts`)
* **Vocabulary Integrity:** Verify all 10 seed term pairs are present and valid.
* **Equivalence Sign-off:** Assert every term pair has `meaningEquivalenceReview.equivalenceVerdict === 'EQUIVALENT'`.
* **Search Token Coverage:** Verify search indexing maps both professional and beginner terms to identical target keys.
* **Multi-Locale Fallback:** Query missing locale strings; verify graceful fallback to canonical English (`en`).

### 2.3 Automated CI Claims Scanner (`tests/ci/claims-scanner.test.ts`)
* **Positive Violation Test:** Feed synthetic strings containing forbidden claims ("100% compliant", "guaranteed audit ready", "autonomous copilot"); verify scanner detects all violations and exits with code 1.
* **Clean Baseline Test:** Scan production codebase; assert zero violations in newly authored AGX components.
* **Remediation Feedback Test:** Verify error report prints line numbers and specific replacement phrasing from `CLAIMS_POLICY.md`.

### 2.4 Governance & SoD Enforcement Test (`tests/agx/policy-governance.test.ts`)
* **Self-Approval Rejection:** User A authors draft; User A attempts approval; assert `SEGREGATION_OF_DUTIES_VIOLATION` is thrown and policy status remains `IN_REVIEW`.
* **Independent Approval:** User B (holding `ROLE_COMPLIANCE_OFFICER`) approves draft; assert status transitions to `APPROVED` and audit ledger entry is created.
* **Tamper Proofing:** Mutate published policy content directly in database; run verification audit; assert integrity digest mismatch is flagged.

### 2.5 End-to-End Customer Journey Acceptance (`tests/agx/journey-acceptance.test.ts`)
* Implements test fixtures verifying Scenarios 1 to 7 and Negative Journeys NEG-01 to NEG-05 as detailed in `JOURNEY_ACCEPTANCE_MATRIX.md`.

---

## 3. Test Execution Commands & Tooling

```powershell
# Run Terminology & Claims Unit Tests
npx tsx tests/agx/terminology.test.ts
npx tsx tests/ci/claims-scanner.test.ts

# Run Deterministic Generator Test Suite
npx tsx tests/agx/document-generator.test.ts

# Run Policy Governance & SoD Integration Tests
npx tsx tests/agx/policy-governance.test.ts

# Run Full Journey Acceptance Suite (AGX-5)
npx tsx tests/agx/journey-acceptance.test.ts
```
