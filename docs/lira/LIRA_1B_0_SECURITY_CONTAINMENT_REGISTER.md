# SKANDA LIRA: SECURITY AND LEGAL-ACCURACY CONTAINMENT REGISTER
## Work Packages WP-03, WP-04, WP-05, WP-06 Deliverable — Stage LIRA-1B-0

**Document Reference:** `SKD-LIRA-1B-0-SEC-001`  
**Classification:** RESTRICTED — ENTERPRISE INFORMATION SECURITY & LEGAL COMPLIANCE  
**Program:** SKANDA Legal Intelligence and Regulatory Assurance (LIRA)  
**Stage:** `[LIRA-1B-0]` (Executive Authorization and Execution Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Information Security Architect, Legal Technology Architect, Senior Application Security Architect  
**Status:** **ACTIVE VULNERABILITIES IDENTIFIED — AWAITING CHANGE AUTHORIZATION**  
**Governing Directive:** LIRA-1B-0 Executive Authorization Directive (v2) §6  

---

### 1. Executive Summary & Mandatory Exposure Notification

In strict compliance with Section 0.4 and Section 6.1 of the LIRA-1B-0 Directive, forensic investigation has identified an **active, critical data egress vulnerability** in the production application runtime:

> [!CAUTION]
> ### CRITICAL FINDING: DIRECT MODEL PROVIDER EGRESS BYPASSING AI GATEWAY (`SEC-LIRA-01`)
> **Severity:** **CRITICAL** (Reassessed: Confirmed Critical)  
> **Status:** **`OPEN` (Active in Running Codebase)**  
> **Root Cause:** Four active Express routers (`server/geminiAiChatRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`) and 16 routes in `server.ts` import Google's `@google/genai` SDK and directly execute `ai.models.generateContent()` calls to public Google cloud endpoints (`generativelanguage.googleapis.com`).  
> **Credential Exposure:** `GEMINI_API_KEY` is currently present in plaintext within the runtime environment (`.env`).  
> **Bypass of Controls:** These egress paths **completely bypass** the Enterprise AI Gateway (`server/services/ai/gateway/AIGateway.ts`), bypassing tenant isolation validation, security data classification, audit logging, and Mode P (`FakeProvider`).  
> **Data Exposed:** Transmitted payloads contain tenant names, regulatory compliance scores, internal meeting transcripts, draft policy documents, and end-user conversational queries.  
> **Mandatory Action:** Interim mitigations are submitted in §6 for immediate owner action. Zero modifications were performed in this session per read-only constraints.

---

### 2. Comprehensive Egress Inventory (`SEC-LIRA-01`)

#### 2.1 Repository-Wide Provider Egress Surface
A repository-wide AST and string analysis was conducted across all TypeScript, JavaScript, and configuration files to locate all paths capable of sending data to external AI providers:

| Source File | SDK Import / Egress Method | Credential Access Method | Active Mount Location in `server.ts` | Transmitted Payload & Data Exposure | Gateway Bypassed? |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `server/geminiAiChatRoutes.ts` | `import { GoogleGenAI } from '@google/genai'` | `process.env.GEMINI_API_KEY` | `server.ts:335`<br>`/api/v1/ai/multi-turn-chat`<br>`/api/v1/ai/transcribe` | Multi-turn chat history, tenant organization name, current framework, readiness score, audio buffers. | **YES** |
| `server/complianceNewsTickerRoutes.ts` | `import { GoogleGenAI } from '@google/genai'` | `process.env.GEMINI_API_KEY` | `server.ts:331, 332`<br>`/api/v1/compliance-news-ticker/stream` | Regulatory search queries, tenant framework selections, compliance topics. | **YES** |
| `server/meetingAiScopeRoutes.ts` | `import { GoogleGenAI } from '@google/genai'` | `process.env.GEMINI_API_KEY` | `server.ts:338`<br>`/api/v1/meetings/generate-scope`<br>`/api/v1/meetings/extract-entities`<br>`/api/v1/meetings/generate-summary` | Meeting agendas, executive discussion transcripts, attendee names, internal entity lists. | **YES** |
| `server/policyGenerationRoutes.ts` | `import { GoogleGenAI } from '@google/genai'` | `process.env.GEMINI_API_KEY` | `server.ts:315, 316`<br>`/api/v1/ai/generate-policy` | Internal corporate policy titles, control objectives, organizational hierarchy, compliance gaps. | **YES** |
| `server.ts:491-503, 529-620` | `new GoogleGenAI({ apiKey })` | `process.env.GEMINI_API_KEY` | `server.ts:4742`<br>`/api/ai/copilot-chat`<br>+ 15 other `/api/ai/*` routes | Live GRC copilot chat queries, tenant ID, active module, framework codes, readiness scores. | **YES** |
| `server/services/PolicyDocxGenerator.ts` | `new GoogleGenAI({ apiKey })` | `process.env.GEMINI_API_KEY` | Invoked during Word document export | Draft policy text, corporate governance requirements, executive signatures. | **YES** |

#### 2.2 Client Bundle & Build Configuration Inspection
- **Inspection Target:** `vite.config.ts`, `vitest.config.ts`, and `src/**/*.ts*`.
- **Finding:** Verified that `vite.config.ts` does **not** inject `process.env.GEMINI_API_KEY` into client build outputs. A search for `import.meta.env` across `src/` yielded zero occurrences.
- **Client Egress Risk:** **Zero direct client-to-Google egress**. All egress originates server-side from Node.js runtime processes.

---

### 3. Detailed Finding Profiles & Reassessed Severities

#### 3.1 Severity Reassessment Methodology (Section 3.5)
Each finding is reassessed against five standard enterprise risk dimensions:
1. **Active Execution Path:** Is the path reachable by callers in the current running environment?
2. **Data Exposure & Sensitivity:** What sensitivity classification does the transmitted data carry?
3. **Tenant Impact:** Can multiple tenants or cross-tenant data be exposed?
4. **Exploitability:** Can an attacker or unauthenticated user trigger the behavior?
5. **Reversibility:** What is the blast radius and complexity of containment and rollback?

---

#### 3.2 Finding Profile: `SEC-LIRA-01`
- **Title:** Direct Model Provider Egress Bypassing AI Gateway
- **Affected Files:** `server/geminiAiChatRoutes.ts:15,201`, `server/complianceNewsTickerRoutes.ts:3,418`, `server/meetingAiScopeRoutes.ts:3,75`, `server/policyGenerationRoutes.ts:13,78`, `server.ts:491-620,4742`, `server/services/PolicyDocxGenerator.ts`.
- **Active Execution Path:** Actively mounted in `server.ts` on port 3000. Any HTTP request to `/api/v1/ai/multi-turn-chat` triggers outbound TLS connection to `generativelanguage.googleapis.com`.
- **Data Exposure:** High sensitivity enterprise data (tenant organization name, regulatory readiness scores, confidential policy drafts, meeting transcripts).
- **Tenant Impact:** Multi-tenant impact; all tenants utilizing copilot or meeting tools have data egressed to public provider without tenant-specific enterprise agreements.
- **Exploitability:** Trivial; reachable via standard frontend UI actions or direct HTTP POST requests.
- **Reversibility:** High; can be immediately contained via server-side fail-closed interceptors or routing through `AIGateway.ts`.
- **Reassessed Severity:** **CRITICAL (Remains CRITICAL)**.
- **Current State:** **`OPEN`**.
- **Recommended Containment:**
  - *Class 1 Emergency Safety Action:* Mount an emergency middleware or update route handlers to fail-closed returning `503 Service Unavailable ("External AI provider egress disabled by policy pending enterprise gateway clearance")`.
  - *Class 2 Architectural Remediation:* Reroute all valid AI features through `server/services/ai/gateway/AIGateway.ts` utilizing `FakeProvider` (Mode P) in non-production, and requiring explicit `SI-D01` Mode L authorization for live models.
- **Required Change Authorization:** `AUTH-02` (Class 1 Emergency Containment) / `AUTH-03` (Class 2 Gateway Migration).
- **Rollback Considerations:** Zero database impact; reverting patch simply restores route handlers.
- **Test Requirements:** Automated Vitest test utilizing an outbound network transport spy asserting that **zero network packets** reach Google IP ranges or domain names.

---

#### 3.3 Finding Profile: `SEC-LIRA-02`
- **Title:** Hardcoded Legal Answers, Fabricated Digests, and Synthetic Confidence Scores
- **Affected Files:** `server/services/regulatory/AIRegulatoryCopilotService.ts:48-200`.
- **Active Execution Path:** Called internally by `MASRegulatoryIntelligenceService.ts` and `MASRegulatoryDrillHarness.ts`.
- **Data Exposure:** Does not expose private tenant data, but presents fabricated statutory interpretations as verified fact.
- **Tenant Impact:** High; tenants relying on MAS regulatory responses receive hardcoded answers claiming `confidenceScore: 1.0` and fabricated document hashes (`c94f089868...`).
- **Exploitability:** Reachable when MAS regulatory queries matching hardcoded strings (e.g. "Notice 658", "TRMN 644", "Notice 999") are submitted.
- **Reversibility:** High; can be gated behind explicit demo flags or replaced with live retrieval.
- **Reassessed Severity:** **HIGH (Remains HIGH)**.
- **Current State:** **`OPEN`**.
- **Recommended Containment:**
  - *Class 1 Emergency Safety Action:* Enforce a server-side feature flag `ENABLE_DEMO_MAS_COPILOT=false`. When false, return standard disclaimer and refusal: *"Regulatory query requires verified counsel interpretation."*
  - *Class 2 Architectural Remediation:* Replace mock pattern matcher with the LIRA-1E Governed Interpretation Engine backed by Four-Eyes legal reviewer sign-off.
- **Required Change Authorization:** `AUTH-04` (Copilot Demo Data Containment).
- **Rollback Considerations:** Reverting feature flag re-enables demo responses for sales demonstrations if needed.
- **Test Requirements:** Unit tests verifying that queries return unverified disclaimers and never return simulated `1.0` confidence scores.

---

#### 3.4 Finding Profile: `SEC-LIRA-03`
- **Title:** Unverified Regulatory Dates and Uniform In-Force Assertions
- **Affected Files:** `src/data/dpdpCanonicalMasterData.ts:46-50` (and repeated across requirements `DPDP-REQ-SEC-04` through `DPDP-REQ-SEC-12`).
- **Active Execution Path:** Imported in data models and rendered in DPDP readiness and dashboard components.
- **Data Exposure:** None; data integrity and regulatory accuracy issue.
- **Tenant Impact:** Critical business impact; misleads tenant compliance officers into believing DPDP Act substantive penalty provisions came into force on `2025-11-13`, potentially triggering premature or incorrect audit findings.
- **Exploitability:** Visual and reporting distortion for any user viewing DPDP compliance modules.
- **Reversibility:** High; data annotations can be adjusted to reflect unverified gazette status.
- **Reassessed Severity:** **HIGH (Remains HIGH)**.
- **Current State:** **`OPEN`**.
- **Recommended Containment:**
  - *Class 1 Emergency Safety Action:* Introduce a display wrapper that renders all unverified DPDP commencement dates with an explicit badge: `COMMENCEMENT_PENDING_OFFICIAL_GAZETTE`.
  - *Class 2 Architectural Remediation:* Retain legacy records under `legacy_asserted_date`, while formalizing an authoritative gazette tracking registry requiring human legal counsel verification.
- **Resource Dependency Outside Engineering:** Correcting statutory dates requires verification by **qualified legal counsel** with direct access to the Official Gazette of India (`AUTH-05`).
- **Required Change Authorization:** `AUTH-05` (DPDP Accuracy Containment).
- **Rollback Considerations:** Non-destructive data transformation; preserves legacy strings as metadata.

---

#### 3.5 Finding Profile: `SEC-LIRA-04`
- **Title:** Fabricated Document Extraction Values and Calibrated Confidence in Quarantined Service
- **Affected Files:** `server/services/DocumentExtractionService.ts:260-310`.
- **Active Execution Path:** **Quarantined Offline**. Call-graph and AST inspection confirms that `DocumentExtractionService.getInstance()` is not imported or mounted by any active Express route in `server.ts`.
- **Data Exposure:** None in current running state; critical data poisoning risk if wired to production pipelines.
- **Tenant Impact:** Zero active impact today. If wired, any uploaded document containing the string "soc 2" would automatically synthesize a clean unqualified SOC 2 report for `"CloudMetrics Global Analytics Inc"` with `confidence: 94`.
- **Exploitability:** Unexploitable from outside because the route is unmounted.
- **Reversibility:** Trivial; service remains offline.
- **Reassessed Severity:** **MEDIUM (Remains MEDIUM)**.
- **Current State:** **`OPEN` (Quarantined Offline)**.
- **Recommended Containment:**
  - *Class 1 Emergency Safety Action:* Place explicit build-time assertion in `server/services/DocumentExtractionService.ts` barring its importation into any LIRA service or router.
  - *Class 2 Architectural Remediation:* Replace mock extraction logic with verified OCR / schema-validated parser integrated with LIRA-1C Document Registry.
- **Required Change Authorization:** `AUTH-06` (Quarantine Verification & Ingestion Bar).

---

### 4. Summary Containment Matrix

| Finding ID | Severity | Category | Class | Recommended Action | Blast Radius | Change Authorization Level |
| :---: | :---: | :--- | :---: | :--- | :--- | :---: |
| **SEC-LIRA-01** | **CRITICAL** | AI Egress | Class 1 | Fail-closed interceptor on direct AI routes; block egress to Google APIs | Multi-turn chat & meeting AI tools disabled | `AUTH-02` (Emergency Containment) |
| **SEC-LIRA-02** | **HIGH** | Copilot Accuracy | Class 1 | Feature-flag `ENABLE_DEMO_MAS_COPILOT=false`; enforce counsel refusal | MAS compliance demo answers replaced with disclaimer | `AUTH-04` (Demo Containment) |
| **SEC-LIRA-03** | **HIGH** | Statutory Accuracy | Class 1 | UI wrapper rendering `COMMENCEMENT_PENDING_GAZETTE` | Visual label updates on DPDP requirements | `AUTH-05` (DPDP Verification) |
| **SEC-LIRA-04** | **MEDIUM** | Mock Ingestion | Class 1 | Quarantine assertion preventing import into LIRA routes | Zero impact (service is unmounted) | `AUTH-06` (Quarantine Bar) |

---

### 5. Change Authorization Tiers for Executive Decision

In accordance with Section 6.3 of the directive, each finding is presented with three formal change-authorization levels for executive sign-off:

1. **`NOT GRANTED` (Default):** The engineering team prepares an isolated patch on a dedicated feature branch with automated unit tests, and halts. Zero code is modified on the current working branch.
2. **`GRANTED BRANCH ONLY`:** The engineering team applies and tests the containment patch on a dedicated, isolated git branch (e.g. `fix/sec-lira-01-ai-egress-containment`). No merge into `ai-guardian/gate-3b` or `main` is permitted.
3. **`GRANTED INCLUDING MERGE`:** The containment patch is applied, tested with 100% pass rate, and merged into the active development branch. Deployment to any shared staging or production environment remains a separate executive gate.

---

### 6. Recommended Interim Mitigations (Owner Actions)

Per Section 6.4 of the directive, the following immediate mitigations are submitted for **immediate action by the environment administrator / owner**. The agent has not performed these actions:

| Action ID | Target Finding | Immediate Owner Action | Operational Impact / What Breaks |
| :---: | :---: | :--- | :--- |
| **MITIG-01** | `SEC-LIRA-01` | **Revoke or unset `GEMINI_API_KEY` in `.env` and host environment.** | Forces direct AI calls to fail-closed immediately with controlled fallback or 503 error. Stops all outbound data egress. |
| **MITIG-02** | `SEC-LIRA-01` | **Block outbound egress to `generativelanguage.googleapis.com` at the network/firewall level.** | Prevents any Node.js process from completing TLS handshake to Google AI APIs, guaranteeing zero data leakage regardless of code state. |
| **MITIG-03** | `SEC-LIRA-01` | **Comment out lines 315-316, 331-332, 335, 338 in `server.ts`.** | Completely unmounts the direct AI routers, causing Express to return standard `404 Not Found` for rogue AI endpoints. |
| **MITIG-04** | `SEC-LIRA-03` | **Publish an operational disclaimer notice in the DPDP UI module.** | Informs users that DPDP rules remain subject to official gazette notification by the Central Government. |
