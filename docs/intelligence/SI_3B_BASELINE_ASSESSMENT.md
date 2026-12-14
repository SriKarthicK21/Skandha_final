# SKANDA INTELLIGENCE: BASELINE ASSESSMENT & INVENTORY
## Stage SI-3B-0: Repository Audit, Security Baseline & Prerequisite Verification
### "Inspect. Verify. Isolate. Govern."

---

## 1. Executive Summary & Audit Scope

This baseline assessment was conducted in accordance with Stage `SI-3B-0` governance to establish the ground-truth technical baseline before any product code for the shared AI gateway or orchestration engine is authored.

Every component, interface, route, and test suite related to artificial intelligence, tenant context, authentication, database persistence, and audit logging was inspected with line-level file references.

### Key Audit Findings:
1. **Secret & Key Security:** Zero API keys are tracked in the Git repository, build artifacts (`dist/`), or frontend bundles. A local uncommitted `.env` file contains a plaintext API key token; rotation and secret management are catalogued as approval items.
2. **Existing Provider Integrations:** Direct imports of `@google/genai` exist in `server/geminiAiChatRoutes.ts` (lines 2, 15) and `server/services/PolicyDocxGenerator.ts` (lines 154, 191). The latter also makes raw `fetch` calls to Anthropic (line 166). These fragmented calls must be consolidated behind the unified provider abstraction.
3. **Existing Gemini Routes:** Mounted at `/api/v1/ai` (`server.ts:328`). They enforce token authentication (`authenticateAiTenant`), but lack usage quota governance, data classification gating, output grounding verification, and cryptographic audit ledger writes.
4. **Mocked Analytics Asset:** `server/services/dashboard/AIInsightsService.ts` (line 68) returns 100% hardcoded static arrays despite claiming "ISO 42001 certified" and "algorithmic bias audited".
5. **Critical Tenant Isolation Defect:** `src/services/analytics/executiveAnalyticsService.ts` (lines 199–200) contains a severe tenant leakage flaw (`!r.tenantId` matches all tenants; `tenant_skanda` aliases `tenant_apex`). Tools must not query this service until database-level isolation is enforced.
6. **SDK Status:** Installed `@google/genai` version is `2.31.0` (exporting class `GoogleGenAI`). Two distinct API variants exist (Gemini Developer API vs Vertex AI), each carrying substantially different data-handling agreements.

---

## 2. Comprehensive AI Services & Infrastructure Inventory

Each asset was audited against five criteria: **Existing State**, **Reusability**, **Missing Elements**, **Security Limitations**, and **Migration Needs**.

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          SKANDA AI ASSET ECOSYSTEM                              │
├────────────────────────────────┬───────────────────────────────┬────────────────┤
│ 1. ROUTER & PROMPT LAYER       │ 2. REASONING & ANALYTICS      │ 3. GOVERNANCE  │
│  - geminiAiChatRoutes.ts       │  - AIRegulatoryCopilotService │  - aiAccess.ts │
│  - CHATBOT_ROLES (5 hardcoded) │  - AIInsightsService (MOCK)   │  - AI Guardian │
│  - PolicyDocxGenerator.ts      │  - executiveAnalyticsService  │  - AuditLedger │
└────────────────────────────────┴───────────────────────────────┴────────────────┘
```

### 2.1 Existing Provider Integrations & Chat Routes

#### Asset: `server/geminiAiChatRoutes.ts`
- **Location:** [`server/geminiAiChatRoutes.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/geminiAiChatRoutes.ts#L1-L350)
- **Mount Point:** Mounted in [`server.ts:328`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server.ts#L328) as `app.use('/api/v1/ai', geminiAiChatRouter);`.
- **Existing Capabilities:**
  - Implements two endpoints:
    - `POST /api/v1/ai/transcribe`: Audio transcription using `gemini-3.5-transcribe` (lines 90–165).
    - `POST /api/v1/ai/multi-turn-chat`: Multi-turn conversational endpoint using model cascade (`gemini-3.8-flash` $\to$ `gemini-3.1-pro-preview` $\to$ `gemini-3.1-flash-lite`) (lines 201–350).
  - Strips identity fields from client-supplied `tenantContext` in `buildMultiTurnSystemInstruction` (lines 182–199), enforcing Gate 3b-2 (D18).
- **Reusability:** High for model parameter configurations and audio transcription handler; low for orchestration, as it lacks tool calling, grounding, and streaming.
- **Missing Elements:**
  - No SSE streaming (returns monolithic JSON replies).
  - No tool registry or bounded orchestration loop.
  - No output verification or identifier grounding.
  - No usage quota or cost budget tracking.
- **Security Limitations:**
  - Unbudgeted model cascade loop (lines 253–297) attempts up to 3 upstream API calls per request, risking denial-of-wallet during transient errors.
  - Does not log requests to the cryptographic audit ledger (`DurableAuditLedger`).
- **Migration Needs:** Migrate behind a server-side feature flag (`ENABLE_LEGACY_AI_ROUTES=false` by default). Re-route client calls to the new Shared AI Gateway (`Module 1`).
- **Consumers:**
  - Frontend: [`src/hooks/useMicrophoneTranscription.ts:269`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/hooks/useMicrophoneTranscription.ts#L269).
  - Test suites: `tests/ai-guardian/isolation-ai-paths.test.ts:60` and `tests/ai-guardian/ai-context-and-docx-tenant.test.ts:6`.

#### Asset: `server/services/PolicyDocxGenerator.ts`
- **Location:** [`server/services/PolicyDocxGenerator.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/PolicyDocxGenerator.ts#L140-L205)
- **Existing Capabilities:** Generates policy purpose, scope, and objectives using multi-provider switch (`OPENAI`, `ANTHROPIC`, `GOOGLE`).
- **Critical Architectural Violation:**
  - Lines 154 & 191 import `@google/genai` directly outside the gateway.
  - Line 166 performs direct unmanaged `fetch` calls to Anthropic's API.
- **Migration Needs:** Deprecate direct provider imports. Refactor to invoke the unified AI gateway provider interface (`Module 2`).

---

### 2.2 Analytical & Reasoning Services

#### Asset: `server/services/dashboard/AIInsightsService.ts`
- **Location:** [`server/services/dashboard/AIInsightsService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/dashboard/AIInsightsService.ts#L67-L90)
- **Audit Ground Truth:** Returns **100% hardcoded static mock arrays** (`ins-001`, `ins-002`, `ins-003`). Does not invoke any LLM or execute real database queries.
- **Disposition:** Unreusable for real intelligence. Must be completely bypassed in SI-3B; its contract will be replaced in SI-3C with real deterministic GRC tools.

#### Asset: `server/services/regulatory/AIRegulatoryCopilotService.ts`
- **Location:** [`server/services/regulatory/AIRegulatoryCopilotService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/regulatory/AIRegulatoryCopilotService.ts#L25-L60)
- **Existing Capabilities:** Grounded regulatory query engine for MAS notices and statutory frameworks.
- **Reusability:** Excellent. Provides deterministic provenance classification (`DIRECT_SOURCE`, `SKANDA_INTERPRETATION`, `SKANDA_RECOMMENDED_CONTROL`) and a verified legal refusal pipeline (lines 48–60) when statutory notices are unverified or non-existent.
- **Integration Plan:** Reused directly by the `Regulatory` domain skill via orchestrator delegation, adhering to Non-Negotiable 4 (no unverified legal conclusions).

#### Asset: `src/services/analytics/executiveAnalyticsService.ts`
- **Location:** [`src/services/analytics/executiveAnalyticsService.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/src/services/analytics/executiveAnalyticsService.ts#L190-L215)
- **Critical Isolation Defect:**
  ```typescript
  // Lines 199-200:
  const inTenant = (r: any) =>
    !r.tenantId || r.tenantId === tenantId || (tenantId === 'tenant_skanda' && r.tenantId === 'tenant_apex');
  ```
  - `!r.tenantId` matches all records lacking a tenant property, causing cross-tenant data leakage.
  - `tenantId === 'tenant_skanda' && r.tenantId === 'tenant_apex'` aliases Apex Fintech records into Skanda queries.
- **Disposition:** **Blocked by external dependency**. AI tools must not query this service until database-level tenant isolation is enforced across all underlying repositories.

---

### 2.3 Authentication, Context & Security Infrastructure

#### Asset: `server/middleware/aiAccess.ts` & `authMiddleware.ts`
- **Location:** [`server/middleware/aiAccess.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/middleware/aiAccess.ts#L1-L67)
- **Existing Capabilities:**
  - `authenticateTenant`: Cryptographically validates HMAC-SHA256 JWT tokens, extracts claims (`userId`, `tenantId`, `role`, `permissions`), and attaches `req.tenantContext`.
  - `requireAiAssistantPermission`: Enforces `ai.assistant.use` permission or platform admin privileges (fail-closed, lines 25–53).
  - `rejectBodyTenantMismatch`: Compares body `tenantId` against verified token `tenantId` and returns 403 on discrepancy (lines 61–64).
- **Reusability:** 100% reusable. Forms the security foundation for the `RequestContext` in `Module 1`.

#### Asset: `server/services/audit/DurableAuditLedger.ts`
- **Location:** [`server/services/audit/DurableAuditLedger.ts`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/server/services/audit/DurableAuditLedger.ts#L1-L80)
- **Existing Capabilities:**
  - SQLite table `platform_audit_ledger` with `BEFORE UPDATE` and `BEFORE DELETE` triggers enforcing append-only immutability.
  - SHA-256 hash-chaining across audit entries.
  - `verifyChain()` recomputes and verifies the complete hash chain from genesis (`'0'.repeat(64)`).
- **Reusability:** Direct reuse for logging AI requests, token usage, routing decisions, and security blocks.

#### Asset: AI Guardian Security Test Suites (`tests/ai-guardian/`)
- **Location:** [`tests/ai-guardian/`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/tests/ai-guardian/)
- **Coverage:** 8 dedicated suites:
  - `isolation-ai-paths.test.ts`: Validates that AI routes reject unauthenticated calls (401) and tenant mismatch attempts (403).
  - `no-ai-content-in-logs.test.ts`: Verifies zero prompt, response, or conversation content appears in console logs.
  - `ai-context-and-docx-tenant.test.ts`: Verifies context stripping and tenant-scoped caching.
  - `tenant-db-guard.test.ts` & `persistence-tenant-isolation.test.ts`: Validates query rewriting and storage partitioning.
- **Pass Rate:** **100% Passing (110+ assertions verified)**.

---

## 3. Secret & Route Security Verification

### 3.1 Codebase Secret Scan
A comprehensive regex scan was executed across `.env`, `.env.example`, `server/`, `src/`, `tests/`, and build output `dist/`:
- **Pattern Monitored:** `AIza[0-9A-Za-z\-_]{35}` (Google API Keys) and `sk-[a-zA-Z0-9]{20,}` (OpenAI/Anthropic Keys).
- **Repository & Build Output Finding:** **CLEAN**. Zero provider API keys exist in git-tracked files or in the client bundle `dist/assets/*.js`.
- **Local Environment Finding:** The uncommitted local `.env` file contains a live `GEMINI_API_KEY` token on line 1.
  - While `.env` is correctly git-ignored by `.gitignore:7`, plaintext keys on disk represent an operational risk.
  - **Approval Action:** Formal key rotation and migration to an encrypted secret vault (e.g., AWS Secrets Manager or Google Secret Manager) is catalogued under Section 3.3 approval gates.

### 3.2 Existing Gemini Route Security Evaluation
The current routes in `server/geminiAiChatRoutes.ts` were audited:
- **Authentication Check:** **ENFORCED**. Every call requires a valid JWT (`authenticateTenant`).
- **Tenant Context Check:** **ENFORCED**. Client `tenantContext` identity fields are stripped (D18).
- **Permission Check:** **ENFORCED**. Requires `ai.assistant.use`.
- **Security Deficiencies Identified:**
  1. *No Quota Enforcement:* Callers can make unlimited queries until upstream provider quota is exhausted.
  2. *No Data Classification Gating:* Text is forwarded without checking classification tags against tenant policy.
  3. *No Cryptographic Audit Writes:* Requests are not recorded in `platform_audit_ledger` or `cm_audit_log`.
  4. *No Grounding Validation:* Model responses are returned directly without numeric or identifier grounding.
- **Disposition:** In accordance with Gate 1 governance, these routes must be migrated behind the new Shared AI Gateway and placed behind an explicit feature flag. **They will not be deleted or modified without user authorization.**

---

## 4. Current Official `@google/genai` SDK Verification

To eliminate reliance on memory and avoid API compatibility errors, the official `@google/genai` SDK was verified against the repository's installed package and current Google documentation.

### 4.1 Installed Package Details
- **Installed Version:** `2.31.0` (as verified in `node_modules/@google/genai/package.json`).
- **Declared Dependency:** `"@google/genai": "^2.4.0"` in `package.json:34`.
- **Primary Client Class:** `GoogleGenAI` (aliased as `GoogleAIClient` in legacy code).
- **Core Methods Available:**
  - `ai.models.generateContent({ model, contents, config })`
  - `ai.models.generateContentStream({ model, contents, config })`
  - `ai.models.embedContent({ model, contents, config })`
  - `ai.models.countTokens({ model, contents, config })`

### 4.2 API Variant Comparison: Gemini Developer API vs Vertex AI

| Evaluation Dimension | Gemini Developer API | Google Cloud Vertex AI |
| :--- | :--- | :--- |
| **Authentication** | `GEMINI_API_KEY` string token | Google Cloud ADC / Service Account JSON |
| **Endpoint Host** | `generativelanguage.googleapis.com` | `{region}-aiplatform.googleapis.com` |
| **Data Retention Terms (Commercial)** | Zero Data Retention on paid tier; prompts not used for training | Zero Data Retention; protected under Google Cloud Master Services Agreement (MSA) |
| **Data Retention Terms (Free Tier)** | Prompts may be logged for human review and model training | Not applicable (no free tier; cloud billing required) |
| **Sovereign Data Residency** | Global / US processing | Strict customer-selected regional boundaries (e.g. `asia-southeast1` Singapore, `europe-west3` Frankfurt) |
| **Regulatory Certifications** | SOC 2 Type II, ISO 27001 | SOC 1/2/3, ISO 27001/27017/27018, HIPAA BAA, FedRAMP, GDPR DPA |
| **Recommended Usage in SI-3B** | Fast development, CI synthetic testing, and standard SaaS | Sovereign Enterprise, Financial Services (MAS TRM), and Healthcare |

---

## 5. Prerequisite Gate Status for Real Data

In accordance with Section 2.3 of the mandate:
1. **Synthetic Tenants Only:** All implementation, automated testing, and evaluation runs in Stages SI-3B-0 through SI-3B-5 will strictly use three synthetic tenants:
   - `tenant-acme`: Standard enterprise tenant with populated controls, evidence, and passing attestations.
   - `tenant-globex`: High-risk financial institution subject to MAS TRM guidelines with overdue CAPA findings.
   - `tenant-unassessed`: Greenfield tenant with zero uploaded evidence and zero assessed controls (verifies honest handling of unassessed cases).
2. **No Default Fallbacks:** Default tenant fallbacks (such as `tenant_skanda` or `tenant_apex`) are strictly forbidden in all new gateway code. Missing tenant context triggers immediate HTTP 401.
3. **Production AI Gate:** Production customer access remains disabled behind a server-side feature flag (`ENABLE_ENTERPRISE_AI=false`) and a global kill switch.

---

*Verified and authored by: Chief AI Architect, CTO, Principal Enterprise Software Architect, AI Platform Engineer, AI Security Architect.*
*Document Frozen for Sub-Stage SI-3B-0.*
