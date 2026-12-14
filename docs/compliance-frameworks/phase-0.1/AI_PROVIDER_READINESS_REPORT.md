# PHASE 0.1 — AI PROVIDER READINESS & HONESTY REPORT (`CF-F-10`)

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Finding:** `CF-F-10`
- **Live AI Keys During Phase 0.1:** `GEMINI_API_KEY` = `UNSET`, `OPENAI_API_KEY` = `UNSET`, `ANTHROPIC_API_KEY` = `UNSET`
- **Implementation:** [TruthfulProviderReadiness.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-1-worktree/server/services/ai/TruthfulProviderReadiness.ts) wired at `GET /api/v1/frameworks/ai/provider-readiness`

---

## 1. Existing AI Architecture Audit

- Existing gateway abstractions live in `server/services/ai/gateway/` (`ProviderHealth.ts`, `ProviderRouter.ts`, `OutboundDataProtection.ts`, `QuotaManager.ts`, `ModelRegistry.ts`, `UsageAndCostLedger.ts`, `types.ts`) alongside `server/services/ai/providers/` (`AIProvider.ts`, `FakeProvider.ts`, `gemini/`).
- `FakeProvider` (`FakeProvider.ts`) sets `status: ProviderStatus = 'HEALTHY'` unconditionally for test harnesses.
- Phase 0.1 reuses the existing gateway `ProviderStatus` contract (`types.ts`) without duplicating gateway routing or building a competing provider abstraction.

---

## 2. Separated Truthful Readiness State (`TruthfulProviderReadiness`)

`TruthfulProviderReadiness.inspectProviders(env)` strictly separates five independent conditions and refuses to collapse `'configured'` into `'healthy'` or `'ready'`:

| Provider ID | Env Var | Current `credentialState` | `configured` | `authenticated` | `reachable` | `modelAvailable` | `productionExecutionEnabled` | `gatewayStatus` |
|---|---|---|---|---|---|---|---|---|
| `google-gemini` | `GEMINI_API_KEY` | `UNSET` | `false` | `NOT_VERIFIED` | `NOT_VERIFIED` | `NOT_VERIFIED` | `false` | `UNAVAILABLE` |
| `openai` | `OPENAI_API_KEY` | `UNSET` | `false` | `NOT_VERIFIED` | `NOT_VERIFIED` | `NOT_VERIFIED` | `false` | `UNAVAILABLE` |
| `anthropic` | `ANTHROPIC_API_KEY` | `UNSET` | `false` | `NOT_VERIFIED` | `NOT_VERIFIED` | `NOT_VERIFIED` | `false` | `UNAVAILABLE` |

When an env var IS set without an authorized live verification probe:
- `configured: true`
- `authenticated: 'NOT_VERIFIED'`
- `reachable: 'NOT_VERIFIED'`
- `modelAvailable: 'NOT_VERIFIED'`
- `productionExecutionEnabled: false`
- `gatewayStatus: 'PENDING_APPROVAL'`

---

## 3. Fail-Closed Execution & Regulated-Data Interlock

`TruthfulProviderReadiness.assertLiveExecutionPermitted(providerId, liveVerified, evidenceScreens)`:
1. Validates **every** attached evidence `ScreeningResult` through `RegulatedDataScreener.assertEligibleForAiOrRag(...)` first — blocking any `BLOCK` or `QUARANTINE` artifact from reaching an external AI model (`REGULATED_DATA_AI_EXTRACTION_BLOCKED`, HTTP `403`).
2. Requires `status.configured === true` AND `liveVerified === true`, otherwise failing closed with `AI_PROVIDER_UNVERIFIED` (HTTP `503`) rather than falling back to fabricated mock completions.

All unit assertions and `GET /api/v1/frameworks/ai/provider-readiness` route checks passed in `phase-0-1-remediation.test.ts` (3/3 clean-room runs).
