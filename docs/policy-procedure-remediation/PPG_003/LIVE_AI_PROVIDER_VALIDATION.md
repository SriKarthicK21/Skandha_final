# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### LIVE AI PROVIDER VALIDATION & ERROR GOVERNANCE REPORT (WS-01)

**Document Reference:** SKANDA-PPG-PRV-003  
**Workstream:** WS-01 (Live AI Provider Verification & Provider Error Governance)  
**Security Classification:** Highly Confidential / Enterprise GRC SaaS Core  
**Authoritative Database Initial SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857`  
**Evaluation Status:** **MET_SIMULATED_ONLY** (Live Verification BLOCKED by Invocation; Fail-Closed Handling VERIFIED)  

---

## 1. INVOCATION & AUTHORIZATION AUDIT

In accordance with Section 4 (WS-01.1):
1. **Authorization Status:**  
   Live AI provider calls require explicit authorization in the session invocation, specifying a non-production credential referenced by environment variable name, a model identifier, a budget cap, and a synthetic prompt mandate.
2. **Current Invocation Finding:**  
   The session invocation provided empty template placeholders (`[...]`). Under Section 0.3 ("Defaults apply to unsupplied fields"), live provider verification is classified as:
   ```text
   LIVE_PROVIDER_VERIFICATION: BLOCKED
   Reason: Live provider authorization was not supplied in the session invocation.
   ```
3. **No Fabricated Live Results:**  
   In compliance with Non-Negotiable Rule 3 and WS-01.3, zero simulated results are presented as live observations. Frontier provider latency and live token usage are strictly recorded as `BLOCKED`.

---

## 2. PROVIDER CONFIGURATION & INTEGRATION ARCHITECTURE

The policy generation service integrates with the official Google GenAI SDK:
- **SDK Library:** `@google/genai` (v2.4.0 in `package.json`).
- **Target Model:** `gemini-2.0-flash`.
- **Generation Parameters:** Temperature: `0.3`, Max Output Tokens: `8192`, Top P: `0.9`.
- **Credential Storage:** Environment variable `GEMINI_API_KEY` (currently verified `UNSET` in active shell environment).

---

## 3. REMEDIATION OF AUTOMATIC FALLBACK (PPG3-D-001)

### 3.1 The Baseline Vulnerability
In the inherited baseline code (`server/policyGenerationRoutes.ts`), when a request did not explicitly specify `mode: 'live'`, any upstream provider failure (or missing key) was caught in a try/catch block that silently executed `generateDeterministicPolicy()` and returned `HTTP 200 OK` with `fallbackTriggered: true`.

This violated Section 4 WS-01.4:
> *"Automatic fallback is prohibited... keep template generation as a separate, explicitly identified, user-initiated alternative."*

### 3.2 The Fail-Closed Implementation
The route was hardened in PPG-003 to enforce fail-closed mechanics:
1. **Explicit Live Mode (`mode: 'live'` or `mode: 'ai'`):**
   - If `GEMINI_API_KEY` is unset: Returns `HTTP 503 Service Unavailable` with `error: 'PROVIDER_KEY_UNCONFIGURED'` and `templateFallbackAvailable: true`.
   - If upstream provider call times out or encounters 429 / 503: Returns `HTTP 503` with `error: 'PROVIDER_QUOTA_EXHAUSTED'` or `'PROVIDER_UNAVAILABLE'`, transparently reporting the failure category.
   - **Zero automatic fallback to template occurs.**
2. **User-Initiated Template Generation (`mode: 'template'`):**
   - Only executed when the user explicitly chooses template generation.
   - If the user resubmits following a provider failure with `fallbackFromFailure: true`, the response tags `fallbackTriggered: true` and records the upstream failure reason in `fallbackReason`.

```typescript
// Excerpt from server/policyGenerationRoutes.ts
if (isExplicitLive && !hasLiveKey) {
  res.status(503).json({
    success: false,
    error: 'PROVIDER_KEY_UNCONFIGURED',
    message: 'Live AI generation unavailable: GEMINI_API_KEY is not configured in environment.',
    providerStatus: 'UNAVAILABLE',
    templateFallbackAvailable: true
  });
  return;
}
```

---

## 4. STANDARDIZED RESPONSE CONTRACT AUDIT

In accordance with WS-01.4, every policy and procedure generation response conforms to the standardized provenance contract:

| Field | Data Type | Permitted Values | Contract Semantics |
|---|---|---|---|
| `generationSource` | string | `AI_GENERATED`, `TEMPLATE_GENERATED`, `MANUALLY_AUTHORED` | Authoritative source of document content. |
| `provider` | string | `google`, `deterministic-engine` | Backend entity producing the content. |
| `model` | string | `gemini-2.0-flash`, `deterministic-enterprise-template` | Specific model or template identifier. |
| `generationMode` | string | `AI_GENERATED`, `TEMPLATE` | Mode selected by the user for generation. |
| `generationStatus` | string | `COMPLETED`, `FAILED`, `IN_PROGRESS` | Terminal execution status. |
| `fallbackTriggered` | boolean | `true`, `false` | True ONLY when user explicitly chose template generation following provider failure. |
| `fallbackReason` | string \| undefined | `PROVIDER_UNAVAILABLE`, `PROVIDER_QUOTA_EXHAUSTED`, `PROVIDER_KEY_UNCONFIGURED` | Categorical root cause of the initial provider failure. |

---

## 5. CLIENT INFORMATION EXPOSURE & DATA LEAKAGE AUDIT

In accordance with WS-01.5:
1. **Endpoint & Key Masking:** Zero API endpoints, project identifiers, Google Cloud resource IDs, or API keys are returned to the client or logged to disk.
2. **Error Body Sanitization:** Provider error messages are mapped to safe enterprise categories (`PROVIDER_UNAVAILABLE`, `PROVIDER_QUOTA_EXHAUSTED`, `PROVIDER_KEY_UNCONFIGURED`). Raw upstream stack traces and JSON error bodies are strictly intercepted.
3. **Network Inspection:** Inspected simulated HTTP responses; confirmed zero credential or infrastructure leakage.
