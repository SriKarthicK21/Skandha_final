# SKANDA INTELLIGENCE (SI-3)
## Enterprise AI Gateway, Governance Platform & Executive Copilot
### "Ask. Analyse. Understand. Govern."

---

## 1. Overview & Architecture Mission

SKANDA INTELLIGENCE (SI-3) establishes a single, sovereign, secure, modular, and provider-independent AI platform layer for the entire SKANDA GRC Operating System. Rather than allowing separate, uncoordinated AI implementations across modules, SI-3 provides a unified gateway, deterministic domain routing, and auditable governance consumed by:

1. **Executive GRC Copilot:** Strategic executive advisory, board posture intelligence, and cross-framework analysis.
2. **LIRA (Legal & Regulatory Intelligence):** Statutory interpretation, notice analysis, and regulatory change tracking.
3. **UCME (Unified Control Mapping Engine):** Governed, read-only control crosswalk reasoning and gap analysis.
4. **AI Guardian (Security & Privacy Governance):** Provenance-aware telemetry inspection and compliance verification.
5. **Continuous Assurance & Evidence Vault:** Automated evidence verification and finding analysis.

---

## 2. Core Non-Negotiables & Architectural Principles

1. **One Shared AI Platform:** Single gateway, single provider abstraction, unified conversation store, and unified retrieval system. No duplicate or isolated AI infrastructure.
2. **Deterministic Tool-First Execution:** The LLM never computes risk scores, compliance percentages, or statutory metrics; every metric and identifier originates from an authorized, deterministic platform tool.
3. **Verified Server-Side Context:** Every AI request executes under an immutable `RequestContext` populated strictly from cryptographic server-side JWT verification. Client-supplied tenant parameters are rejected.
4. **Read-Only Sovereign Enforcement:** All AI tools are strictly read-only. Autonomous write operations, arbitrary SQL generation, and direct database bypasses are forbidden.
5. **No Hallucinated Legal Conclusions:** Regulatory questions delegate strictly to the verified LIRA pipeline. If authoritative statutory sources are unverified, the engine returns a standardized legal refusal.
6. **Data Minimization & Classification:** Four data classes (`PUBLIC`, `INTERNAL`, `CONFIDENTIAL`, `RESTRICTED`). Unlabeled data is classified as `RESTRICTED` (fail closed). No raw evidence binaries or PII leave the platform without cryptographic tenant opt-in.
7. **Two-Phase Grounded Response:** Progress metadata is streamed in real time; draft narrative answers are buffered, verified against validated tool outputs and source citations, and released atomically.
8. **Synthetic Environment Discipline:** All development and testing run against designated synthetic tenants (`tenant-acme`, `tenant-globex`, `tenant-unassessed`). Production customer AI access is disabled behind an allowlist and global kill switch.

---

## 3. Sub-Stage Architecture (Phase 3B: Gateway & Orchestration)

Phase SI-3B executes across six gated sub-stages:

```
[SI-3B-0] ──► [SI-3B-1] ──► [SI-3B-2] ──► [SI-3B-3] ──► [SI-3B-4] ──► [SI-3B-5]
    ▲             ▲             ▲             ▲             ▲             ▲
Baseline &     Gateway       Gemini &      Unified       Intent,       Streaming,
Decisions      Core &        Quota         Conversation  Skills &      Evals &
(Read-Only)    FakeProvider  Governance    Foundation    Orchestrator  Verification
```

- **SI-3B-0: Baseline Assessment & Decision Dependency Matrix** (Read-Only Gate)
- **SI-3B-1: Shared AI Gateway Core & Provider Abstraction** (FakeProvider, Model & Prompt Registries)
- **SI-3B-2: Gemini Adapter, Quotas & Usage Governance** (SDK Integration, Token Buckets, Cost Tracking)
- **SI-3B-3: Unified Conversation Store & Multi-Tenant Isolation** (Retention, Cryptographic Deletion, Legal Hold)
- **SI-3B-4: Intent Classification, Skill & Tool Registries, Bounded Orchestrator** (3-Step Ceiling, Tool Allowlist)
- **SI-3B-5: Two-Phase Streaming, Grounding Validators & Evaluation Hardening** (Full Golden & Red-Team Run)

---

## 4. Program Documentation Directory Map

- [`IMPLEMENTATION_LOG.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/IMPLEMENTATION_LOG.md): Append-only session audit log.
- [`PHASE_STATUS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/PHASE_STATUS.md): Program status register and gate tracking.
- [`DECISIONS.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/DECISIONS.md): Decision Request Pack, Decision Dependency Matrix, Key Definitions, and ADR index.
- [`SI_3A_ARCHITECTURE_DISCOVERY_AND_SECURITY_DESIGN.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3A_ARCHITECTURE_DISCOVERY_AND_SECURITY_DESIGN.md): Stage SI-3A comprehensive architecture and threat model.
- [`SI_3A_COMPLETION_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3A_COMPLETION_REPORT.md): Stage SI-3A sign-off report.
- [`SI_3B_BASELINE_ASSESSMENT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_BASELINE_ASSESSMENT.md): Stage SI-3B-0 repository and security baseline assessment.
- [`SI_3B_0_COMPLETION_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_0_COMPLETION_REPORT.md): Stage SI-3B-0 completion report.
- [`SI_3B_2_PROVIDER_DISCOVERY.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_PROVIDER_DISCOVERY.md): Stage SI-3B-2 provider and route discovery report.
- [`SI_3B_2_PROVIDER_ARCHITECTURE.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_PROVIDER_ARCHITECTURE.md): Stage SI-3B-2 provider architecture specification.
- [`SI_3B_2_GEMINI_INTEGRATION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_GEMINI_INTEGRATION.md): Google Gemini SDK and adapter specification.
- [`SI_3B_2_SECRET_MANAGEMENT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_SECRET_MANAGEMENT.md): Secret provider, redaction scrubber, and rotation runbook.
- [`SI_3B_2_DATA_PROTECTION.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_DATA_PROTECTION.md): Outbound data protection pipeline and sensitive data detectors.
- [`SI_3B_2_TOKEN_COST_GOVERNANCE.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_TOKEN_COST_GOVERNANCE.md): Token accounting, quota manager, and pricing tables.
- [`SI_3B_2_PROVIDER_TEST_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_PROVIDER_TEST_REPORT.md): Automated verification and test execution report.
- [`SI_3B_2_SECURITY_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_SECURITY_REPORT.md): Security findings, threat model, and STRIDE analysis.
- [`SI_3B_2_LEGACY_MIGRATION_PLAN.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_LEGACY_MIGRATION_PLAN.md): Legacy AI route migration roadmap and import boundary ratchet.
- [`SI_3B_2_COMPLETION_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_2_COMPLETION_REPORT.md): Formal stage completion report.
- [`SI_3B_0_COMPLETION_REPORT.md`](file:///c:/Users/karthikeyan.j/Downloads/Skandha/docs/intelligence/SI_3B_0_COMPLETION_REPORT.md): Sub-stage SI-3B-0 completion report.
