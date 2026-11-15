# 09 — AI route and provider inventory (Gate 3b-1)

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-15 |
| Scope | Gate 3b-1: AI paths only. The 13 legacy routers, the persistence blob and RLS are Gate 3b-2 and were not touched. |
| Method | Static search of `server.ts` and `server/` for `executeGeminiWithFallback`, `GoogleGenAI` / `@google/genai`, `/api/ai`, `geminiAiChatRoutes` and every other model client; client call sites from `src/`. Line numbers are post-change. |
| Rows | **33** |
| Rows with any gap | **31** — 28 fixed in this gate, 3 open/recorded (O-18 and two direct provider calls) |

`token` in the tenant-source column means `req.tenantContext.tenantId`, which is built only from verified JWT claims (`server/middleware/authMiddleware.ts:440-490`). No AI route reads identity from body, query or header.

## 1. Inventory

| route / function | file:line | router-level auth? | permission? | tenant source | uses AI cache? | logs request/response content? | client call sites | client sends token? | gap |
|---|---|---|---|---|---|---|---|---|---|
| `GET /api/ai/iso42001-telemetry` | server.ts:983 | yes (route-level `...authenticateAiTenant`) | ai_assistant.use | token | yes | no | src/components/modules/ISO42001WorkbenchModule.tsx:60 | yes (fetch interceptor) | FIXED (had none); shadowed by router at server.ts:333 |
| `POST /api/ai/iso42001-redteam` | server.ts:1007 | yes | ai_assistant.use | token | yes | no | src/components/modules/ISO42001WorkbenchModule.tsx:77 | yes | FIXED (had none); shadowed by router at server.ts:333 |
| `POST /api/ai/audit-evidence` | server.ts:2412 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | EvidenceUploadModule.tsx:258; LiveSecurityScannerModule.tsx:192 | yes | FIXED (had none) |
| `POST /api/ai/reports-analytics-summary` | server.ts:2700 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/components/modules/ReportsAnalyticsModule.tsx:2087 | yes | FIXED (had none) |
| `POST /api/ai/predictive-maturity` | server.ts:3095 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/services/predictiveMaturityService.ts:66 | yes | FIXED (had none) |
| `POST /api/ai/dpdp-auto-tag` | server.ts:3523 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/services/dpdpAutoTagService.ts:198 | yes | FIXED (had none) |
| `POST /api/ai/dpdp-auto-tag-batch` | server.ts:3685 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/services/dpdpAutoTagService.ts:246 | yes | FIXED (had none) |
| `POST /api/ai/iso-auto-tag` | server.ts:4433 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/services/isoAutoTagService.ts:874 | yes | FIXED (had none) |
| `POST /api/ai/iso-auto-tag-batch` | server.ts:4590 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/services/isoAutoTagService.ts:928 | yes | FIXED (had none) |
| `POST /api/ai/copilot-chat` | server.ts:4628 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/components/ai/AICopilotWidget.tsx:230 | yes | FIXED (had none) |
| `POST /api/ai/regulatory-intelligence` | server.ts:4715 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | RegulatoryIntelligenceWidget.tsx:93; masCircularHorizonService.ts:387 | yes | FIXED (had none) |
| `POST /api/ai/global-regulatory-news` | server.ts:5017 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | GlobalRegulatoryNewsWidget.tsx:125 | yes | FIXED (had none) |
| `POST /api/ai/mas-policy-template` | server.ts:5408 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | MASQuickFixPolicySidebar.tsx:109 | yes | FIXED (had none) |
| `POST /api/ai/translate-policy` | server.ts:6006 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | src/utils/policyTranslator.ts:794 | yes | FIXED (had none) |
| `POST /api/ai/iso-auditor-generate` | server.ts:6091 | yes | ai_assistant.use | token | yes (tenant-scoped) | no | iso27001PolicyEngine.ts:319 | yes | FIXED (had none) |
| `POST /api/v1/ai/transcribe` | server/geminiAiChatRoutes.ts:90 | yes (router-level) | ai_assistant.use | token | no (no cache in this file) | no | src/hooks/useMicrophoneTranscription.ts:269 | yes | FIXED (had none) |
| `POST /api/v1/ai/multi-turn-chat` | server/geminiAiChatRoutes.ts:174 | yes (router-level) | ai_assistant.use | token | no | no | src/components/ai/GeminiMultiTurnChatbot.tsx:194 | yes | FIXED (had none) |
| `POST /api/ai/generate-policy` | server/policyGenerationRoutes.ts:60 | yes (router-level) | ai_assistant.use | token | no | no | AIPolicyGeneratorModule.tsx:51 | yes | FIXED (had none) |
| `GET /api/ai/policy-templates` | server/policyGenerationRoutes.ts:121 | yes (router-level) | ai_assistant.use | token | no | no | AIPolicyGeneratorModule.tsx:43 | yes | FIXED (had none) |
| `GET /api/v1/meetings` | server/meetingAiScopeRoutes.ts:27 | yes (router-level) | ai_assistant.use | token | no | no | none found in src/ | yes | FIXED (had none) |
| `POST /api/v1/meetings/generate-scope` | server/meetingAiScopeRoutes.ts:44 | yes | ai_assistant.use | token | no | no | AiSuggestedScopeChecklist.tsx:62 | yes | FIXED (had none) |
| `POST /api/v1/meetings/generate-agenda` | server/meetingAiScopeRoutes.ts:147 | yes | ai_assistant.use | token | no | no | DynamicAgendaPreview.tsx:84 | yes | FIXED (had none) |
| `POST /api/v1/meetings/extract-entities` | server/meetingAiScopeRoutes.ts:311 | yes | ai_assistant.use | token | no | no | none found in src/ | yes | FIXED (had none) |
| `POST /api/v1/meetings/generate-summary` | server/meetingAiScopeRoutes.ts:417 | yes | ai_assistant.use | token | no | no | LiveMeetingTranscriptView.tsx:240 | yes | FIXED (had none) |
| `POST /api/v1/meetings/analyze-sentiment` | server/meetingAiScopeRoutes.ts:642 | yes | ai_assistant.use | token | no | no | LiveMeetingTranscriptView.tsx:199 | yes | FIXED (had none) |
| `POST /api/v1/meetings/detect-speakers` | server/meetingAiScopeRoutes.ts:820 | yes | ai_assistant.use | token | no | no | LiveMeetingTranscriptView.tsx:157 | yes | FIXED (had none) |
| `ALL /api/v1/compliance-news-ticker` (+`/headlines`, `/items`) | server/complianceNewsTickerRoutes.ts:280 | yes (route-level) | ai_assistant.use | token | own in-file news cache, **not** tenant-keyed (carries no tenant data) | no | ComplianceNewsTicker.tsx:105 | yes | FIXED (had none); residual cache note below |
| `GET /api/v1/compliance-news-ticker/stream` (SSE) | server/complianceNewsTickerRoutes.ts:562 | **NO** | none | none (public feed) | no | no | ComplianceNewsTicker.tsx:192 (EventSource) | **no** — EventSource cannot set headers | **OPEN — O-18** |
| `GET /api/ai/iso42001-telemetry` (router) | server/iso42001Routes.ts:1093 | yes (router-level, pre-existing) | ai_governance.read (pre-existing) | token | no | no | ISO42001WorkbenchModule.tsx:60 | yes | none |
| `POST /api/ai/iso42001-redteam` (router) | server/iso42001Routes.ts:1094 | yes (pre-existing) | ai_governance.manage (pre-existing) | token | no | no | ISO42001WorkbenchModule.tsx:77 | yes | none |
| `executeGeminiWithFallback()` | server.ts:514 | n/a (server helper) | n/a | passed explicitly by each caller from `req.tenantContext` | **yes — SHA-256(tenantId, model, feature, request)** | no (feature name + upstream status only) | n/a | n/a | FIXED (cache was keyed by request content only) |
| `PolicyDocxGenerator` direct provider call | server/services/PolicyDocxGenerator.ts:138 | n/a (service) | n/a | none (no tenant in the call) | no | no | internal service | n/a | **OPEN — recorded**: not an HTTP route, no tenant recorded |
| `PolicyDocxGenerator` direct provider call | server/services/PolicyDocxGenerator.ts:175 | n/a (service) | n/a | none | no | no | internal service | n/a | **OPEN — recorded**: same |

## 2. How the token reaches every fetch call site

`src/main.tsx:26-64` wraps `window.fetch` and adds `Authorization: Bearer <token>` to every URL starting with `/api/`. The token comes from `localStorage['grc_portal_state_v1_session_token']`, written on successful login at `src/context/GRCContext.tsx:862`. Every AI client call site in the table is a `fetch` to an `/api/...` URL, so all of them carry the token with **no client change**.

The one exception is `EventSource` (`src/components/dashboard/ComplianceNewsTicker.tsx:192`): the browser API cannot attach an Authorization header. Putting the token in the query string would put a credential into URLs and logs (Rule 5), so this route is left as-is and recorded as **O-18** instead of being broken or worked around unsafely.

## 3. Gaps and disposition

| # | Gap | Disposition |
|---|---|---|
| 1 | 15 `/api/ai/*` routes in `server.ts` had no authentication (the global gate is OFF outside production — `server.ts:147-164`) | **Fixed**: `...authenticateAiTenant` on every route |
| 2 | `/api/v1/ai/transcribe`, `/api/v1/ai/multi-turn-chat` unauthenticated | **Fixed**: router-level auth |
| 3 | `/api/ai/generate-policy`, `/api/ai/policy-templates` unauthenticated | **Fixed**: router-level auth |
| 4 | 7 `/api/v1/meetings/*` AI routes unauthenticated | **Fixed**: router-level auth |
| 5 | AI response cache keyed by request content only — two tenants' identical prompts shared one entry | **Fixed**: `server/lib/aiResponseCache.ts`; no tenant ⇒ cache bypassed; tenant-less/legacy keys always miss |
| 6 | AI-path logs printed error objects, provider messages and parse errors | **Fixed**: type/status/model only; enforced by `tests/ai-guardian/no-ai-content-in-logs.test.ts` |
| 7 | `/api/v1/compliance-news-ticker/stream` (SSE) cannot carry a Bearer token | **Open — O-18** |
| 8 | `PolicyDocxGenerator.ts:138` / `:175` call the provider directly with no tenant | **Open — recorded**, service not route; Gate 3b-2/3c |
| 9 | `iso42001-telemetry` / `iso42001-redteam` are defined twice (router at `server.ts:333` wins; direct handlers shadowed) | **Left in place** (Rule 13); auth added to the shadowed handlers too |
| 10 | `/multi-turn-chat` accepts a `tenantContext` body field used only as prompt background | **Recorded**: identity never comes from it; a contradicting body `tenantId` now returns 403 + audit event |
| 11 | Ticker's in-file news cache has no tenant dimension | **Recorded**: entries are public regulatory headlines, no tenant data; changes only with a tenant-scoped news cache (Gate 5) |

## 4. Endpoints with no gap

- `GET /api/ai/iso42001-telemetry` (router) — `server/iso42001Routes.ts:1093`
- `POST /api/ai/iso42001-redteam` (router) — `server/iso42001Routes.ts:1094`
