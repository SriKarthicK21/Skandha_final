# SKANDA INTELLIGENCE — STAGE SI-3B-2: GOOGLE GEMINI ADAPTER INTEGRATION SPECIFICATION
**Document Reference:** SKD-INTEL-SI-3B-2-GEMINI  
**Classification:** RESTRICTED — ENTERPRISE GRC PLATFORM INTEGRATION  
**Version:** 1.0.0  
**Effective Date:** 2026-11-18  
**Operating Mode:** Mode P (SI-D01 Pending Approval)  
**Author:** Chief AI Architect, Senior AI Platform Engineer, Integration Architect  

---

## 1. Executive Summary

This specification documents the production-grade integration of Google Gemini into the Skanda AI Gateway. The adapter connects the platform to Google Gemini via the official `@google/genai` SDK (`2.31.0`) while adhering strictly to the **Mode P** operating profile mandated by Gate SI-D01.

---

## 2. Technical Stack & Installed SDK Specifications

- **Installed Package:** `@google/genai`
- **Installed Version:** `2.31.0` (declared in `package.json` as `"^2.4.0"`)
- **Node Runtime:** Node.js v22.23.5 (LTS)
- **Central Client Class:** `GoogleGenAI`
- **Designated Transport File:** `server/services/ai/providers/gemini/GeminiTransport.ts`
- **Lockout Policy:** Provider-native function calling, code execution, web search grounding, and URL context are explicitly stripped and disabled by default. All tools and skills execute strictly through the Skanda Orchestrator.

---

## 3. Official Model & Pricing Register (As of 2026-11-18)

All model capabilities, context windows, and token pricing are captured from official Google Gemini documentation and verified SDK typings:

| Model Identifier | Display Name | Supported Operations | Context Window | Max Output | Input Cost / 1M | Output Cost / 1M | Cached Input / 1M | Status (Mode P) |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `gemini-3.1-pro-preview` | Google Gemini 3.1 Pro Preview | `chat`, `structured_output`, `streaming` | 1,048,576 | 8,192 | $1.25 | $5.00 | $0.3125 | `PENDING_APPROVAL` |
| `gemini-3.8-flash` | Google Gemini 3.8 Flash | `chat`, `structured_output`, `streaming` | 1,048,576 | 8,192 | $0.15 | $0.60 | $0.0375 | `PENDING_APPROVAL` |
| `gemini-3.1-flash-lite` | Google Gemini 3.1 Flash Lite | `chat`, `structured_output`, `streaming` | 1,048,576 | 8,192 | $0.075 | $0.30 | $0.01875 | `PENDING_APPROVAL` |
| `gemini-3.5-transcribe` | Google Gemini 3.5 Transcribe | `audio_transcription` | 128,000 | 4,096 | Unrepresented | Unrepresented | N/A | `PENDING_APPROVAL` |
| `text-embedding-004` | Google Text Embedding 004 | `embeddings` | 2,048 | 768 | $0.025 | $0.00 | N/A | `PENDING_APPROVAL` |

*Note: In accordance with Section 4 (Step 3), unrepresented pricing (such as per-minute audio transcription in `gemini-3.5-transcribe`) returns `null` ("estimate unavailable") and is never guessed or fabricated.*

---

## 4. Request & Response Normalization

### 4.1 Delimited Outbound Request Mapping (`GeminiRequestMapper`)
- **System Instruction Isolation:** Passed strictly via `config.systemInstruction`. Never combined with conversational messages.
- **Message Framing:** User and assistant turns are mapped strictly to `{ role: 'user' | 'model', parts: [{ text }] }`.
- **Canary Assertion:** Asserts that server-side `tenantId` and `userId` are **never** present in the outbound serialized payload.
- **Payload Size Ceiling:** Requests exceeding 500,000 characters are rejected with `400 INVALID_REQUEST`.

### 4.2 Standard Inbound Response Normalization (`GeminiResponseMapper`)
- **Completion Status Mapping:**
  - SDK `FinishReason.STOP` $\to$ `COMPLETE` (only status that counts as success).
  - SDK `FinishReason.MAX_TOKENS` $\to$ `TRUNCATED`.
  - SDK `FinishReason.SAFETY` / `BLOCKLIST` / `PROHIBITED_CONTENT` $\to$ `BLOCKED_BY_PROVIDER` (distinct from Skanda security refusals).
  - Unexpected native tool calls $\to$ `MALFORMED`.
  - Zero candidate output $\to$ `EMPTY`.
- **Usage Extraction:** Provider-reported `promptTokenCount`, `responseTokenCount`, and `totalTokenCount` are mapped to `TokenUsage`. Missing usage is flagged `isUnavailable: true` without fabrication.

---

## 5. Error Taxonomy, Retries & Circuit Breaker (`GeminiErrorMapper`)

| Upstream Status / Error | Skanda Error Code | HTTP Status | Retryable? | Action & Backoff Policy |
| :---: | :---: | :---: | :---: | :--- |
| `401 Unauthenticated` | `INVALID_KEY` | 401 | **No** | Fail immediately. Log secret audit event. |
| `403 Permission Denied` | `PERMISSION_DENIED` | 403 | **No** | Fail immediately. |
| `404 Not Found` | `MODEL_UNAVAILABLE` | 404 | **No** | Model identifier check failed. |
| `429 Rate Limit` | `RATE_LIMIT_EXCEEDED` | 429 | **Yes** | Bounded retry with exponential backoff & full jitter. |
| `429 Resource Exhausted` | `PROVIDER_QUOTA_EXHAUSTED` | 429 | **Yes** | Honor `Retry-After` header if present. |
| `502 / 503 / 504 / Network` | `NETWORK_FAILURE` / `TIMEOUT` | 502 / 504 | **Yes** | Bounded retry (max 3 attempts). Abort if delay exceeds deadline. |
| `400 Bad Request` | `INVALID_REQUEST` | 400 | **No** | Malformed parameters. Do not retry. |

### Circuit Breaker Specification
- **Threshold:** 5 consecutive transient failures.
- **Cool-off Duration:** 30,000 ms.
- **Behavior:** During tripped state, incoming requests fail fast with `503 Service Unavailable (Circuit Breaker Active)` without making outbound network attempts.

---

## 6. Mode P Proof & Compliance

- **Mock Transport Seam:** Unit tests execute against `MockGeminiTransport`.
- **Spy Call Count:** Zero outbound network invocations across health checks, model inquiries, startup, and retries.
- **Fail-Closed Assertion:** Calling `generate()` without mock transport under Mode P raises `503 Service Unavailable (Gate SI-D01 Pending Approval)` immediately.
