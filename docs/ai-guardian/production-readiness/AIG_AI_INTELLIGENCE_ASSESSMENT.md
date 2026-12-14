# SKANDA AI GUARDIAN — D8: AI Security and Intelligence Assessment

| Field | Value |
|---|---|
| Document ID | `SKD-AIG-PR-D12` |
| Programme ID | `SKD-AIG-PROD-001` |
| Execution Reference | `SKD-AIG-EXEC-001` (Directive v2.0) |
| Domain | `D8 — AI Security and Intelligence` (Deliverable #12) |
| Version | 1.0 |
| Status | DRAFT / FOR REVIEW |
| Date | 2026-12-02 |
| Baseline Commit SHA | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` (`ai-guardian/gate-3b`) |

## Label Legend
- **FACT** (`EVD-nnn`) | **ASSUMPTION** (`ASM-nn`) | **RECOMMENDATION** | **UNVERIFIED CLAIM**

---

## 1. Scope & Current AI Architecture Inventory (`FACT`)
Evaluates all AI-powered or AI-assisted features relevant to AI Guardian, use of Skanda's existing AI Gateway (`ProviderRouter`, `GeminiProviderAdapter`, `OutboundDataProtection`, `ModelRegistry`), prompt-injection defences, tenant isolation, and strict prohibition of autonomous security actions.

### 1.1 Existing AI Gateway Components (`EVD-010`, `EVD-013`)
- **`server/services/ai/providers/gemini/GeminiProviderAdapter.ts` (`WT_ONLY`):** Runs in fail-closed `Mode P` when pending approval (`Gate SI-D01`, returning `503 MODEL_UNAVAILABLE` without mock transport), verified by `tests/ai/gemini-adapter.test.ts` (`PASS`, `EVD-013`).
- **`server/services/ai/gateway/OutboundDataProtection.ts` (`WT_ONLY`):** 8-step pre-transmission check blocking `RESTRICTED` data classification (`403`), rejecting private keys, masking Verhoeff Aadhaar/Luhn card/PAN/email, and producing SHA-256 `TransmissionAuditRecord` BEFORE call (`EVD-011`).
- **`server/services/ai/gateway/ModelRegistry.ts` (`WT_ONLY`) & `server/lib/aiResponseCache.ts` (`M`):** `gemini-3.1-pro-preview` & `gemini-3.8-flash` marked `PENDING_APPROVAL` for `PUBLIC`/`INTERNAL` only; `fake-deterministic-model` offers embeddings only; AI cache uses tenant-scoped key prefix (`buildTenantScopedAiCacheKey`).
- **`tests/ai-guardian/{no-ai-content-in-logs,ai-context-and-docx-tenant}.test.ts` (`HEAD+WT`):** Both PASS (`0` log content violations across `70` calls; `25/25` tenant context checks pass, `EVD-013`).

### 1.2 Inventory of AI Features for AI Guardian Module

| Capability Area | Governance Classification (§7 D8) | Current State in Repo (`HEAD` & `WT`) | AI Gateway Used? | Key Gaps |
|---|---|---|---|---|
| Prompt Content DLP Enforcement | **DETERMINISTIC SECURITY ENFORCEMENT** | Implemented purely via local regex/Luhn (`detectors.ts` / `OutboundDataProtection.ts`); zero LLM in enforcement path (`GOOD`) | N/A (Local) | Must remain deterministic; never allow LLM to weaken blocks |
| Contextual Ambiguous DLP Classification | **AI-ASSISTED SECURITY ANALYSIS** (Advisory only, opt-in) | **NOT_IMPLEMENTED** (`NOT_FOUND`) | N/A | Zero redacted-first opt-in disambiguation implemented |
| Policy Conflict / Rule Recommendations | **HUMAN-APPROVED ACTION** | **NOT_IMPLEMENTED** | N/A | Admins author raw JSON/rules manually once HTTP CRUD added |
| Incident Summaries & Alert Prioritisation | **AI-ASSISTED SECURITY ANALYSIS** | **NOT_IMPLEMENTED** (no AI triage or incident pipeline) | N/A | Must isolate untrusted event strings (`metadata`/`domain`) from system instructions |
| False-Positive Tuning Analysis | **HUMAN-APPROVED ACTION** | **NOT_IMPLEMENTED** | N/A | Suggestions require maker-checker SoD approval |
| Compliance Copilot Q&A over Shadow AI Metrics | **AI-ASSISTED SECURITY ANALYSIS** | `geminiAiChatRoutes.ts` handles general GRC chat (`HEAD+WT`), zero AIG telemetry context | Yes (`authenticateAiTenant`) | `ai-context-and-docx-tenant.test.ts` guards GRC chat tenant isolation; AIG data absent |

---

## 2. AI Security Boundaries & Prompt-Injection Assessment (§7 D8)
- **Raw Data Exposure Check (`EVD-013`):** Today, AI Guardian transmits **zero** captured user prompts to external LLMs because AI triage is unbuilt and `OutboundDataProtection` + `Mode P` block external calls by default (`NO P0 default raw-model leakage`).
- **Prompt Injection Boundary Threat (`AIG-FND-023`):** Future incident summaries or false-positive assistants will ingest fields originally shaped by untrusted employees or web AI tools (`destination_domain`, `metadata`, or redacted anomaly descriptors). Without explicit structural separation (`system` instruction delimiters, strict JSON output schema validation, stripped active markdown/URLs, and zero tool-calling privileges on advisory calls), hostile inputs inside prompts could hijack triage model output (`indirect prompt injection`).
- **Prohibited Autonomous AI Actions (Hard Invariants):** Automated/AI models MUST be programmatically blocked (mirroring `PolicyGovernanceEngine` SoD checks for Copilot) from:
  1. Disabling, snoozing, or downgrading any deterministic DLP rule or threshold,
  2. Approving policy changes or exceptions,
  3. Closing or suppressing security incidents / CAPAs,
  4. Re-identifying pseudonymous employees or triggering break-glass access,
  5. Modifying `ActivationLockGuard` capabilities or device revocation states.

---

## 3. Findings (`AIG-FND-*`), Gaps (`AIG-GAP-*`), Target Design & Maturity
- **Finding `AIG-FND-023` (Medium / P2):** No AIG AI-assisted triage/classification features exist via `ProviderRouter`, and formal prompt-injection sanitisation + output schema validation guards for untrusted AIG inputs are missing. -> Gap **`AIG-GAP-016`**.
- **Target Design:** Route every future AI-assisted AIG analysis exclusively through `ProviderRouter.routeAndExecute()` with explicit tenant opt-in flag (`aig_ai_assist_enabled = false` by default), `REDACT_BEFORE_TRANSMIT`, `CONFIDENTIAL`/`INTERNAL` ceiling (never `RESTRICTED`), XML/JSON-fenced untrusted input tagging, strict Zod/JSON output schema verification, model version audit logging, and programmatic blocks forbidding write/approval state transitions.
- **Required Tests:** Prompt-injection adversarial tests embedded in `metadata`/`domain`; negative tests proving `Mode P` and `RESTRICTED` blocks fail closed; tests confirming AI service identities fail SoD/RBAC checks on policy approval or incident closure.
- **Domain Maturity:** Raw Assessed Level **1 (Foundational)** (shared `GeminiProviderAdapter`, `OutboundDataProtection`, and log tests pass isolated unit tests, while AIG-specific AI triage features and untrusted-input guards are unbuilt). Zero open P0s -> **Final Maturity: Level 1**.
- **Open Questions:** `OQ-04` (tenant opt-in & DPA posture for AI-assisted triage).
