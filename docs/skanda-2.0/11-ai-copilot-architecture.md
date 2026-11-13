# SKANDA 2.0 – AI Implementation Copilot Architecture & Governance
**Document Reference:** `docs/skanda-2.0/11-ai-copilot-architecture.md`  
**Execution Gate:** Gate 2 – Deliverable 11  
**Timestamp:** 2026-11-13T10:48:00+05:30  
**Status:** Complete Architecture Specification  

---

## Document Metadata

- **Purpose:** Architect the **SKANDA Implementation Copilot** – a contextual, virtual GRC consultant integrated natively across the platform. Define its multi-turn conversational interface, contextual tenant understanding, 12 core functional capabilities, actionable UI workflow launcher, tenant-isolated Retrieval-Augmented Generation (RAG) pipeline, prompt injection defenses, source traceability, and strict human-in-the-loop governance guarantees that prevent AI from ever making autonomous compliance decisions.
- **Sources Inspected:**
  - `server/geminiAiChatRoutes.ts:1-180` (Active Gemini API multi-turn chat routes)
  - `server/policyGenerationRoutes.ts:1-140` (Automated policy generation engine)
  - `server/iso42001AiRoutes.ts:1-120` (AI risk and impact assessment routes)
  - `src/components/modules/AIPolicyGeneratorModule.tsx:1-320`
  - `src/components/risk/AIRiskIntelligenceCopilotView.tsx:1-380`
  - `docs/skanda-2.0/01-architecture-assessment.md` & `02-feature-inventory.md`
  - ISO/IEC 42001:2023 (Artificial Intelligence Management System normative controls)
- **Key Findings:**
  1. Existing AI integrations operated as disconnected point-tools (chat chatbot in one corner, policy generator in another) with zero awareness of user permissions or current roadmap progress.
  2. Legacy prompts returned generic text that required users to manually copy-paste into other forms.
  3. Strict governance is essential: AI must never approve a control, close an audit non-conformity, or declare certification readiness.
- **Open Questions:**
  1. *LLM Model Selection:* Should SKANDA rely exclusively on Google Gemini or support bring-your-own-key (BYOK) for OpenAI/Anthropic? (*Decision: Native Google Gemini 1.5 Pro/Flash default via server-side gateway, with an enterprise abstraction interface `ILlmGateway` allowing enterprise BYOK in Phase 4*).

---

## 1. High-Level AI Copilot System Architecture

The SKANDA Copilot is not an external chatbot iframe; it is an intelligent, permission-aware **Virtual GRC Consultant** embedded into the platform shell:

```mermaid
flowchart TD
    subgraph Client [SKANDA Frontend Shell]
        User[User Prompt / UI Trigger] --> Shell[Global Copilot Drawer / Next Action Card]
    end

    subgraph Gateway [SKANDA AI Security Gateway]
        Shell --> Sanitize[1. Input Sanitizer & Prompt Injection Filter]
        Sanitize --> AuthFilter[2. RBAC & Tenant Permission Scope Filter]
        AuthFilter --> RAG[3. Tenant-Isolated Vector & Entity Retrieval]
    end

    subgraph ContextEngine [Context Assembly Engine]
        RAG --> Context[Tenant Profile | Active Frameworks | Roadmap State | Policies | Evidence]
        Context --> Prompt[System Prompt + Normative Standards + Strict Anti-Hallucination Rules]
    end

    subgraph LLM [Enterprise Model Provider: Google Gemini 1.5]
        Prompt --> Model[Gemini 1.5 Pro / Flash API]
        Model --> Guardrail[4. Output Guardrail & JSON Action Schema Validator]
    end

    subgraph Execution [Action Execution & Audit]
        Guardrail --> UIResponse[Structured UI Response: Plain Text + Interactive Action Button]
        Guardrail --> WORM[Audit Ledger: Log Prompt Hash, Model Version & Citations]
    end
```

---

## 2. Contextual Tenant Intelligence Engine

The Copilot maintains a real-time, permission-filtered context window derived from the active tenant's database state:

```typescript
export interface CopilotContextPayload {
  tenantId: string;
  userId: string;
  userRole: string;
  userPermissions: string[];
  experienceMode: 'MODE_A' | 'MODE_B' | 'MODE_C';
  organizationContext: {
    legalName: string;
    industry: string;
    sizeTier: string;
    cloudProviders: string[];
    scopeStatus: string;
  };
  complianceContext: {
    activeFrameworks: string[];
    currentRoadmapPhase: number;
    overallPostureGrade: string;
    openCriticalRisksCount: number;
    staleEvidenceCount: number;
  };
  currentScreenRoute: string;
  activeEntityContext?: {
    entityType: 'CONTROL' | 'RISK' | 'POLICY' | 'EVIDENCE' | 'FINDING';
    entityId: string;
    entityTitle: string;
    currentStatus: string;
  };
}
```

---

## 3. The 12 Core Capabilities & Actionable Workflow Execution

The Copilot is explicitly engineered to move users from **comprehension to action**:

```
+--------------------------------------------------------------------------------------------------------+
|                                    COPILOT 12 CORE CAPABILITIES                                        |
+----+----------------------------------+----------------------------------------------------------------+
| #  | CAPABILITY TITLE                 | BEHAVIOR & ACTIONABLE UI OUTCOME                               |
+----+----------------------------------+----------------------------------------------------------------+
| 1  | Plain-Language ISO Explainer     | Translates cryptic clauses (e.g. 6.1.3, A.5.15) into everyday  |
|    |                                  | operational English with real-world SaaS examples.             |
| 2  | Framework Requirement Guide      | Explains standard expectations for the tenant's specific tech. |
| 3  | Guided Risk Assessment Assistant | Recommends relevant threat scenarios based on cloud providers; |
|    |                                  | Action: "Start Risk Assessment" (pre-fills 5x5 matrix).        |
| 4  | Policy Drafting Copilot          | Generates customized, auditor-ready policy clauses in seconds; |
|    |                                  | Action: "Open in Policy Studio" (loads draft into editor).     |
| 5  | Control Recommendation Engine    | Analyzes business discovery to suggest applicable Annex A      |
|    |                                  | controls and defensible exclusion justifications.              |
| 6  | Evidence Requirement Identifier  | Answers "What exact file do I need to prove this control?";    |
|    |                                  | Action: "Upload Proof" (opens Smart Dropzone tagged to code).  |
| 7  | Submitted Evidence Analyzer      | Inspects uploaded documents for missing signatures, expiration |
|    |                                  | dates, and relevance before the auditor inspects them.         |
| 8  | Gap Identification & Triage      | Identifies missing statutory prerequisites and suggests quick  |
|    |                                  | wins to increase readiness score.                              |
| 9  | Corrective Action Assistant      | Guides 5-Whys root cause analysis for audit non-conformities;  |
|    |                                  | Action: "Create CAPA Ticket" (pre-populates action plan).      |
| 10 | Executive Summary Synthesizer    | Aggregates complex telemetry into concise board summaries.     |
| 11 | Actionable Workflow Launcher     | Returns executable UI actions that directly mount workflows.   |
| 12 | Next Best Action Recommendation  | Dynamically evaluates roadmap DAG to identify the single most  |
|    |                                  | impactful next task for the user's role.                       |
+----+----------------------------------+----------------------------------------------------------------+
```

### Actionable Workflow Execution Example
When a user asks a procedural question, the Copilot never leaves them stranded with text:

> **User:**  
> *"What is a risk assessment, and do we really need one for ISO 27001?"*
>
> **Copilot Response:**  
> *"A risk assessment is a structured review where your team identifies potential things that could go wrong (like unauthorized cloud access, ransomware, or lost laptops), estimates how likely they are to happen, and decides how to protect against them. ISO 27001 Clause 6.1.2 requires this so your security safeguards are based on actual risks rather than guesswork.*  
>  
> *Because you host in AWS and use Google Workspace, SKANDA has 5 pre-built threat templates tailored to your setup."*  
>  
> **[Interactive Action Card]**  
> `[⚡ Start Guided Risk Assessment]` *(Clicking this button immediately opens the Risk Register in a modal, pre-populating the 5 standard SaaS threats for 1-click review).*

---

## 4. Tenant-Isolated Retrieval-Augmented Generation (RAG) Architecture

To prevent cross-tenant data leakage and guarantee that retrieval respects user permissions:

```mermaid
flowchart LR
    Q[User Query] --> Embed[Gemini Text-Embedding-004]
    Embed --> QueryVec[Query Vector]
    QueryVec --> VectorDB[(Tenant-Partitioned Vector Store)]
    
    subgraph FilterLayer [Mandatory Query Filter]
        TenantFilter["tenant_id == req.user.tenantId"]
        RoleFilter["document.required_permission IN req.user.permissions"]
    end
    
    VectorDB --> FilterLayer
    FilterLayer --> Chunks[Retrieved Semantic Chunks: Max 5 Chunks]
    Chunks --> Grounding[Strict Grounding Prompt]
```

### Strict RAG Grounding Rules:
1. **Tenant Boundary Enforcement:** Every vector search executes with hard filtering: `filter: { tenant_id: req.user.tenantId }`. Queries cannot scan across tenant partitions.
2. **Permission Boundary:** If a chunk belongs to a restricted policy (e.g. Executive Compensation Policy requiring `policies:executive_read`), it is strictly excluded from retrieval if the querying user lacks that permission.
3. **No External Training:** SKANDA contracts with Google Cloud Vertex AI explicitly guarantee zero data retention and zero training on customer prompts, evidence, or policies.

---

## 5. AI Security, Governance & Human-in-the-Loop Guarantees

```
+--------------------------------------------------------------------------------------------------------+
|                                  NON-NEGOTIABLE AI GOVERNANCE RULES                                    |
+----+-----------------------------+---------------------------------------------------------------------+
| #  | RULE                        | ENFORCEMENT MECHANISM                                               |
+----+-----------------------------+---------------------------------------------------------------------+
| 1  | AI NEVER Decides Compliance | The backend API explicitly rejects any automated status update from |
|    |                             | an AI service. Controls, risks, findings, and SoA decisions MUST be  |
|    |                             | signed by an authenticated human user session (`req.user.userId`).   |
| 2  | Prompt Injection Protection | User inputs pass through an injection filter detecting delimiter    |
|    |                             | breakouts, jailbreaks, and instructions to override system prompts.  |
| 3  | Citation Traceability       | Every factual compliance statement must cite an ISO clause or a     |
|    |                             | specific tenant document ID. Uncited assertions are rejected.       |
| 4  | Distinct Visual Styling     | All AI-generated text, policy drafts, and recommendations render    |
|    |                             | with an explicit purple AI Sparkle badge and disclaimer label.      |
| 5  | WORM Audit Logging          | Every Copilot query, response ID, prompt hash, and user acceptance  |
|    |                             | is immutably logged in `audit_ledger` for ISO 42001 compliance.     |
+----+-----------------------------+---------------------------------------------------------------------+
```

### Prompt Injection Defense Strategy
User prompts are sanitized using multi-layer defenses:
- Delimiter encapsulation using random cryptographic tokens: `"""<PROMPT_NONCE_8f4a2b> ... </PROMPT_NONCE_8f4a2b>"""`.
- System instruction anchoring: System instructions are permanently placed at the bottom of the prompt to resist "ignore previous instructions" jailbreaks.
- Canary token validation: A secret random canary token is monitored in the output; if the canary is leaked, the response is discarded and an alert logged.
