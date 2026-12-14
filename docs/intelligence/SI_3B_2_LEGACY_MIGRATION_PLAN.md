# SKANDA INTELLIGENCE — STAGE SI-3B-2: LEGACY AI MIGRATION PLAN
**Document Reference:** SKD-INTEL-SI-3B-2-MIGRATION  
**Classification:** RESTRICTED — INTERNAL GRC ARCHITECTURE DIRECTIVE  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Operating Mode:** Mode P (Approval SI-D01 Pending)  
**Author:** Chief AI Architect, Senior Backend Engineer, Enterprise Integration Architect  

---

## 1. Scope & Objectives

This migration plan defines the phased roadmap for transitioning all legacy direct `@google/genai` integrations to the unified **Skanda AI Gateway** without introducing downtime, breaking changes, or user-facing regressions during intermediate sub-stages.

### Inviolable Principles
1. **Preserve Current Functionality:** Legacy endpoints (`/api/v1/ai/transcribe`, `/api/v1/ai/multi-turn-chat`, `/api/v1/ai/generate-policy`, and `PolicyDocxGenerator.ts`) are **NOT** removed or altered in Stage SI-3B-2.
2. **Import-Boundary Ratchet:** Only `server/services/ai/providers/gemini/GeminiTransport.ts` is authorized as the future direct importer of `@google/genai`. Legacy files are held in a strict, shrinking allowlist. Any new file importing `@google/genai` triggers an immediate CI failure.
3. **Feature-Flagged Phased Cutover:** Transitions execute behind server-authoritative feature flags (`SKANDA_ENABLE_AI_GATEWAY_ROUTING=1`) with automatic failover to characterization baselines.

---

## 2. Inventory of Legacy AI Importers & Risk Ratings

| # | File Path & Endpoint | Current Implementation & Provider Call | Data Classification | Risk Rating | Target Architecture Path | Proposed Phase |
| :-: | :--- | :--- | :---: | :---: | :--- | :---: |
| **1** | `server/geminiAiChatRoutes.ts`<br>`POST /api/v1/ai/transcribe` | `GoogleGenAI.models.generateContent`<br>model: `gemini-3.5-transcribe` | `CONFIDENTIAL` (Voice audio) | **HIGH** | Dedicated Audio Transcription Service via AI Gateway Adapter | SI-3B-4 |
| **2** | `server/geminiAiChatRoutes.ts`<br>`POST /api/v1/ai/multi-turn-chat` | `GoogleGenAI.models.generateContent`<br>models: `gemini-3.1-pro-preview`, `gemini-3.8-flash`, `gemini-3.1-flash-lite` | `CONFIDENTIAL` (Chat history & tenant metadata) | **HIGH** | Unified Conversation Engine (`server/services/ai/conversations/`) & Bounded Orchestrator | SI-3B-3 & SI-3B-4 |
| **3** | `server/policyGenerationRoutes.ts`<br>`POST /api/v1/ai/generate-policy` | `GoogleGenAI.models.generateContent`<br>models: `gemini-2.5-pro`, `gemini-2.5-flash` | `RESTRICTED` (Architecture parameters & executive names) | **CRITICAL** | Domain Policy Generation Skill (`server/services/ai/skills/PolicyGenerationSkill.ts`) | SI-3C |
| **4** | `server/services/PolicyDocxGenerator.ts`<br>`generatePolicyDocx` | Dynamic import of `@google/genai` and direct `fetch` to Anthropic | `CONFIDENTIAL` (Policy texts & company name) | **MEDIUM** | Document Export Service delegated through AI Gateway `routeAndExecute` | SI-3C |
| **5** | `server/complianceNewsTickerRoutes.ts`<br>`POST /api/v1/compliance-ticker/analyze` | `GoogleGenAI.models.generateContent`<br>model: `gemini-2.5-flash` | `INTERNAL` (Regulatory feeds & summaries) | **LOW** | Regulatory Ticker Skill (`server/services/ai/skills/RegulatoryTickerSkill.ts`) | SI-3C |
| **6** | `server/meetingAiScopeRoutes.ts`<br>`POST /api/v1/meeting-scope/extract` | `GoogleGenAI.models.generateContent`<br>model: `gemini-2.5-pro` | `CONFIDENTIAL` (Meeting notes & auditor scope) | **HIGH** | Audit Scoping Skill (`server/services/ai/skills/AuditScopeSkill.ts`) | SI-3C |

---

## 3. Detailed Migration Runbook per Route

### 3.1 Migration of `POST /api/v1/ai/multi-turn-chat`
- **Current Behavior:** Authenticates tenant via JWT; strips non-descriptive context; invokes `@google/genai` directly with manual model cascade (`gemini-3.1-pro-preview` $\to$ `gemini-3.8-flash` $\to$ `gemini-3.1-flash-lite`).
- **Target Path:**
  1. Frontend sends chat turn to `/api/v1/ai/conversations/:id/messages` (SI-3B-3).
  2. Orchestrator classifies intent and evaluates user permissions.
  3. `ProviderRouter.routeAndExecute` dispatches to `GeminiProviderAdapter` (or `FakeProvider` under Mode P).
  4. Response is validated for grounding and token counts before delivery.
- **Parity Criteria:** Responses match role persona prompts; latency is within 15s deadline; token usage and estimated costs are logged to `UsageAndCostLedger`.
- **Rollback Strategy:** Revert router mount in `server.ts` to `geminiAiChatRouter` via feature flag `SKANDA_USE_LEGACY_AI_CHAT=1`.

### 3.2 Migration of `POST /api/v1/ai/generate-policy`
- **Current Behavior:** Takes exhaustive company IT infrastructure details and prompts Gemini to produce JSON sections.
- **Target Path:**
  1. Route moves behind `policyGovernanceRoutes.ts`.
  2. Pre-transmission data protection masks employee names and validates IT parameters.
  3. Dispatches via `ProviderRouter` with structured schema enforcement.
  4. Outputs verified and attested by human compliance officer.
- **Parity Criteria:** Generated sections conform to ISO 27001 clauses; zero PII leakage; audit ledger record created before call.

### 3.3 Migration of `PolicyDocxGenerator.ts`
- **Current Behavior:** Contains dynamic `await import('@google/genai')` inside switch cases and direct `fetch('https://api.anthropic.com/v1/messages')`.
- **Target Path:**
  1. Remove provider switch block from `PolicyDocxGenerator.ts`.
  2. Replace with call to `AIProvider.generate()` with prompt and schema.
  3. Completely eliminate Anthropic direct fetch and dynamic imports.
- **Parity Criteria:** Generated docx files maintain full visual formatting and clause fidelity.

---

## 4. Import Boundary Ratchet Specification

### The Rule
No file outside the designated provider transport seam may import `@google/genai`.

### Enforcement Mechanism
An automated regression test (`tests/ai/import-boundary.test.ts`) scans all `.ts` and `.tsx` files in the repository for references to `@google/genai`:
- **Authorized Transport:** `server/services/ai/providers/gemini/GeminiTransport.ts`
- **Explicit Temporary Allowlist:**
  1. `server/geminiAiChatRoutes.ts`
  2. `server/policyGenerationRoutes.ts`
  3. `server/services/PolicyDocxGenerator.ts`
- **Ratchet Mechanism:**
  - As each legacy file is migrated, it is removed from the allowlist.
  - The allowlist cannot grow. Any new file importing `@google/genai` causes the test suite to fail immediately.

---

## 5. Migration Sign-Off & Schedule

| Milestone | Target Stage | Prerequisites | Output Deliverable |
| :--- | :---: | :--- | :--- |
| **Ratchet Implementation** | **SI-3B-2** | Gateway Foundation | `tests/ai/import-boundary.test.ts` passing |
| **Conversation Migration** | **SI-3B-3** | Conversation DB Schema | Unified chat API with tenant isolation |
| **Skills & Tools Cutover** | **SI-3B-4** | Tool Catalogue | Multi-turn chat route migrated behind Orchestrator |
| **Policy Generation Cutover**| **SI-3C** | Read-Only GRC Tools | Policy generation and docx export routed via Gateway |
| **Complete Legacy Deprecation**| **SI-3H** | Production Hardening | Zero legacy allowlist entries; remove `@google/genai` imports from `server/` root |
