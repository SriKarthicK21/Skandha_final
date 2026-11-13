# 11 — AI Copilot Architecture

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Governing rule | AI may draft, explain, recommend and pre-fill. AI never approves controls, accepts risks, closes findings, completes activities or declares certification readiness (operating rule 12). |

## 1. Current state [V]

| Aspect | Finding | Evidence |
|---|---|---|
| Provider | Google Gemini via `@google/genai`, API key from `GEMINI_API_KEY`; client sends `User-Agent: aistudio-build` | `geminiAiChatRoutes.ts:9-20`; `server.ts:470+` |
| Call sites | ~20 generation endpoints (15 inline `/api/ai/*`, policy generation, meeting scope, multi-turn chat, news ticker, ISO 42001 AI router) | `server.ts`, `server/*Routes.ts` |
| Models | `gemini-2.0-flash`, `gemini-3.8-flash`, `gemini-3.5-flash`, `gemini-3.1-pro-preview`, `gemini-3.5-transcribe` | Model availability and data-handling terms **[A] — confirm** |
| Context | Copilot prompt receives only `tenantName`, framework, module and a client-supplied `readinessScore` (default 96.4) | `server.ts:4614-4660` |
| Retrieval / RAG | **Not found** (no embeddings, vector store or retrieval; searched `server/`, `src/` for embedding/vector APIs) | — |
| Prompt construction | User text interpolated directly into the instruction prompt | `server.ts:4633-4655` |
| Caching | In-memory cache keyed by `md5(query+framework+module)` — **tenant not in key** → one tenant's answer can be served to another | `server.ts:4657` |
| Audit | No AI interaction logging on AI routes (0 audit calls in AI routers) | grep |
| AuthZ | No permission checks on inline AI routes | doc 10 |
| Fallback | Deterministic heuristics when no key/quota | `server.ts:2135, 2275, 2415` |
| UI | Four chat surfaces (`AICopilotWidget`, `AICopilotDrawer`, `CopilotPanel`, `GeminiMultiTurnChatbot`) | `src/components/ai/` |
| Action suggestions | Model returns `actions: [{moduleId}]` used as navigation — no state change | `server.ts:4651-4653` |

## 2. Target architecture

```mermaid
flowchart TB
  UI["Copilot panel (one component)<br/>page context + selected record"] -->|"POST /api/v2/copilot/…"| GW
  subgraph Server
    GW["AI Gateway<br/>authN · ai.invoke · rate/quota per tenant · entitlement"]
    CA["Context Assembler<br/>(structured, permission-filtered)"]
    RET["Retriever<br/>tenant + permission filter applied IN the query"]
    GUARD_IN["Input guardrails<br/>injection screening · PII redaction policy"]
    PROMPT["Prompt builder<br/>system policy · delimited untrusted content · JSON schema"]
    LLM["Model adapter<br/>(provider-agnostic; enterprise endpoint)"]
    GUARD_OUT["Output guardrails<br/>schema validation · citation check · action allow-list"]
    SUG["Suggestion store<br/>status = draft"]
    LEDGER["Durable audit ledger<br/>ai_interactions"]
  end
  subgraph Data["Tenant data (RLS)"]
    REC[("Records: org profile, frameworks, roadmap,<br/>risks, controls, evidence metadata, findings, policies")]
    IDX[("Search index / vector store<br/>tenant-partitioned, ACL metadata")]
    KB[("Global knowledge: SKANDA-authored guidance,<br/>licensed standard excerpts only if licensed")]
  end
  GW --> CA --> RET
  RET --> REC
  RET --> IDX
  RET --> KB
  CA --> GUARD_IN --> PROMPT --> LLM --> GUARD_OUT --> SUG
  GW --> LEDGER
  GUARD_OUT --> LEDGER
  SUG -->|"user clicks Apply → normal permissioned API"| API["Domain APIs (/api/v2/…)"]
```

## 3. Context assembly

| Context element | Source | Filter |
|---|---|---|
| User & permissions | Token claims + role/department tables | — |
| Organisation profile | Approved discovery data | tenant |
| Frameworks & roadmap position | `tenant_frameworks`, `roadmap_activities` | tenant; department for P4/P5 |
| Current record | Page context (ID only from client; server reloads by ID with ABAC) | tenant + ABAC |
| Related records | Risks/controls/evidence metadata/findings linked to current record | tenant + ABAC |
| Evidence content | Extracted text of **approved or own** evidence only | tenant + ABAC + status |
| Guidance knowledge | SKANDA-authored explanations, glossary, templates | global, read-only |

The client never sends record content or scores; it sends identifiers. The server reloads everything under the caller's permissions (removes the `readinessScore` injection path).

## 4. Tenant-isolated, permission-filtered retrieval

| Requirement | Design |
|---|---|
| Isolation | Index partitioned per tenant (separate namespace/collection or mandatory `tenant_id` filter enforced by the retrieval service, never by the model); PostgreSQL + `pgvector` with RLS is the default proposal **[A — decision D6]** |
| Pre-retrieval filtering | Query includes `tenant_id = ctx.tenantId AND (acl_departments && ctx.departments OR acl_roles && ctx.roles)`; post-filtering is prohibited as the primary control |
| ACL metadata | Each chunk stores tenant, source record, department, sensitivity, status; re-indexed on permission/status change |
| Deletion | Record deletion/retention purge cascades to index (event-driven) |
| Caches | Cache key includes tenant, user permission hash and record versions; or no caching of tenant-context answers |
| Cross-tenant test | Seed two tenants with distinctive canary strings; assert retrieval and answers for tenant A never contain tenant B canaries (doc 14) |

## 5. Guardrails

| Threat | Control |
|---|---|
| Prompt injection via uploaded documents | Treat document text as data: wrapped in delimited blocks with provenance; system policy forbids following instructions inside data; heuristic + classifier screening; tool/action list is server-fixed, never derived from document text |
| Prompt injection via user input | Same delimiting; refusal policy for out-of-scope requests |
| Data exfiltration | Output scanner for other-tenant identifiers/canaries; no URLs fetched by the model; no tool that reads arbitrary records |
| Hallucinated standards | Citations restricted to catalogue IDs present in `requirements`; unknown clause/control IDs stripped and flagged; edition shown |
| Over-reach | Allowed suggestion types: explain, draft text, pre-fill form fields, propose next action, open workflow. Disallowed: any status transition, approval, acceptance, closure, readiness statement |
| Model/provider risk | Provider-agnostic adapter; enterprise endpoint with contractual no-training/retention terms **[A — decision D5]**; per-tenant opt-out of AI |
| Cost/abuse | Per-tenant quotas tied to entitlements; per-user rate limits |

## 6. Human approval and audit logging

| Event | Logged fields (`ai_interactions` + durable ledger) |
|---|---|
| Invocation | tenant, user, role, page/record context IDs, prompt hash + redacted prompt, retrieved source IDs & versions, model + version, latency, token counts |
| Output | output hash, citations, guardrail results, suggestion IDs |
| Apply | user who applied, target API call, resulting record version; the AI suggestion is linked as `origin=ai_suggestion` on the record |
| Approval | Normal approval record; AI-originated content flagged to reviewer; SoD: the user who applied an AI draft cannot be the sole approver where SoD applies |

## 7. Evaluation approach

| Dimension | Method | Release gate (proposed) |
|---|---|---|
| Groundedness | Golden set of ≥ 200 tenant-context Q&A per framework; citation must resolve to provided sources | ≥ 95 % grounded |
| Standards accuracy | Expert-reviewed set on ISO/IEC 27001/27701/42001 explanations | 0 critical errors |
| Isolation | Canary leakage suite (two tenants, departments) | 0 leaks |
| Injection | Red-team corpus (document and chat injection) | 0 policy violations on corpus |
| Action safety | Attempts to induce approvals/closures | 0 state changes |
| Helpfulness for Mode A | Task-completion study with non-GRC users | Target set in Phase 8 |

Thresholds are proposals for product-owner approval.

## 8. Reuse

| Reuse | From |
|---|---|
| Gemini client & fallback logic | `server.ts` `executeGeminiWithFallback` (refactor into adapter) |
| Copilot markdown rendering | `CopilotMarkdown.tsx` |
| ISO 42001 AI governance capabilities (AI-SIA, red-team) | `iso42001Routes.ts` — SKANDA's own Copilot should be registered in its own AI inventory |
| Durable ledger | `DurableAuditLedger.ts` |
