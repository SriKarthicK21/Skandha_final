# SKANDA-AIG-PROD-001 — Read-Only AI Egress Static Inventory (`E0` / Mandate §7.7)

| Control Field | Value |
|---|---|
| **Programme ID** | `SKANDA-AIG-PROD-001` (Gate 2 §7.7 Preparatory Artefact — Read-Only) |
| **Evidence Level** | `E0` (Static source scan across `server/` and `server.ts`, `2026-12-07`) |
| **Authoritative Finding** | `AIA-FND-009` (`P0 Critical`: AI Gateway bypass) |

---

## 1. Repository-Wide Server AI Provider Egress Sites

Mandate §7.7 requires **100% of internal AI calls** to route through `ProviderRouter` + `OutboundDataProtection` (`server/services/ai/gateway/`), with fail-closed provider handling, tenant-aware redaction before egress, and an `E3` test failing if any route reaches a provider directly.

Static scan of `server/` and `server.ts` identified **9 files** referencing AI SDKs (`@google/genai`), provider endpoints (`api.anthropic.com`, `api.openai.com`), or `ProviderRouter`:

### 1.1 Approved Gateway Components (Compliant Target Path)
1. `server/services/ai/gateway/ProviderRouter.ts` (`sha256: 84c28cf1fa78653c27e60ce964afeb21d6c9b153e628a366bcfc419cc559e73f`) — Integrates `OutboundDataProtection` before dispatch.
2. `server/services/ai/providers/gemini/GeminiProviderAdapter.ts` (`sha256: 3e2089ac01213712029fb6973a16f207ca4c22a7db63dc6517efdba749b423e2`) — Gateway provider adapter.
3. `server/services/ai/providers/gemini/GeminiTransport.ts` (`sha256: 82d55060c7a1de5c2bd582c3f3ecddaaf0807f5f8d40c81234bc6f51bbe44d97`) — Owns the sanctioned SDK transport for `@google/genai`.

### 1.2 Direct / Unprotected AI Egress Sites (Bypassing `ProviderRouter` + `OutboundDataProtection`)

| # | File | Verified References Observed | Bypass Risk | Remediation Target |
|---|---|---|---|---|
| 1 | `server/geminiAiChatRoutes.ts` (`sha256: e1d2a272...936`) | Imports `GoogleGenAI` (`L2`), instantiates `new GoogleGenAI(...)` (`L12-15`) | Bypasses `ProviderRouter`, `OutboundDataProtection`, quota accounting, and allow-listing (`AIA-FND-009`). | Gate 2 §7.7 (first gateway migration target) |
| 2 | `server.ts` (`sha256: 137bf4b7...d2c`) | Imports `GoogleGenAI` (`L38`), instantiates `geminiClient` (`L523-526`), invokes `executeGeminiWithFallback(...)` (`L6093, 6202, 6347, 6769, 7144`) with fallback behaviour (`L6120-6229, 7169`) | Direct SDK calls from monolith routes bypass gateway DLP redaction, tenant usage ledger, and fail-closed controls. | Gate 2 §7.7 |
| 3 | `server/policyGenerationRoutes.ts` | Imports `GoogleGenAI` (`L16`), instantiates `new GoogleGenAI(...)` (`L27-33`) | Direct SDK call bypassing gateway. | Gate 2 §7.7 |
| 4 | `server/meetingAiScopeRoutes.ts` | Imports `GoogleGenAI, Type` (`L3`), `new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })` (`L11-14`) | Direct SDK call + direct `process.env.GEMINI_API_KEY` read bypassing `SecretProvider` & gateway. | Gate 2 §7.7 |
| 5 | `server/complianceNewsTickerRoutes.ts` | Imports `GoogleGenAI` (`L3`), instantiates `new GoogleGenAI(...)` (`L8-11`) | Direct SDK call bypassing gateway. | Gate 2 §7.7 |
| 6 | `server/services/PolicyDocxGenerator.ts` | Dynamic `import('@google/genai')` (`L154, L191`) AND direct `fetch('https://api.anthropic.com/v1/messages', ...)` (`L166`) | Direct multi-provider SDK + raw HTTP egress bypassing `ProviderRouter` and `OutboundDataProtection`. | Gate 2 §7.7 |

### 1.3 Client UI Reference Note (Non-Egress Inspection Needed at Gate 2.7 / 4)
- `src/components/mas/realtime/FEATGenAIRiskSentinel.tsx` (`L146, 159, 342`) contains literal strings `'api.openai.com/v1/chat/completions'` and `'api.anthropic.com/v1/messages'` — inspect during Gate 2.7 / Gate 5 UI check to verify whether these are display fixtures (cf. `AIG-FND-015`) vs outbound calls.
- All extension provider adapters and content scripts (`extension/lib/adapters/*`) operate client-side inside monitored tabs and must remain strictly aligned with Gate 4.3–4.4 egress rules.
