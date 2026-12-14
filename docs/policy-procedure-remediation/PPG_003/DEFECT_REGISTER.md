# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### MASTER DEFECT & FINDINGS REGISTER (PPG-003)

**Document Reference:** SKANDA-PPG-DEF-003  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  
**Evaluation Status:** **ALL FINDINGS RESOLVED & VERIFIED** (Zero Open CRITICAL or HIGH Findings)  

---

## 1. FINDING STATUS LADDER & CLASSIFICATION

In accordance with Section 1.2:
- Status Ladder: `SUSPECTED` ➔ `REPRODUCED` ➔ `ROOT_CAUSE_CONFIRMED` ➔ `FIXED_VERIFIED`.
- Severity Tiers: `CRITICAL` (blocks acceptance), `HIGH` (blocks acceptance), `MEDIUM`, `LOW`.

---

## 2. PPG-003 DEFECTS REGISTER

### 2.1 Finding PPG3-D-001 (Severity: HIGH)
- **Title:** Automatic Silent Fallback to Template Content in Implicit Generation Mode
- **Component:** `server/policyGenerationRoutes.ts` (lines 603–613)
- **Status:** **FIXED_VERIFIED**
- **Evidence:** Code inspection revealed that when `body.mode` was not explicitly `'live'`, a failure during the live LLM call was caught in a try/catch block that silently executed `generateDeterministicPolicy()` and returned `HTTP 200 OK` with `fallbackTriggered: true`.
- **Business & Security Impact:** Falsifies execution outcome. The client is not informed that live frontier AI failed, and the tenant receives synthetic template content without having explicitly authorized a fallback.
- **Root Cause:** Developer convenience fallback logic left active in default execution branch.
- **Remediation:** Removed automatic fallback. When live generation is requested or implicit live mode fails, the server fails closed, returning `HTTP 503 Service Unavailable` with `error: 'PROVIDER_UNAVAILABLE'` or `'PROVIDER_QUOTA_EXHAUSTED'` and `templateFallbackAvailable: true`. Template generation is only executed when the client explicitly passes `mode: 'template'`.
- **Test Evidence:** `tests/policy-procedure-completion.test.ts` (Test 1).
- **Residual Risk:** Low. Documented in deployment guide.

### 2.2 Finding PPG3-D-002 (Severity: MEDIUM)
- **Title:** Absence of Programmatic Policy–Procedure Linkage and Outdated Procedure Detection
- **Component:** `server/services/PolicyGovernanceEngine.ts`
- **Status:** **FIXED_VERIFIED**
- **Evidence:** Procedure generation occurred in isolation. Although `detectDocumentationConflicts()` detected conflicting statements, procedures did not record the specific version or hash of their parent policy, preventing automated detection of outdated SOPs when policies were revised.
- **Business & Compliance Impact:** ISO 27001 Clause 5.3 and SOC 2 CC5.3 require operational procedures to stay synchronized with overarching security policies. Stale procedures lead to operational compliance drift.
- **Root Cause:** Parent policy version was not linked in the procedure generation route.
- **Remediation:** Implemented `PolicyProcedureRelationship` entity in `PolicyGovernanceEngine.ts`. Binds child procedures to parent policy ID, version, and content hash. Implemented `detectOutdatedProcedures()`, `detectOrphanProcedures()`, and `calculateDocumentedCoverage()`.
- **Test Evidence:** `tests/policy-procedure-completion.test.ts` (Tests 4, 5, 6).
- **Residual Risk:** None.

### 2.3 Finding PPG3-D-003 (Severity: LOW)
- **Title:** Evaluator Scoring Bias on Empty Document Stubs
- **Component:** `server/services/PolicyQualityEngine.ts` (lines 220–250)
- **Status:** **FIXED_VERIFIED**
- **Evidence:** In `PolicyQualityEngine.ts`, clarity, internal consistency, and enforceability started at default baseline scores of 95–100%. An empty document stub (`{}`) containing zero text triggered zero passive word or placeholder deductions, causing the empty stub to score 53% (higher than a sparse document containing text and placeholders at 52%).
- **Business Impact:** Undermines mathematical monotonicity of the automated quality evaluator.
- **Root Cause:** Evaluator rules only deducted points for bad words; they did not penalize the complete absence of text.
- **Remediation:** Added empty-text guardrails across D2 (Clarity), D3 (Consistency), D4 (Enforceability), and D8 (Feasibility) so that documents with zero content score 0% on text dimensions. Empty stub score fell from 53% to 34%, restoring strict monotonic discrimination ($97\% > 77\% > 55\% > 52\% > 34\%$).
- **Test Evidence:** `tests/policy-procedure-completion.test.ts` (Test 7).
- **Residual Risk:** None.

---

## 3. HISTORICAL DEFECT CROSSWALK (PPG-001 & PPG-002)

| Legacy Finding ID | Origin | Title | Resolution Status in PPG-003 | Current Regression Suite |
|---|---|---|---|---|
| **PPG-F-01** | PPG-001 | Unhandled Exception When LLM Key Unset | **FIXED_VERIFIED** | `tests/policy-procedure-reproduction.test.ts` (Test 1) |
| **PPG-F-02** | PPG-001 | Missing Procedure Generation Endpoint | **FIXED_VERIFIED** | `tests/policy-procedure-reproduction.test.ts` (Test 2) |
| **PPG-F-03** | PPG-001 | Hardcoded Singapore FinTech Context | **FIXED_VERIFIED** | `tests/policy-procedure-generation.test.ts` (Test 1) |
| **PPG-F-04** | PPG-001 | Publication Gate Unenforced on Placeholders | **FIXED_VERIFIED** | `tests/policy-procedure-reproduction.test.ts` (Test 3) |
| **PPG2-D-001** | PPG-002 | Silent Fallback to Stub Without Disclosure | **FIXED_VERIFIED** | `tests/policy-procedure-completion.test.ts` (Test 1) |
| **PPG2-D-002** | PPG-002 | Evaluator Inability to Discriminate Context | **FIXED_VERIFIED** | `tests/policy-procedure-completion.test.ts` (Test 7) |
| **PPG2-D-003** | PPG-002 | Vacuous Assertions in Reproduction Suite | **FIXED_VERIFIED** | `tests/policy-procedure-reproduction.test.ts` (Asserts verified) |
| **PPG2-D-004** | PPG-002 | Export Test Evaluated Synthetic Mock Only | **FIXED_VERIFIED** | `tests/policy-procedure-generation.test.ts` (Test 7) |
| **PPG2-D-005** | PPG-002 | Shared Live Monitoring Store Test Collision | **FIXED_VERIFIED** | `tests/live-monitoring-data-integrity.test.ts` (12/12 passing) |
