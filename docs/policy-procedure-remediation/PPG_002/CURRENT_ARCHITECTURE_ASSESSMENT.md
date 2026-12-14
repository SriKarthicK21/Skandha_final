# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### CURRENT ARCHITECTURE ASSESSMENT & CLAIMS VERIFICATION (PPG-002)

**Document Reference:** SKANDA-PPG-ARC-002  
**Parent Execution:** SKANDA-PPG-001  
**Execution Mode:** PHASE 1 – Architecture Mapping & Read-Only Baseline Assessment  
**Working Branch:** `ai-guardian/gate-3b` | **HEAD:** `eaa2b34d3d93b146103a89ae620033d7f239e9f8`  
**Authoritative Database Hash:** `0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D` (Verified Intact)

---

## 1. END-TO-END WORKFLOW MAPPING

The following map traces the operational execution flow of the Policy and Procedure Generation module across frontend, API, service, evaluation, persistence, lifecycle, and export boundaries:

```mermaid
flowchart TD
    UI1["Frontend: AIPolicyGeneratorModule.tsx"] -->|Form Submission| API1["POST /api/v1/ai/generate-policy"]
    UI2["Frontend: PolicyGovernanceWorkspace.tsx"] -->|Governance Actions| API2["/api/v1/policy-governance/*"]
    
    API1 --> AUTH["Tenant & Auth Gate: authenticateAiTenant (server/middleware/aiAccess.ts)"]
    AUTH --> IDEMP{"Idempotency Check: Existing Active Draft?"}
    IDEMP -->|Yes| RET_DRAFT["Return Existing Draft (200 OK)"]
    IDEMP -->|No| PROV_SEL{"Provider Selection: Live vs Stub Mode"}
    
    PROV_SEL -->|Live Mode & Key Available| GEMINI["Google GenAI Adapter (@google/genai, gemini-2.0-flash)"]
    PROV_SEL -->|Stub Mode or Key Missing| DET_STUB["Deterministic Enterprise Generator (server/policyGenerationRoutes.ts)"]
    
    GEMINI -->|Success| PARSE["Structured Markdown Parser: parseStructuredPolicy()"]
    GEMINI -->|Error / Quota 429| ERR_HANDLE["Safe Provider Error Handling (503 Service Unavailable)"]
    DET_STUB --> PARSE
    
    PARSE --> PERSIST["Document Register: PolicyGovernanceEngine.createDocument() (status: 'DRAFT')"]
    PERSIST --> QUAL["Quality Intelligence Engine: PolicyQualityEngine.evaluatePolicy()"]
    QUAL --> RESP["Response: documentId, content, traceableStatements, openPlaceholders, qualityEvaluation"]
    
    RESP --> LIFE["Document Lifecycle: submitForReview() -> approveDocument() -> publishDocument()"]
    LIFE --> GATE{"Publication Quality Gate: validatePublicationQualityGate()"}
    GATE -->|Unresolved Placeholders or Quality Blocker| BLK["Block Publication (400 Bad Request)"]
    GATE -->|Approved & Zero Placeholders| PUB["Publish Document (status: 'PUBLISHED')"]
    
    PUB --> EXP["Export Engine: EnterpriseDocumentationEngine.ts & PolicyDocxGenerator.ts"]
    EXP --> OUT["Exports: Markdown, HTML, DOCX (Watermark: DRAFT if unapproved)"]
```

### 1.1 Structural Component Inventory & Physical Mapping
| Logical Stage | Expected Logical Name (from Brief) | Actual Implementation File & Path | Primary Functions / Responsibilities |
|---|---|---|---|
| **Frontend Generator** | `AIPolicyGeneratorModule.tsx` | `src/components/modules/AIPolicyGeneratorModule.tsx` | Context form, industry/tool selection, generation trigger, quality review view. |
| **Frontend Governance** | `PolicyGovernanceWorkspace.tsx` | `src/components/grc/PolicyGovernanceWorkspace.tsx` | Document register, lifecycle actions, approval matrix view, campaign distribution. |
| **API Endpoints** | `server/policyGenerationRoutes.ts` | `server/policyGenerationRoutes.ts` | `POST /generate-policy`, `POST /generate-procedure`, `GET /policy-templates`. |
| **Governance Routes** | `server/policyGovernanceRoutes.ts` | `server/policyGovernanceRoutes.ts` | Document CRUD, `/approve`, `/publish`, `/export`, `/acknowledgements`. |
| **AI Traceability Service** | `PolicyAiGeneratorService.ts` | `server/services/PolicyAiGeneratorService.ts` | Domain synthesis, statement-level source tagging, confidence scoring. |
| **Governance Engine** | `PolicyGovernanceEngine.ts` | `server/services/PolicyGovernanceEngine.ts` | Document register, approval matrix, SoD enforcement, publication quality gate. |
| **Quality Engine** | `PolicyQualityEngine.ts` | `server/services/PolicyQualityEngine.ts` | 12-dimension quality scoring, placeholder detection, maturity tier calculation. |
| **Documentation Engine** | `EnterpriseDocumentationEngine.ts` | `server/services/EnterpriseDocumentationEngine.ts` | Standardized Markdown and DOCX generation, watermark and draft callout banners. |
| **Persistence Store** | `PolicyRepository.ts` | `server/repositories/PolicyRepository.ts` | PostgreSQL relational persistence with durable JSON dev fallback. |

---

## 2. CLAIMS REGISTER (PREMISES TO VERIFY, NOT ACCEPT)

The following claims were established in Directive Section 0.2 and systematically verified against code, execution logs, and runtime state:

| Claim ID | Claim Statement | Evaluation Result | Evidence & Technical Findings |
|---|---|---|---|
| **PPG2-CL-01** | PPG-001 repaired five defects: AI generation failure without Gemini key; missing procedure endpoint; missing persistence into document register; weak publication gating; missing draft banners in exports. | **VERIFIED** | Inspected code and test suites: (1) Deterministic fallback added in `policyGenerationRoutes.ts`; (2) `POST /generate-procedure` declared at line 710; (3) `policyGovernanceEngine.createDocument` called at line 597 & 818; (4) `validatePublicationQualityGate` blocks open placeholders; (5) `exportToMarkdown` & `exportToDocx` embed `⚠️ DRAFT – NOT APPROVED`. |
| **PPG2-CL-02** | 107/107 automated tests passed across suites in PPG-001. | **VERIFIED** | Executed all 5 suites on disposable DB: `policy-procedure-reproduction` (3), `policy-procedure-generation` (7), `live-monitoring-data-integrity` (12), `live-monitoring-security` (38), `rbac-authorization` (47). Total: 107/107 passed. |
| **PPG2-CL-03** | Three synthetic profiles of clearly different completeness produced identical quality scores. | **VERIFIED** | Executed generation with Profile 1 (Complete Enterprise), Profile 2 (Medium SME), and Profile 3 (Sparse Profile). Baseline `PolicyQualityEngine` evaluated all three at **Score: 86%, Maturity: L4_QUANTIFIED**. Root cause confirmed: engine ignored placeholders and context completeness. |
| **PPG2-CL-04** | A deterministic stub is selected when the key is missing or quota is exhausted, and the user is not told. | **VERIFIED** | Baseline `policyGenerationRoutes.ts` lines 556-588 silently caught Gemini errors and substituted `generateDeterministicPolicy` with `success: true`. User received no notification of provider failure. (Remediated under PPG2-D-001). |
| **PPG2-CL-05** | Files and services named in the brief exist as named in the repository. | **VERIFIED** | `server/policyGenerationRoutes.ts` exists; `PolicyAiGeneratorService.ts` exists at `server/services/PolicyAiGeneratorService.ts`; `AIPolicyGeneratorModule.tsx` exists at `src/components/modules/AIPolicyGeneratorModule.tsx`; `PolicyGovernanceWorkspace.tsx` exists at `src/components/grc/PolicyGovernanceWorkspace.tsx`. |

---

## 3. TEST ADEQUACY AUDIT & MUTATION ANALYSIS

An audit of the 10 tests across the two PPG-specific test files was conducted to identify vacuous assertions and assess fault-detection capability.

### 3.1 Test Assertion Mapping
| Test File | Test Scenario | Assertions Evaluated | Vacuous / Fragile Aspects Identified |
|---|---|---|---|
| `policy-procedure-reproduction.test.ts` | Test 1: Key Missing Crash | Checked HTTP 500 in `if` condition; printed log. | **VACUOUS:** Had zero `assert` calls; passed regardless of HTTP status code returned. |
| `policy-procedure-reproduction.test.ts` | Test 2: Procedure Endpoint | Checked HTTP 404 in `if` condition; printed log. | **VACUOUS:** Had zero `assert` calls; passed regardless of whether endpoint existed. |
| `policy-procedure-reproduction.test.ts` | Test 3: Placeholder Gate | Checked `gateResult.passed` in `if` condition; printed log. | **VACUOUS:** Had zero `assert` calls; passed even if publication gate failed to block. |
| `policy-procedure-generation.test.ts` | Test 1: Policy Gen & Persistence | `status == 200`, `version == '1.0.0-DRAFT'`, `status == 'DRAFT'`, sections present, `persistedDoc` exists. | Verified against stub output. Does not test frontier LLM variance. |
| `policy-procedure-generation.test.ts` | Test 2: Procedure Gen | `status == 200`, `steps.length >= 5`, step schema fields, persisted as `PROCEDURE`. | Comprehensive structural assertion on step fields. |
| `policy-procedure-generation.test.ts` | Test 3: Idempotency | `isExistingDraft == true`, returned same `documentId`. | Strongly asserts duplicate draft suppression. |
| `policy-procedure-generation.test.ts` | Test 4: Missing Context & Gate | `openPlaceholders.length > 0`, `gateResult.passed == false`, blockers cite `NEEDS_CLIENT_INPUT`. | Strongly asserts publication gate blockage. |
| `policy-procedure-generation.test.ts` | Test 5: Segregation of Duties | Author approval throws `SEGREGATION_OF_DUTIES_VIOLATION`, AI throws `UNAUTHORIZED_APPROVAL`, CISO succeeds. | Strongly asserts SoD invariants. |
| `policy-procedure-generation.test.ts` | Test 6: Multi-Tenant Isolation | Tenant B cannot see Tenant A docs; direct lookup returns `undefined`. | Strongly asserts cross-tenant isolation. |
| `policy-procedure-generation.test.ts` | Test 7: Export Watermark | Markdown contains `⚠️ DRAFT – NOT APPROVED`; DOCX Buffer length > 1000. | **FRAGILE:** Evaluated against an inline synthetic mock object rather than the generated policy document. |

### 3.2 Mutation Probing Results
1. **Mutation 1 (Disable Publication Gate):**  
   Temporarily modified `validatePublicationQualityGate` to return `passed: true` even when `NEEDS_CLIENT_INPUT` placeholders exist.  
   - *Baseline Reproduction Suite Result:* Passed (survived mutation due to missing asserts).  
   - *Remediated Reproduction Suite Result:* Failed immediately with `AssertionError: false == true` (mutation caught).
2. **Mutation 2 (Permit Author Self-Approval):**  
   Temporarily removed author check in `approveDocument`.  
   - *Result:* Test 5 failed immediately with `AssertionError: Missing expected exception` (mutation caught).
3. **Mutation 3 (Remove Draft Watermark from Export):**  
   Temporarily removed `⚠️ DRAFT – NOT APPROVED` banner in `EnterpriseDocumentationEngine.ts`.  
   - *Result:* Test 7 failed immediately with `AssertionError: Markdown export of unapproved draft must include prominent draft warning callout` (mutation caught).

---

## 4. LEGACY RECORD CLASSIFICATION (STUB GENERATION PERIOD)

During preliminary iterations and local development, documents were generated while the deterministic stub was active.

### 4.1 Disposable Database Scan
- Inspected table `policies` in `scratch/disposable_test.sqlite`.
- **Count of Persistent Records:** `0` records (initial dev tests utilized the in-memory engine registry).
- **In-Memory Seeded Records:** 3 baseline policies exist in `PolicyGovernanceEngine.ts`:
  1. `POL-SEC-01` (Information Security Policy) – Annotated as `INITIAL_SEED_DOCUMENT`.
  2. `POL-DLP-02` (Data Loss Prevention Policy) – Annotated as `INITIAL_SEED_DOCUMENT`.
  3. `POL-AI-03` (AI Safety and Acceptable Use Policy) – Annotated as `INITIAL_SEED_DOCUMENT`.

### 4.2 Real-Data Classification Proposal
For production and staging databases, any governance document generated prior to Directive PPG-002 that lacks verified model provenance (`provenance.generationSource`) shall be classified as:
`PROVENANCE_STATUS: LEGACY_UNVERIFIED_STUB`
Such documents cannot be published without passing an updated quality evaluation and receiving human CISO approval.
