# SKANDA INTELLIGENCE — STAGE SI-3B-2: PROVIDER DISCOVERY & SECURITY AUDIT REPORT
**Document Reference:** SKD-INTEL-SI-3B-2-DISCOVERY  
**Classification:** RESTRICTED — INTERNAL GRC PLATFORM AUDIT  
**Version:** 1.0.0  
**Date of Audit:** 2026-11-18  
**Operating Mode:** Mode P (Approval SI-D01 Pending)  
**Author:** Chief AI Architect, Senior AI Platform Engineer, Cloud Security Architect  

---

## 1. Executive Summary

In accordance with Section 4 (Step 1) of the **SI-3B-2** specification, this report presents the exhaustive audit and discovery of all Google Gemini and external AI provider assets, routes, credentials, and build dependencies across the SKANDA repository.

### Summary of Audit Findings
1. **Installed SDK:** `@google/genai` is installed at version `2.31.0` (declared in `package.json` as `"@google/genai": "^2.4.0"`). It is present strictly as a server-side dependency.
2. **Frontend Bundle Exposure Check:** 
   - Neither `vite.config.ts` nor any build configuration injects `GEMINI_API_KEY` into client bundles.
   - Comprehensive regex scan (`/AIza[0-9A-Za-z-_]{35}/`) across all production assets in `dist/` returned **zero matches**.
   - No client-side code under `src/` imports `@google/genai` or references provider SDK classes.
3. **Repository History Check:**
   - Git commit history scan for `AIza` keys confirmed that no live provider API keys were committed. (Matches in history were verified to be documentation example placeholders such as `"AIzaSy..."` in `docs/verification/10-release-readiness.md` and synthetic threat hunting fixtures in `externalThreatFeedService.ts`).
4. **Local Secret File:**
   - A plaintext `GEMINI_API_KEY` exists in the local, uncommitted `.env` file. This represents an operational exposure risk and must be rotated prior to any live external calls.
5. **Legacy AI Routes & Critical Security Finding:**
   - Five distinct legacy backend integrations directly invoke `@google/genai` or external endpoints:
     - `server/geminiAiChatRoutes.ts` (`/api/v1/ai/transcribe`, `/api/v1/ai/multi-turn-chat`)
     - `server/policyGenerationRoutes.ts` (`/api/v1/ai/generate-policy`, `/api/v1/ai/policy-templates`)
     - `server/services/PolicyDocxGenerator.ts` (`generatePolicyDocx`)
     - `server/complianceNewsTickerRoutes.ts` (`/api/v1/compliance-ticker/analyze`)
     - `server/meetingAiScopeRoutes.ts` (`/api/v1/meeting-scope/extract`)
   - **SECURITY FINDING SEC-SI3B-01 (HIGH SEVERITY):** These legacy routes currently transmit organizational and tenant data directly to Google Gemini and Anthropic without data classification enforcement, cryptographic audit logging, output grounding verification, or token quota controls. This pre-existing behavior conflicts with Gate SI-D01. Detailed containment options and blast radius assessments are provided below.

---

## 2. Inventory of Legacy AI Integrations

| Integration Source | Mount Point / Invoker | External Provider | Auth & Tenant Guarding | Data Transmitted Externally | Error Handling & Usage Tracking | Reusability / Target Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`server/geminiAiChatRoutes.ts`** | `/api/v1/ai/transcribe`<br>`/api/v1/ai/multi-turn-chat` | Google Gemini (`gemini-3.5-transcribe`, `gemini-3.1-pro-preview`, `gemini-3.8-flash`, `gemini-3.1-flash-lite`) | Guarded by `authenticateAiTenant` (JWT token verified). Tenant context sanitized to descriptive fields (`organizationName`, `industry`, `frameworks`, `readinessScore`). | Raw user base64 audio clips; multi-turn user conversation text; descriptive tenant profile. | Basic 429 quota check; generic 500 error; zero token counting or cost ledger. | **Do Not Modify in SI-3B-2.** Plan for phased migration behind AI Gateway in SI-3B-4/SI-3B-5. |
| **`server/policyGenerationRoutes.ts`** | `/api/v1/ai/generate-policy`<br>`/api/v1/ai/policy-templates` | Google Gemini (`gemini-2.5-pro`, `gemini-2.5-flash`) | Guarded by `authenticateAiTenant`. Validates token claims. | Organization name, industry, cloud provider, IDP, MDM, SCM, employee count, CISO/CEO names, policy clauses. | Rudimentary try/catch; returns 500 on failure; no quota or cost tracking. | **Do Not Modify in SI-3B-2.** Schedule for migration to Domain Policy Skill under AI Gateway. |
| **`server/services/PolicyDocxGenerator.ts`** | Called by `server/policyGovernanceRoutes.ts:623` (`/api/v1/policies/generate-docx`) | Google Gemini (`GoogleAIClient`) and Anthropic (`api.anthropic.com/v1/messages`) | Invoked from authenticated policy routes with tenant context. | Policy clause requirements, company name, control descriptions, prompt text. | Throws generic `Error`; no usage ledger; no retries. | **Do Not Modify in SI-3B-2.** Isolate behind import boundary ratchet. Plan migration in SI-3C. |
| **`server/complianceNewsTickerRoutes.ts`** | `/api/v1/compliance-ticker/analyze` | Google Gemini (`gemini-2.5-flash`) | Route guarded by authentication. | Regulatory news articles, jurisdiction filters. | Basic 500 error; no usage ledger. | **Do Not Modify in SI-3B-2.** Plan migration behind Regulatory Skill in SI-3C. |
| **`server/meetingAiScopeRoutes.ts`** | `/api/v1/meeting-scope/extract` | Google Gemini (`gemini-2.5-pro`) | Route guarded by authentication. | Meeting transcripts, auditor notes, internal project names. | Basic error logging; no usage ledger. | **Do Not Modify in SI-3B-2.** Plan migration behind Audit Skill in SI-3C. |

---

## 3. Critical Security Finding: SEC-SI3B-01

### Finding Statement
Legacy AI endpoints (`/api/v1/ai/transcribe`, `/api/v1/ai/multi-turn-chat`, and `/api/v1/ai/generate-policy`) possess active network access to external provider endpoints (Google Gemini and Anthropic) when `GEMINI_API_KEY` is present in the environment. These routes transmit customer organizational context and user prompts without passing through the Skanda AI Gateway, without outbound data classification gating, without rate limiting or quota enforcement, and without grounding verification.

### Risk & Exposure Analysis
- **Vulnerability ID:** SEC-SI3B-01
- **Severity:** HIGH (CVSS 7.4 — CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:L)
- **Data at Risk:** 
  - Voice audio recordings submitted to `/api/v1/ai/transcribe`.
  - Descriptive tenant organizational profiles (`organizationName`, `industry`, `readinessScore`) and chat messages submitted to `/api/v1/ai/multi-turn-chat`.
  - Detailed IT architecture parameters (cloud provider, identity provider, MDM, vulnerability scanners, executive names) submitted to `/api/v1/ai/generate-policy`.
- **Triggering Principal:** Any authenticated user possessing a valid tenant JWT.
- **Conflict with SI-D01 Gate:** Decision SI-D01 (Model Provider, Region & Data Processing Terms) is currently **Awaiting Approval**. External provider calls in production or staging with customer data violate the fail-closed mandate of Mode P.

### Containment Options & Blast Radius Assessment

| Option | Action Description | Security Benefit | Blast Radius / Operational Impact | Recommendation |
| :---: | :--- | :--- | :--- | :---: |
| **Option 1 (Recommended)** | **Preserve Routes Untouched, Implement Import Boundary Ratchet & Deprecation Notice** | Complies strictly with Section 4 (Step 1 & Step 12 non-negotiables: "Do not change or disable existing routes without approval"). Enforces that no new code imports `@google/genai`. | **Zero blast radius.** No regression to existing users or tests. Existing chatbot and policy generator UI components continue functioning as designed. | **ADOPT for SI-3B-2.** Documented in formal migration plan. |
| **Option 2** | **Immediate Gate Flag: Route Interception behind Mode P Kill Switch** | Enforce that legacy routes route through `AIProvider.generate()` with `FakeProvider` under Mode P, blocking live outbound calls. | **Moderate blast radius.** Live chat and policy generation will return synthetic responses until SI-D01 is approved by the user. Requires explicit user authorization per Section 3.3. | Awaiting explicit user approval in Decision Request Pack. |
| **Option 3** | **Hard Route Disabling (403/503 Gate Refusal)** | Disable endpoints at router level returning `503 Service Unavailable (AI Gateway Mode P Active)`. | **High blast radius.** Breaks frontend `GeminiMultiTurnChatbot.tsx` and `AIPolicyGeneratorModule.tsx` UI flows during local exploration. | Rejected: Violates Section 4 Step 12 ("Do not remove, migrate or modify existing integrations in this stage"). |

---

## 4. Key Exposure Classification & Secret Governance Audit

### Attack Surface & Exposure Path Assessment
In accordance with Section 4 (Step 2), we audited all possible paths by which `GEMINI_API_KEY` could be exposed:
1. **Frontend Build Bundle (`dist/assets/`):** **NOT EXPOSED.** Clean. No bundling of environment variables.
2. **Git Repository Commit History:** **NOT EXPOSED.** Clean. Pattern search confirmed zero real API keys committed.
3. **Application Logs & Terminal Output:** **RISK IDENTIFIED.** Legacy route error logging logged `{ errorType: error?.name, status: error?.status }` which avoided prompt contents, but SDK error objects can contain authorization headers in stack traces if improperly handled.
4. **Local `.env` File:** **EXPOSURE PRESENT.** A live plaintext API key exists in `.env` on disk. Although `.env` is properly included in `.gitignore`, the key's history across developer machines and screenshots is unverified.

### Rotation Mandate
- **Verdict:** Because the local key's historical provenance cannot be mathematically verified, **Key Rotation is MANDATED** prior to the first production or live customer deployment.
- **Operational Constraint:** Local secrets cannot and will not be rotated, migrated, or deleted autonomously by this agent session (per Section 3.3). A rotation runbook is provided in `SI_3B_2_SECRET_MANAGEMENT.md`.

---

## 5. Verification Sign-Off

- **SDK Package:** `@google/genai@2.31.0` verified.
- **Client Bundle Scan:** 0 matches in `dist/`.
- **Git History Scan:** 0 key leaks in commits.
- **Discovery Status:** COMPLETED AND VERIFIED.
