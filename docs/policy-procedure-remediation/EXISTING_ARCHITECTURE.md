# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### EXISTING ARCHITECTURE & DATA FLOW SPECIFICATION (v2)

**Document Reference:** SKANDA-PPG-ARC-001  
**Execution Reference:** SKANDA-PPG-001 (Stage 0)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Status:** PROTECTED (`0A1C6504EB99A15464D525D875789422474A2523834355AA1286F81D3342B29D`)

---

## 1. ARCHITECTURAL OVERVIEW

The Policy and Procedure Generation architecture spans two specialized routers and several underlying domain engines:

```mermaid
flowchart TD
    subgraph UI ["Frontend Workspaces"]
        U1[AIPolicyGeneratorModule.tsx] --> A1[POST /api/v1/ai/generate-policy]
        U2[PolicyGovernanceWorkspace.tsx] --> A2[POST /api/v1/policy-governance/generate]
        U2 --> A3[POST /api/v1/policy-governance/documents]
        U2 --> A4[POST /api/v1/policy-governance/ai/generate-docx]
    end

    subgraph Routers ["API Routing Layer"]
        A1 --> G1[policyGenerationRoutes.ts]
        A2 --> G2[policyGovernanceRoutes.ts]
        A3 --> G2
        A4 --> G2
    end

    subgraph Engines ["Core Domain Engines"]
        G1 --> P1[GoogleGenAI / Stub Provider]
        G2 --> P2[PolicyAiGeneratorService.ts]
        G2 --> P3[EnterpriseDocumentationEngine.ts]
        G2 --> P4[PolicyGovernanceEngine.ts]
        P2 --> Q1[PolicyQualityEngine.ts]
        G2 --> D1[PolicyDocxGenerator.ts]
    end

    subgraph Data ["Persistence & WORM"]
        P4 --> S1[(Policy Repository / SQLite)]
        P4 --> W1[Cryptographic WORM Ledger]
    end
```

---

## 2. COMPONENT RESPONSIBILITY MATRIX

| Component Name | File Path | Primary Responsibilities |
|---|---|---|
| **AI Policy Router** | `server/policyGenerationRoutes.ts` | Handles `/api/v1/ai/generate-policy`, templates listing, prompt construction. |
| **Governance Router** | `server/policyGovernanceRoutes.ts` | Handles document register CRUD, approval lifecycle, quality audits, DOCX export. |
| **AI Generator Service** | `server/services/PolicyAiGeneratorService.ts` | Synthesizes 12-section policy structures with statement-level source traceability. |
| **Enterprise Doc Engine** | `server/services/EnterpriseDocumentationEngine.ts` | Multi-mode template generation (BLANK, MODEL, TAILORED) for policies & procedures. |
| **Governance Engine** | `server/services/PolicyGovernanceEngine.ts` | Authoritative state machine: DRAFT, APPROVED, PUBLISHED, campaigns, WORM hash. |
| **Quality Engine** | `server/services/PolicyQualityEngine.ts` | 12-dimension deterministic quality audit (enforceability, completeness, RACI). |
| **Docx Generator** | `server/services/PolicyDocxGenerator.ts` | Programmatic DOCX binary synthesis with table formatting and headers. |

---

## 3. HOP-BY-HOP DATA FLOW TRACE

1. **User Action:** User initiates generation in `AIPolicyGeneratorModule.tsx` or `PolicyGovernanceWorkspace.tsx`.
2. **Authentication Gate:** Requests pass through `authenticateTenant` / `authenticateAiTenant`. Tenant context is extracted exclusively from cryptographic JWT claims (`req.tenantContext.tenantId`).
3. **Orchestration & Provider Call:** Router dispatches to provider (Gemini or deterministic stub) with structured prompt containing company name, industry, and control frameworks.
4. **Parsing & Structuring:** Output is parsed into structured sections (Purpose, Scope, Mandatory Requirements, RACI, Procedures, Exceptions).
5. **Quality Evaluation:** Draft is evaluated across 12 quality dimensions; score and blockers are attached.
6. **Persistence:** Draft is written into the document register with status `DRAFT` and initial version `1.0.0-DRAFT`.
7. **Client Response:** Safe JSON envelope returns document metadata, content structure, traceability tags, and quality score.
