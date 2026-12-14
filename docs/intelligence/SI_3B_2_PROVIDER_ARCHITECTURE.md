# SKANDA INTELLIGENCE — STAGE SI-3B-2: ENTERPRISE AI PROVIDER ARCHITECTURE
**Document Reference:** SKD-INTEL-SI-3B-2-ARCH  
**Classification:** RESTRICTED — ENTERPRISE GRC CORE ARCHITECTURE  
**Version:** 1.0.0  
**Effective Date:** 2026-11-18  
**Operating Mode:** Mode P (Approval Gate SI-D01 Active)  
**Author:** Chief AI Architect, Principal Enterprise Software Architect, Cloud Security Architect  

---

## 1. Executive Architecture Overview

Stage **SI-3B-2** establishes the formal provider integration tier for the **Skanda AI Gateway**. 

A core architectural tenet of the platform is **Provider Independence**: Google Gemini is an external transport integration, **not the platform architecture**. Domain microservices, UI components, regulatory engines, and audit workflows must never possess direct knowledge of or dependency upon `@google/genai`. All AI invocations flow through a single, unified, provider-agnostic interface (`AIProvider`) executed within a verified, immutable `RequestContext`.

```mermaid
flowchart TD
    subgraph ClientAndEdge["1. Authenticated Ingress Edge"]
        Client["Enterprise Client / UI Component"] -->|JWT Token + Action| AuthEdge["Cryptographic Auth & Tenant Guard"]
        AuthEdge -->|Immutable RequestContext| GatewayRouter["AI Gateway Router\n(ProviderRouter)"]
    end

    subgraph GovernanceAndProtection["2. Pre-Transmission Governance Pipeline"]
        GatewayRouter --> PreCheck{"Data Classification\n& Sensitive Data Scan"}
        PreCheck -->|RESTRICTED / PII| BlockTerm["403 Forbidden\n(Fail Closed)"]
        PreCheck -->|Authorized & Masked| AuditWrite["Pre-Call Audit Write\n(cm_audit_log)"]
        AuditWrite --> QuotaBucket["Atomic Quota Bucket\n& Budget Hold"]
    end

    subgraph ProviderLayer["3. Unified Provider Abstraction (Mode P Active)"]
        QuotaBucket --> ModelReg["Model & Pricing Registry\n(Status: PENDING_APPROVAL)"]
        ModelReg --> ProviderSelect{"Operating Mode Gate\n(Gate SI-D01)"}
        ProviderSelect -->|Mode P Default| MockTransport["MockGeminiTransport\n(Offline Deterministic Spy)"]
        ProviderSelect -->|Test Synthetic Profile| FakeProv["FakeProvider\n(Simulated Output)"]
        ProviderSelect -->|Mode A Authorized| LiveTransport["DefaultGeminiTransport\n(@google/genai SDK Seam)"]
    end

    subgraph NormalizationAndLedger["4. Response Normalization & Accounting"]
        MockTransport --> RespMap["GeminiResponseMapper\n(SDK Enums -> Skanda Status)"]
        RespMap --> Ledger["Usage & Cost Ledger\n(Reconcile Reservation)"]
        Ledger --> ReturnResponse["Return Normalized AIResponse"]
    end
```

---

## 2. The Single Provider Abstraction Layer

### 2.1 The `AIProvider` Interface Contract
All model providers conform to the immutable interface contract:
```typescript
export interface AIProvider {
  readonly providerId: string;
  readonly status: ProviderStatus;
  generate(req: AIRequest, ctx: RequestContext): Promise<AIResponse>;
  checkHealth(): Promise<ProviderHealthReport>;
}
```

### 2.2 Provider Implementations
1. **`FakeProvider` (`providerId: 'fake'`):**
   - Provides deterministic synthetic outputs strictly for unit tests, offline evaluations, and developer demonstrations.
   - Always returns `simulated: true` and prefixes output with `[SIMULATED_REPLY]`.
   - Strictly prohibited from deployment in commercial production customer profiles.
2. **`GeminiProviderAdapter` (`providerId: 'google-gemini'`):**
   - The production enterprise adapter managing request translation, response normalization, retry scheduling, error mapping, and secret consumption.
   - Enforces operating modes (Mode P vs Mode A) in code based on validated configuration records.

---

## 3. Dual Operating Modes: Mode P vs Mode A (Gate SI-D01)

In strict compliance with **Gate SI-D01** (Model Provider, Region & Data Processing Terms):

| Architectural Attribute | Mode P (Current Active Baseline) | Mode A (Live Approved Profile) |
| :--- | :--- | :--- |
| **Approval Prerequisite** | SI-D01 *Awaiting Approval* (safe default). | Explicit written approval recorded in `DECISIONS.md` with date, scope, model list, and region. |
| **Transport Layer** | `MockGeminiTransport` only. Offline deterministic mock. | `DefaultGeminiTransport` wired to `@google/genai`. |
| **External Calls** | **0 external calls.** Verified by transport spy asserting zero invocations. | Live calls permitted strictly for authorized purpose and token ceiling. |
| **Model Registry Status**| `PENDING_APPROVAL` for all Gemini models. | `AVAILABLE` for explicitly authorized models only. |
| **Health Inspection** | Returns `PENDING_APPROVAL` without making any network call. | Non-intrusive metadata check without transmitting customer content. |
| **Direct Invocation Attempt**| Fails closed immediately with `503 Service Unavailable`. | Executes authorized call within verified request budget. |

---

## 4. Decoupling & Import Boundary Ratchet

To prevent SDK drift and architectural fragmentation:
1. **Centralized Transport Seam:** Only `server/services/ai/providers/gemini/GeminiTransport.ts` may directly import `@google/genai`.
2. **Strict Import Ratchet:** Automated test `tests/ai/import-boundary.test.ts` scans all `.ts` and `.tsx` files in the repository.
   - Any new file importing `@google/genai` fails CI immediately.
   - Legacy files (`geminiAiChatRoutes.ts`, `policyGenerationRoutes.ts`, `PolicyDocxGenerator.ts`, `complianceNewsTickerRoutes.ts`, `meetingAiScopeRoutes.ts`) are maintained in an immutable allowlist that can only shrink as phased migration proceeds.
3. **Zero Client Bundling:** Client-side source code (`src/`) has zero imports of `@google/genai`, and production build assets (`dist/`) have zero injected API keys or SDK classes.

---

## 5. End-to-End Execution & Security Flow

Every request passing through `ProviderRouter.routeAndExecute` executes through an 8-step pipeline:
1. **Context Verification:** Asserts non-empty server-side `tenantId`, `userId`, and `correlationId`. Client spoofing is impossible.
2. **Classification Gating:** Computes source classification (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`). Unlabeled content defaults to `RESTRICTED` (fail closed). `RESTRICTED` data is immediately blocked.
3. **Model Eligibility Check:** Asserts that the requested model is authorized for the source data classification.
4. **Sensitive Data Detection & Masking:** Detects credit cards (Luhn check), Indian Aadhaar (Verhoeff check), PAN, and emails. Applies irreversible masking. Private key material triggers immediate 403 abort.
5. **Pre-Call Audit Write:** Records correlation ID, tenant, model, classification, payload hash, and size to the audit ledger before invoking transport. If audit write fails, call aborts.
6. **Quota Reservation:** Atomically reserves token budget from tenant daily bucket. Over-quota requests receive HTTP 429 `QUOTA_EXCEEDED`.
7. **Transport Execution & Retries:** Invokes transport seam with bounded jittered exponential backoff and deadline arithmetic.
8. **Reconciliation & Cost Accounting:** Reconciles reserved budget with actual provider-reported usage and computes estimated USD cost from versioned pricing tables.

---

## 6. Architectural Decision Summary

- **SI-D01 (Provider & Mode):** Mode P active. Zero live calls. Mock transport spy asserts 0 invocations.
- **SI-D02 (Outbound Data):** 4 sensitivity tiers enforced. `RESTRICTED` data blocked from outbound transmission.
- **SI-D06 (Quota Defaults):** Atomic daily token bucket enforced with HTTP 429 and retry-after hints.
