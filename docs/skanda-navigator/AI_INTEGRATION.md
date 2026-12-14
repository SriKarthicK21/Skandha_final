# SKANDA NAVIGATOR: AI INTEGRATION SPECIFICATION
## Shared AI Gateway Conformance, Mode P Enforcement & Zero-Egress Guardrails — Phase NAV-0

---

### 1. Mandatory Architectural Mandate: Shared AI Gateway Only

In strict compliance with Section 1 (Product Principle 4), Section 6.6, and Section 18 (Rule 4) of the Navigator Directive:
- **Zero Direct Provider Calls:** Navigator must **never** call external AI model providers (Google Gemini, OpenAI, Anthropic) directly via fetch, SDKs, or third-party wrappers.
- **One Governed AI Platform:** All AI capabilities must route exclusively through Skanda’s shared AI Gateway (`server/services/ai/gateway/AIGateway.ts`).
- **Strict Mode P Enforcement:** While Decision `SI-D01` remains `Awaiting Approval` in `docs/intelligence/DECISIONS.md`, the platform operates in **Mode P** (Provider-agnostic simulation via `FakeProvider.ts`). Live outbound AI calls are strictly barred.
- **Explicit Unavailable State:** Navigator’s AI assistant will **never** display FakeProvider or simulated mock output as real regulatory advice. While in Mode P, it returns an explicit, styled:
  > *"AI Regulatory Guidance is currently unavailable pending enterprise provider authorization."*

---

### 2. AI Assistant Architecture & Boundaries

```
┌────────────────────────────────────────────────────────────────────────┐
│                        NAVIGATOR AI ASSISTANT                          │
│                                                                        │
│   [User Query] ──► [Contextual Guidance Panel]                        │
│                           │                                            │
│                           ▼                                            │
│             [Tenant & Permission Sanitizer]                            │
│             (Strips document content; includes metadata only)          │
│                           │                                            │
│                           ▼                                            │
│                [Governed Guidance RAG]                                 │
│             (Retrieves approved, version-pinned guidance)              │
│                           │                                            │
│                           ▼                                            │
│             [Enterprise Shared AI Gateway]                             │
│             (server/services/ai/gateway/AIGateway.ts)                  │
│                           │                                            │
│             ┌─────────────┴─────────────┐                              │
│             ▼                           ▼                              │
│       [Mode P: ACTIVE]            [Mode L: PENDING SI-D01]             │
│    Returns explicit               Live call through                     │
│    "AI Unavailable"               GeminiProviderAdapter                 │
│    UI State                       (Zero-Retention)                     │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 3. Safety Guardrails & Defense-in-Depth

| Guardrail ID | Security & Privacy Control | Enforcement Mechanism |
| :--- | :--- | :--- |
| **AIG-GR-01** | **Prompt Injection Defense** | Retrieved guidance content and user inputs are strictly passed as sanitized XML/JSON data fields, never concatenated into system instructions. Model instructions treat all dynamic inputs as untrusted data. |
| **AIG-GR-02** | **Permission-Filtered Retrieval** | The assistant can retrieve only guidance, framework clauses, and metadata that the caller is explicitly permitted to view under `PolicyRegistry.ts`. |
| **AIG-GR-03** | **Zero Document Content Egress** | The context pack injected into the gateway contains only workflow metadata (framework code, activity code, completion percentage) and **never raw document text, uploaded evidence, or PII**. |
| **AIG-GR-04** | **Citation Invariant** | Every claim made by the assistant must cite a valid `guidance_code` or `requirement_id` present in the retrieved context. Hallucinated or external citations are rejected by post-generation schema validators. |
| **AIG-GR-05** | **Zero Autonomous Mutations** | The AI assistant has zero tool bindings for creating, modifying, or deleting database records. Anything drafted by the assistant is marked `AI-DRAFT` and requires human review and Four-Eyes approval. |

---

### 4. Guided Document Preparation (Deterministic Templates)

Because live generative AI is barred under Mode P:
- "Guided Document Preparation" in the Guided Task Workspace operates strictly using **governed, deterministic markdown templates** authored by GRC specialists (e.g. `ISMS Scope Statement Template`, `Access Control Policy Template`).
- The user fills form inputs (demographics, system boundaries, roles), which are deterministically interpolated into the template.
- Zero unvetted generative output is produced.
