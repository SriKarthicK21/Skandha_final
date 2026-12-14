# SKANDA ENTERPRISE GRC — AI PROVIDER GOVERNANCE REPORT

**Document ID:** `SKD-CF-P04-012`  
**Live AI Verification Decision (`CF-DEC-13`):** `PENDING_HUMAN_DECISION`  
**Copilot Boundary Decision (`CF-DEC-06`):** `PENDING_HUMAN_DECISION`

---

## 1. Per-Provider Truthful Readiness Matrix (`TruthfulProviderReadiness`)

Verified live via `GET /api/v1/frameworks/ai/provider-readiness` and `TruthfulProviderReadiness.inspectProviders()` (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` all **`UNSET`**):

| Provider | Env Credential Var | Observed Env State | Crosswalked `readinessState` | `gatewayStatus` | Live Execution Enabled |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Google Gemini** (`google-gemini`) | `GEMINI_API_KEY` | `UNSET` | `NOT_CONFIGURED` | `UNAVAILABLE` | `false` |
| **OpenAI** | `OPENAI_API_KEY` | `UNSET` | `NOT_CONFIGURED` | `UNAVAILABLE` | `false` |
| **Anthropic** | `ANTHROPIC_API_KEY` | `UNSET` | `NOT_CONFIGURED` | `UNAVAILABLE` | `false` |

Synthetic credential test (`phase-0-2-foundation.test.ts:154-158` passing `{ GEMINI_API_KEY: 'synth-key' }`) confirms configured-but-unverified keys resolve to `readinessState: 'CONFIGURED'` / `gatewayStatus: 'PENDING_APPROVAL'` with `productionExecutionEnabled: false`.

---

## 2. Copilot & RAG Enforcement Summary

- **Backend Route & Engine (`POST /api/v1/frameworks/ai-copilot` & `FrameworkFactoryEngine.queryCopilot`):** Enforces `authoritativeFrameworkRegistry.assertLicencePermitsAction(code, 'AI_RETRIEVAL')`, rejecting restricted/unlicensed frameworks (`PCI_DSS_V4_0_1`, `CIS_CONTROLS_V8`, `HIPAA_SECURITY_PRIVACY`) with **`403 LICENCE_BLOCKED`**.
- **Frontend Pre-Guard (`FrameworkFactoryWorkspace.tsx:266-277`):** Blocks restricted/unlicensed framework selections in `onQueryCopilot` prior to engine delegation using backend-derived capability state.
- **Outbound Screening Gap (`server.ts:2549`, `server.ts:6825`):** Recorded as Change Requests on shared other-owner files pending `CF-DEC-08` & `CF-DEC-13` closure.
- **Authoritative Status:** Live AI execution `NOT_EXECUTED_BLOCKED_ON_CF_DEC_13`; zero fabricated AI responses emitted.
