# SKANDA ENTERPRISE GRC — AI COPILOT & RAG GOVERNANCE DESIGN

**Document ID:** `SKD-CF-P1-011`  
**Live AI Status:** `NOT_CONFIGURED` / `UNAVAILABLE` across Google Gemini, OpenAI, and Anthropic (`TruthfulProviderReadiness.ts`); **zero live LLM calls permitted (`§2.5` & `§16`)**.

---

## 1. Strict Governance Rules (Sprints 3 & 5 Preparation)

1. **Provider Abstraction & Fake Harness:** AI features operate strictly behind the shared provider abstraction (`TruthfulProviderReadiness` / Gateway) with labelled `SIMULATED` test fakes (`tests/compliance-frameworks/phase-0-2-foundation.test.ts`).
2. **Approval & Mapping Ceiling:** AI output may recommend candidate mappings, explain controls, identify gaps, or suggest evidence — it **always enters as `AI_RECOMMENDED` / `SUGGESTED` (`0%` coverage)** and is structurally prevented (`HTTP 403` + DB SoD trigger `trg_ufe_release_sod_enforce`) from self-approving mappings, assessments, applicability decisions, or release gates.
3. **Licensing & Per-Document RAG ACLs:**
   - Backend (`POST /api/v1/frameworks/ai-copilot`) and frontend (`FrameworkFactoryWorkspace.tsx`) reject restricted/unlicensed frameworks (`PCI_DSS_V4_0_1`, `CIS_CONTROLS_V8`, `ISO_*`) fail-closed (`403 LICENCE_BLOCKED`).
   - Planned RAG document chunk index (Sprints 3–5) filters strictly by `tenant_id` (`tenant overlay` isolation) AND `permittedUses.includes('AI_RETRIEVAL')`.
4. **Outbound PII/PAN Guard:** Flagged/quarantined evidence via `RegulatedDataScreener.assertEligibleForAiOrRag()` throws `REGULATED_DATA_AI_EXTRACTION_BLOCKED` before reaching any prompt context. Shared `server.ts` AI routes remain pending Change Request (`CF-DEC-08` / `CF-DEC-13`).
