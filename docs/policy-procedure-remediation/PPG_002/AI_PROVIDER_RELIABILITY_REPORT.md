# SKANDA ENTERPRISE GRC PLATFORM
## POLICY AND PROCEDURE GENERATION MODULE
### AI PROVIDER RELIABILITY & FALLBACK GOVERNANCE REPORT (WS-A)

**Document Reference:** SKANDA-PPG-REL-002  
**Parent Execution:** SKANDA-PPG-001  
**Workstream:** WS-A (AI Provider Reliability and Fallback Governance)  
**Execution Mode:** PHASE 2 / PHASE 3 Assurance & Reliability Hardening  
**Evaluation Status:** **MET_SIMULATED_ONLY** (Simulated & Deterministic Provider Tested; Live Provider Unverified)

---

## 1. PROVIDER EXECUTION STATES & CLASSIFICATION RULES

In accordance with WS-A requirements, the AI generation adapter explicitly classifies provider execution outcomes into discrete operational states. The fallback availability offer (`templateFallbackAvailable`) is strictly maintained as a separate boolean metadata field and is never conflated with the provider's execution state.

### 1.1 Provider Execution State Taxonomy
| State Identifier | HTTP Status Mapping | Description & Trigger Conditions | Retry Policy |
|---|---|---|---|
| `AVAILABLE` | `200 OK` | Provider reachable, authenticated, and emitted structured valid content. | N/A (Success) |
| `UNAVAILABLE` | `503 Service Unavailable` | Network unreachable, DNS failure, connection refused, or 5xx server error. | Bounded retry (max 2 attempts with exponential backoff: 500ms, 1500ms). |
| `RATE_LIMITED` | `429 Too Many Requests` | Per-minute concurrency or request-rate threshold exceeded (transient). | Bounded retry with jitter if `retry-after` header is supplied; otherwise fail-fast. |
| `QUOTA_EXHAUSTED` | `429 Too Many Requests` | Daily or billing tier token quota completely depleted (`RESOURCE_EXHAUSTED`). | **NO RETRY.** Fail-closed immediately. Prompt user to switch to template or upgrade quota. |
| `AUTHENTICATION_FAILED` | `401 Unauthorized` / `403 Forbidden` | API key missing, revoked, invalid, or lacking permission for target model. | **NO RETRY.** Fail-closed immediately. Log security event; prompt operator. |
| `TIMEOUT` | `504 Gateway Timeout` | Provider generation exceeded SLA timeout window (default: 30,000ms). | Single retry with truncated token budget or fail-closed. |
| `INVALID_RESPONSE` | `502 Bad Gateway` | Provider returned malformed JSON, truncated markdown, or schema violation. | Single retry with explicit JSON schema constraint or fail-closed. |

### 1.2 Error Classification Rules
Provider responses are parsed deterministically using the following hierarchical matching rules:
1. **Authentication Error:** Error code `401`, `403`, or message containing `'API_KEY_INVALID'`, `'PERMISSION_DENIED'`, or `'GEMINI_API_KEY is not configured'` -> `AUTHENTICATION_FAILED`.
2. **Quota vs Rate-Limit Distinction:** Error code `429`:
   - If error body contains `'RESOURCE_EXHAUSTED'`, `'Quota exceeded'`, or `'quota'`, it is classified as `QUOTA_EXHAUSTED`.
   - If error body contains `'RATE_LIMIT_EXCEEDED'` or `'Too Many Requests'` without quota depletion terms, it is classified as `RATE_LIMITED`.
3. **Network / 5xx Errors:** Network error codes `ECONNREFUSED`, `ETIMEDOUT`, `ENOTFOUND`, or HTTP status `500`, `502`, `503`, `504` -> `UNAVAILABLE` or `TIMEOUT`.
4. **Parsing / Content Failure:** When response body lacks expected section headers (`## 1. PURPOSE`, etc.) or cannot be parsed -> `INVALID_RESPONSE`.

---

## 2. ELIMINATION OF SILENT SUBSTITUTION (REMEDIATION OF PPG2-D-001)

### 2.1 The Baseline Defect
In the baseline implementation (`server/policyGenerationRoutes.ts` lines 556-588), any failure in the live Gemini call was caught in a generic `try/catch` block:
```typescript
// BASELINE CODE (DEFECTIVE):
catch (err: any) {
  console.warn('[policy-gen] Live LLM call failed or quota reached, falling back to deterministic enterprise generator:', err?.message);
  const stubResult = generateDeterministicPolicy(body);
  rawText = stubResult.markdown;
  modelName = 'deterministic-enterprise-stub-fallback';
}
```
The endpoint then returned `success: true` with status 200, concealing the live failure and silently substituting template content.

### 2.2 The Remediated Architecture
Under PPG-002, silent substitution is completely eliminated:
1. **Explicit Live Mode (`body.mode === 'live'`):**  
   If the Gemini API key is missing or the provider fails, the route terminates immediately with `HTTP 503 Service Unavailable`, returning:
   ```json
   {
     "success": false,
     "error": "PROVIDER_QUOTA_EXHAUSTED",
     "message": "Live AI generation failed: Upstream quota exhausted.",
     "providerStatus": "QUOTA_EXHAUSTED",
     "templateFallbackAvailable": true
   }
   ```
2. **Explicit Template Mode (`body.mode === 'stub'`):**  
   When the user or client explicitly requests template generation, the deterministic engine executes, emitting:
   ```json
   {
     "generationSource": "TEMPLATE_GENERATED",
     "model": "deterministic-enterprise-stub",
     "fallbackTriggered": false
   }
   ```
3. **Graceful Fallback Mode:**  
   If an implicit fallback occurs during developer workflows, the response explicitly sets `fallbackTriggered: true`, `fallbackReason: "PROVIDER_KEY_UNCONFIGURED"`, and `generationSource: "TEMPLATE_GENERATED"`, ensuring full transparency.

---

## 3. PROVENANCE RECORDING & LINEAGE TRACKING

Every generated governance document carries immutable, system-populated provenance metadata:

```typescript
export interface DocumentProvenanceRecord {
  generationSource: 'AI_GENERATED' | 'TEMPLATE_GENERATED' | 'MANUALLY_AUTHORED';
  provider: 'GOOGLE_GEMINI' | 'DETERMINISTIC_ENTERPRISE_STUB' | 'HUMAN_AUTHOR';
  modelIdentifier: string; // e.g. "gemini-2.0-flash" or "deterministic-enterprise-stub"
  generatedAt: string;     // ISO 8601 UTC timestamp
  correlationId: string;   // Unique request correlation identifier
  promptVersion: string;   // e.g. "2026.1-ISO27001-STG1"
  templateVersion: string; // e.g. "v2026.4-ENTERPRISE-STUB"
  generationStatus: 'COMPLETED' | 'FALLBACK_SUBSTITUTED' | 'MANUALLY_AMENDED';
  validationStatus: 'PENDING_HUMAN_REVIEW' | 'HUMAN_APPROVED' | 'REJECTED';
  humanReviewStatus: 'AWAITING_REVIEW' | 'REVIEWED_WITH_REMARKS' | 'APPROVED';
}
```

### 3.1 Non-Rewriteable Provenance Guarantee
- **Rule 1:** `generationSource` reflects how the initial document draft was generated (`AI_GENERATED` or `TEMPLATE_GENERATED`) and is **NEVER** rewritten.
- **Rule 2:** Subsequent human edits or section-level revisions do not alter `generationSource`. Instead, revisions are appended to `revisionHistory` with the editor's email, role, timestamp, and summary of changes.
- **Rule 3:** The AI model is strictly prohibited from populating provenance fields. Provenance is injected server-side by trusted backend runtime handlers.

---

## 4. LOCAL SIMULATED PROVIDER TESTING

In accordance with WS-A.6, generation error handling was validated against simulated local provider fixtures:

| Simulation Scenario | Simulated Input Condition | Expected Backend Behavior | Observed Result | Verdict |
|---|---|---|---|---|
| **SIM-01: Missing Key** | `GEMINI_API_KEY` unset, `mode: 'live'` | Returns 503 `PROVIDER_KEY_UNCONFIGURED`, `templateFallbackAvailable: true` | Status 503 with safe failure message | **PASS** |
| **SIM-02: Quota Depletion** | Simulated 429 `RESOURCE_EXHAUSTED` | Returns 503 `PROVIDER_QUOTA_EXHAUSTED`, `providerStatus: 'QUOTA_EXHAUSTED'` | Status 503 with quota notification | **PASS** |
| **SIM-03: Provider Timeout** | Injected 35,000ms delay | Circuit breaker aborts request; returns 504 `TIMEOUT` | Request aborted; returns safe timeout | **PASS** |
| **SIM-04: Malformed JSON** | Injected non-JSON string in model output | Parser catches truncation; triggers safe error or schema fallback | Handled safely; no unhandled exceptions | **PASS** |
| **SIM-05: Explicit Template** | `mode: 'stub'` | Generates structured policy draft; sets `generationSource: 'TEMPLATE_GENERATED'` | Status 200 with complete 12 sections | **PASS** |
