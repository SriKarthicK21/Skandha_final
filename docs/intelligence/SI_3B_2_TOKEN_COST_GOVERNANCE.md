# SKANDA INTELLIGENCE — STAGE SI-3B-2: TOKEN USAGE, QUOTA & COST GOVERNANCE
**Document Reference:** SKD-INTEL-SI-3B-2-COST-GOV  
**Classification:** RESTRICTED — ENTERPRISE FINANCIAL & RESOURCE GOVERNANCE  
**Version:** 1.0.0  
**Effective Date:** 2026-11-18  
**Author:** Chief AI Architect, CFO / Finance Operations, Senior Backend Engineer  

---

## 1. Executive Summary

This directive establishes the architectural governance model for token counting, quota enforcement, and financial cost estimation across the Skanda AI Gateway.

---

## 2. Usage & Cost Ledger (`UsageAndCostLedger`)

The ledger (`server/services/ai/gateway/UsageAndCostLedger.ts`) maintains an immutable accounting audit trail of all AI consumption events:
- **Recorded Fields:** `id`, `correlationId`, `tenantId`, `userId`, `providerId`, `modelId`, `inputTokens`, `outputTokens`, `totalTokens`, `cachedTokens`, `durationMs`, `costUsd`, `status`, `timestamp`.
- **Zero Fabrication Principle:** If the upstream provider omits token usage fields, the status is marked `RESERVED_UNVERIFIED` and `costUsd` is set to `null` ("estimate unavailable"). The platform **never fabricates or guesses token consumption**.
- **Two-Phase Accounting:**
  1. *Reservation Phase:* An internal budget hold is recorded prior to calling the transport.
  2. *Reconciliation Phase:* Upon response receipt, the reservation is reconciled against actual provider-reported metrics.

---

## 3. Atomic Quota Management (`QuotaManager`)

The `QuotaManager` (`server/services/ai/gateway/QuotaManager.ts`) enforces multi-tenant resource boundaries:
- **Atomic Concurrency Protection:** Token counters increment and decrement atomically under concurrent request loads.
- **Configurable Limits (Per Decision SI-D06):**
  - Enterprise Tenant Default: 2,000 requests/day, 10,000,000 tokens/day, 200,000,000 tokens/month, 32,000 tokens/request.
  - Pro Tenant Default: 500 requests/day, 2,500,000 tokens/day.
- **Fail-Closed Availability Rule:** If the quota store becomes unreachable or encounters persistence degradation, the gateway fails closed with HTTP 429 `QUOTA_EXCEEDED` to prevent uncontrolled financial overrun.
- **Retry-After Calculation:** When daily request or token thresholds are breached, the error response carries a calculated `Retry-After` header indicating seconds remaining until midnight UTC.

---

## 4. Official Model Pricing Structure (Versioned as of 2026-11-18)

| Model | Input Price / 1M Tokens | Output Price / 1M Tokens | Cached Input / 1M Tokens |
| :--- | :---: | :---: | :---: |
| `gemini-3.1-pro-preview` | $1.250000 | $5.000000 | $0.312500 |
| `gemini-3.8-flash` | $0.150000 | $0.600000 | $0.037500 |
| `gemini-3.1-flash-lite` | $0.075000 | $0.300000 | $0.018750 |
| `text-embedding-004` | $0.025000 | $0.000000 | N/A |
| `gemini-3.5-transcribe` | Unrepresented | Unrepresented | N/A |

*Estimates are calculated per request as: $\text{Cost} = (\text{Input} \times P_{\text{in}} + \text{Output} \times P_{\text{out}} + \text{Cached} \times P_{\text{cache}}) / 10^6$.*
