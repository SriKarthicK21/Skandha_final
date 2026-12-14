# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### ROOT CAUSE ANALYSIS REPORT (v2)

**Document Reference:** SKANDA-PPG-RCA-001  
**Execution Reference:** SKANDA-PPG-001 (Stages 0 & 1)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Branch:** `ai-guardian/gate-3b` | **HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. EXECUTIVE SUMMARY

An empirical diagnostic assessment of the **Policy and Procedure Generation** module was conducted under directive v2. Through execution of an automated reproduction test (`tests/policy-procedure-reproduction.test.ts`) against a clean disposable database and local build, four primary root causes were reproduced, traced to code locations, and confirmed.

---

## 2. REPRODUCED AND CONFIRMED DEFECTS

### 2.1 Finding PPG-F-01: Hard Crash on Absent / Rate-Limited Live LLM Key
- **Component:** `server/policyGenerationRoutes.ts` (`getAI()`)
- **Status:** **ROOT_CAUSE_CONFIRMED**
- **Symptom:** Requests to `POST /api/v1/ai/generate-policy` crash with HTTP `500 Internal Server Error` (`GEMINI_API_KEY is not configured in the environment.`).
- **Root Cause:** The router unconditionally demands `process.env.GEMINI_API_KEY` and invokes external Google Gemini APIs without a deterministic enterprise provider stub or graceful fallback. When running in offline environments, automated CI test runners, or when quota limits are reached, the generation path terminates catastrophically.
- **Business & Security Impact:** Zero document generation availability without active third-party cloud API credentials; breaks test automation and local verification.

### 2.2 Finding PPG-F-02: Complete Absence of Procedure Generation Endpoint
- **Component:** `server/policyGenerationRoutes.ts`
- **Status:** **ROOT_CAUSE_CONFIRMED**
- **Symptom:** Requests to generate standard operating procedures (SOPs) or procedures return HTTP `404 Not Found`.
- **Root Cause:** Only `POST /generate-policy` was declared in the AI router. No procedure generation endpoint (`/generate-procedure`) was implemented, despite procedures being a core deliverable of the module.
- **Business & Security Impact:** Users are unable to generate executable standard operating procedures (SOPs) linked to policies and controls.

### 2.3 Finding PPG-F-03: Disconnected Persistence from Governance Lifecycle
- **Component:** `server/policyGenerationRoutes.ts`
- **Status:** **ROOT_CAUSE_CONFIRMED**
- **Symptom:** Generated policy JSON is returned over the wire to the frontend but is not persisted in the server-side document register (`documents` table / `policyGovernanceEngine`).
- **Root Cause:** The route lacked code calling `policyGovernanceEngine.createDocument()`. Generated policies exist only in transient browser state and disappear on navigation.
- **Business & Security Impact:** Loss of generated policy documents, inability to track versions, review cycles, or approval matrices.

### 2.4 Finding PPG-F-04: Publication Gate Bypassing `NEEDS_CLIENT_INPUT` Placeholders
- **Component:** `server/services/PolicyGovernanceEngine.ts` (`validatePublicationQualityGate`)
- **Status:** **ROOT_CAUSE_CONFIRMED**
- **Symptom:** Documents containing unresolved client input placeholders (e.g. `NEEDS_CLIENT_INPUT_MFA_TOOL`) pass the publication quality gate and can be published into active compliance status.
- **Root Cause:** `validatePublicationQualityGate` evaluated purpose length, scope length, RACI assignment, and control links, but lacked a check for unresolved `NEEDS_CLIENT_INPUT` markers.
- **Business & Security Impact:** Unfinished documents with template placeholders could be published and presented to external auditors as authoritative ISMS policies.

---

## 3. HISTORICAL COMPONENT DISCOVERY CROSSWALK

Per Section 0.2 of the directive, the thirteen historical component names were discovered and reconciled against active repository files:

| Historical Component Name | Discovered Repository File | Architectural Role | Current State |
|---|---|---|---|
| `policyWorkflowService.js` | `server/services/PolicyGovernanceEngine.ts` | Document register, lifecycle transitions, review tasks | ACTIVE / CORE |
| `policyIntelligence.js` | `server/services/PolicyAiGeneratorService.ts` | Structured policy synthesis, source traceability | ACTIVE / CORE |
| `procedureIntelligence.js` | `server/services/EnterpriseDocumentationEngine.ts` | Procedure templates (Mode A/B/C) & SOP generation | MERGED / EXTENDABLE |
| `implementationWorkflowService.js`| `src/utils/isoImplementationWorkflow.ts` | Implementation task workflow and roadmap tracking | ACTIVE |
| `grcOrchestration.js` | `src/services/canonical/DomainEventBus.ts` | Cross-module domain event dispatching | ACTIVE |
| `complianceGraph.js` | `server/services/controlMapping/UnifiedControlMappingEngine.ts` | Control-to-framework crosswalk and UCF mappings | ACTIVE |
| `enterpriseRisk.js` | `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts`| Risk catalog, risk-to-control links | ACTIVE |
| `controlAnalysisService.js` | `server/services/controlMapping/UnifiedControlMappingEngine.ts` | Control gap and applicability analysis | ACTIVE |
| `evidenceIntelligenceService.js` | `server/services/compliance/EvidenceIntelligenceFabricEngine.ts` | Evidence requirement specifications | ACTIVE |
| `auditLogger.js` | `server/rbac/auditLogger.ts` & `recordAuditEvent` | Append-only audit trail logging | ACTIVE |
| `aiGuardrails.js` | `server/middleware/aiAccess.ts` & `aiResponseCache.ts` | AI access gate, rate limits, prompt sanitization | ACTIVE |
| `policyProcedureIntelligence.js`| `server/services/PolicyQualityEngine.ts` | 12-dimension quality audit engine (alias of #2) | DUPLICATE / RECONCILED |
| `DocumentationIntelligencePage.tsx`| `src/components/modules/AIPolicyGeneratorModule.tsx` & `PolicyGovernanceWorkspace.tsx`| UI workspace for generation & governance | ACTIVE / CORE |

---

## 4. REMEDIATION STRATEGY (STAGE 2 ENTRY CRITERIA MET)

With all root causes formally reproduced and verified with automated test execution, remediation proceeds in staged, minimal increments:
1. **Stage 2:** Provide a deterministic enterprise provider stub in `server/policyGenerationRoutes.ts`, implement `POST /generate-procedure`, and wire persistence to `policyGovernanceEngine`.
2. **Stage 3–5:** Enforce machine-detectable `NEEDS_CLIENT_INPUT` placeholder registries, update publication gates, and enforce segregation of duties in approval workflows.
3. **Stage 6–8:** Multi-tenant security hardening, DOCX "DRAFT – NOT APPROVED" watermark rendering, and exhaustive red-green regression test suites.
