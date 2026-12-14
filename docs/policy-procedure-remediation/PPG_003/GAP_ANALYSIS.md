# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### GAP ANALYSIS REGISTER (PPG-003)

**Programme Reference:** SKANDA-PPG-003 (Enterprise Functional Completion & Operational Validation)  
**Parent Execution:** SKANDA-PPG-002  
**Evaluation Standard:** Directive Section 3.1 & Section 4 (Workstreams WS-01 through WS-12)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  

---

## 1. WORKSTREAM GAP CLASSIFICATION

Every requirement under Section 4 of Directive `SKANDA-PPG-003` has been audited against the active codebase:

| Workstream ID | Workstream Title & Scope | Classification | Supporting File & Evidence | Implementation Gap / Action Required |
|---|---|---|---|---|
| **WS-01** | Live AI Provider Verification | **EXISTS_PARTIAL** | `server/policyGenerationRoutes.ts` (lines 560-615); `@google/genai` integration. | **Gaps:** <br>1. Live provider calls are `BLOCKED` under current session invocation (no live credentials/budget authorized). <br>2. Automatic fallback in implicit mode caught upstream errors and returned template content without client consent. Must fail-closed returning HTTP 503.<br>3. Response contract requires formalization of `generationMode` and `generationStatus`. |
| **WS-02** | Organizational Intelligence Integration | **EXISTS_VERIFIED** | `server/services/OrganizationalDiscoveryEngine.ts`; `server/policyGenerationRoutes.ts` (`buildPrompt`). | Complete context extraction (cloud, IAM, MDM, departments, industry, geography). Strict egress allowlist enforced; zero sensitive credentials or employee PII transmitted to LLM. |
| **WS-03** | Advanced Policy Generation (with Framework Intelligence) | **EXISTS_VERIFIED** | `src/data/frameworkMasterCatalogData.ts`; `server/services/PolicyAiGeneratorService.ts`; `server/policyGenerationRoutes.ts`. | 20-section structural catalogue supported. Framework coverage (ISO 27001:2022, ISO 27701:2019, ISO 42001:2023, SOC 2, NIST CSF, PCI DSS) verified in canonical catalogue. Zero negative side-effects on control compliance status verified. |
| **WS-04** | Advanced Procedure Generation | **EXISTS_PARTIAL** | `server/policyGenerationRoutes.ts` (`/generate-procedure`, lines 740-815); `generateDeterministicProcedure()`. | **Gaps:** <br>1. Procedure generation exists but lacked explicit linkage to parent policy ID and parent version hash in request/response contracts.<br>2. Vague step advisory detection needed formalization. |
| **WS-05** | Policy–Procedure Relationship Intelligence | **EXISTS_PARTIAL** | `server/services/PolicyGovernanceEngine.ts` (`detectDocumentationConflicts`, lines 1600-1650). | **Gaps:** <br>1. Contradiction detection exists (`detectPolicyVsProcedureContradiction`). <br>2. Persisted parent-child relationship tracking (`PolicyProcedureRelationship`), orphan procedure detection, and outdated procedure detection needed formal programmatic encapsulation. |
| **WS-06** | Framework-Specific Intelligence | **EXISTS_VERIFIED** | `src/data/frameworkMasterCatalogData.ts`; `server/services/PolicyGovernanceEngine.ts`. | Canonical framework registry enforces strict control codes (`A.5.15`, `A.5.18`, etc.). Tenant selection determines applicable framework obligations without silent assumptions. |
| **WS-07** | Document Quality Assurance | **EXISTS_VERIFIED** | `server/services/PolicyQualityEngine.ts`. | 12 quality dimensions fully operational. Evaluator discrimination across synthetic profiles verified (PPG2-D-002 resolved). Publication quality gate blocks any document containing open `NEEDS_CLIENT_INPUT` tokens. Extended to 5 synthetic profiles in PPG-003. |
| **WS-08** | Enterprise Document Production | **EXISTS_VERIFIED** | `server/services/EnterpriseDocumentationEngine.ts`; `server/services/PolicyDocxGenerator.ts`; `src/utils/policyPdfExporter.ts`. | High-fidelity rendering across DOCX (OpenXML), Markdown, HTML, and PDF (`jspdf`). Dynamic draft watermark callout (`DRAFT — NOT APPROVED`) strictly bound to lifecycle state and tamper-resistant. |
| **WS-09** | Frontend Workspace Completion | **EXISTS_VERIFIED** | `src/components/`; `src/context/GRCContext.tsx`. | Dashboard metrics, generation interface, document review, and approval workspace operational. Per invocation default, interactive browser execution is marked `NOT_TESTED`. |
| **WS-10** | Document Governance & Segregation of Duties | **EXISTS_VERIFIED** | `server/services/PolicyGovernanceEngine.ts`; `server/middleware/rbacMiddleware.ts`. | Multi-state lifecycle enforced. Segregation of Duties strictly blocks authors and AI agents from approving documents. SHA-256 content hashes bind versions to approvals. Tamper-evident audit logging via `enterpriseAuditService`. |
| **WS-11** | Security Validation | **EXISTS_VERIFIED** | `server/middleware/aiAccess.ts`; `server/middleware/rbacMiddleware.ts`; `server/lib/tenantGuard.ts`. | Tenant isolation, RBAC role aliasing, IDOR defenses, and canary string non-leakage verified. RAG is `NOT_APPLICABLE` (absent). File upload is `NOT_APPLICABLE / MISSING`. |
| **WS-12** | End-to-End Acceptance (15 Journeys) | **EXISTS_PARTIAL** | `tests/policy-procedure-generation.test.ts`; `tests/policy-procedure-reproduction.test.ts`. | Journeys 1–7 and 10–14 verified across existing suites. Journeys 8 (version diff), 9 (outdated procedure detection), and 15 (persistence across restart) to be validated in dedicated PPG-003 suite. |

---

## 2. REPLACEMENT JUSTIFICATION RECORD

In accordance with Section 3.1 ("Replacing a working implementation needs a replacement-justification record"):

| Component | Working Implementation | Identified Defect / Limitation | Alternative Considered | Chosen Remediation |
|---|---|---|---|---|
| `server/policyGenerationRoutes.ts` (lines 603-613) | Implicit mode caught LLM failure and silently executed `generateDeterministicPolicy()`, returning status 200 with `fallbackTriggered: true`. | Violates Section 4 WS-01.4 and Non-Negotiable Rule 2: "Automatic fallback is prohibited... never substitute template content for AI content automatically." | Return status 200 with prominent UI warning. | **Fail-Closed HTTP 503:** Return HTTP 503 `PROVIDER_UNAVAILABLE` or `PROVIDER_QUOTA_EXHAUSTED` with `templateFallbackAvailable: true`. Template generation is ONLY executed when client explicitly resubmits with `mode: 'template'`. |
