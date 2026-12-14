# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### DEFECT REGISTER & REMEDIATION MATRIX (v2)

**Document Reference:** SKANDA-PPG-REG-001  
**Execution Reference:** SKANDA-PPG-001 (Stages 0 to 9)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. COMPREHENSIVE DEFECT REGISTER & CLOSURE STATUS

| Defect ID | Severity | Category | Affected Component | Root Cause Summary | Verification Test | Status |
|---|---|---|---|---|---|---|
| **PPG-F-01** | **CRITICAL** | Generation Availability | `server/policyGenerationRoutes.ts` | Hard-crash (HTTP 500) when `GEMINI_API_KEY` was unset or quota exhausted; lack of deterministic enterprise stub provider. | `tests/policy-procedure-reproduction.test.ts` (Test 1) & `tests/policy-procedure-generation.test.ts` (Test 1) | **REMEDIATED_AND_VERIFIED** |
| **PPG-F-02** | **HIGH** | Functional Gap | `server/policyGenerationRoutes.ts` | Procedure generation endpoint (`POST /generate-procedure`) was absent (HTTP 404). | `tests/policy-procedure-reproduction.test.ts` (Test 2) & `tests/policy-procedure-generation.test.ts` (Test 2) | **REMEDIATED_AND_VERIFIED** |
| **PPG-F-03** | **HIGH** | Data Persistence | `server/policyGenerationRoutes.ts` | Generated policy JSON was returned over wire but never persisted into `policyGovernanceEngine` document register. | `tests/policy-procedure-generation.test.ts` (Test 1 & 2) | **REMEDIATED_AND_VERIFIED** |
| **PPG-F-04** | **HIGH** | Governance Quality Gate | `server/services/PolicyGovernanceEngine.ts` | Publication quality gate failed to inspect content for or block unresolved `NEEDS_CLIENT_INPUT` placeholders. | `tests/policy-procedure-reproduction.test.ts` (Test 3) & `tests/policy-procedure-generation.test.ts` (Test 4) | **REMEDIATED_AND_VERIFIED** |
| **PPG-F-05** | **MEDIUM** | Export Integrity | `server/services/PolicyDocxGenerator.ts` & `server/services/EnterpriseDocumentationEngine.ts` | Export rendering lacked mandatory `"DRAFT – NOT APPROVED"` callout banner for unapproved drafts. | `tests/policy-procedure-generation.test.ts` (Test 7) | **REMEDIATED_AND_VERIFIED** |

---

## 2. DETAILED REMEDIATION RECORDS

### 2.1 PPG-F-01: Deterministic Enterprise Provider Stub
- **File Modified:** `server/policyGenerationRoutes.ts`
- **Correction:** Implemented `generateDeterministicPolicy` and fallback mechanics. When `GEMINI_API_KEY` is not present, or in stub mode (`mode: 'stub'` or `process.env.SKANDA_LLM_STUB === '1'`), or if Gemini API call throws (e.g. 429 quota or timeout), the system deterministically generates a complete, professional, 12-section ISO 27001:2022 policy document with full RACI matrix, control crosswalk, and appendices.
- **Verification Evidence:** `tests/policy-procedure-reproduction.test.ts` Test 1 returned HTTP 200 with complete data structure.

### 2.2 PPG-F-02: Procedure Generation Endpoint (`POST /api/v1/ai/generate-procedure`)
- **File Modified:** `server/policyGenerationRoutes.ts`
- **Correction:** Implemented `POST /generate-procedure` supporting structured SOP generation. Returns discrete executable procedure steps with `stepNumber`, `actor`, `system`, `action`, `expectedOutput`, `evidenceProduced`, and `policyRequirementRef`.
- **Verification Evidence:** `tests/policy-procedure-reproduction.test.ts` Test 2 returned HTTP 200; `tests/policy-procedure-generation.test.ts` Test 2 validated 5 structured execution steps.

### 2.3 PPG-F-03: Automatic Document Register Persistence
- **File Modified:** `server/policyGenerationRoutes.ts`
- **Correction:** Both `/generate-policy` and `/generate-procedure` invoke `policyGovernanceEngine.createDocument(...)` to automatically persist drafts under status `'DRAFT'` with initial version `'1.0.0-DRAFT'`, computing SHA-256 version integrity digests and binding them to the governance lifecycle.
- **Verification Evidence:** `tests/policy-procedure-generation.test.ts` Test 1 & 2 verified presence and retrieval from `policyGovernanceEngine.getDocument()`.

### 2.4 PPG-F-04: Publication Quality Gate for Unresolved Placeholders
- **File Modified:** `server/services/PolicyGovernanceEngine.ts`
- **Correction:** Added regex inspection (`/NEEDS_CLIENT_INPUT/i.test(contentStr)`) in `validatePublicationQualityGate`. If any placeholder remains unresolved, publication is strictly blocked with an explanatory reason.
- **Verification Evidence:** `tests/policy-procedure-reproduction.test.ts` Test 3 & `tests/policy-procedure-generation.test.ts` Test 4 confirmed `gateResult.passed === false` and blocker logged.

### 2.5 PPG-F-05: Draft Export Warning Callouts
- **Files Modified:** `server/services/PolicyDocxGenerator.ts`, `server/services/EnterpriseDocumentationEngine.ts`
- **Correction:** Implemented `⚠️ DRAFT – NOT APPROVED FOR OPERATIONAL USE` callout banners in Markdown, HTML, and DOCX exports for all documents where `status !== 'PUBLISHED'`. Added automatic extraction and display of open `NEEDS_CLIENT_INPUT` items.
- **Verification Evidence:** `tests/policy-procedure-generation.test.ts` Test 7 verified presence of draft warning in generated Markdown and DOCX buffers.
