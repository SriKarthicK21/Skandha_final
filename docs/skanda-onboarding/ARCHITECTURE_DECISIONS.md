# SKANDA ADAPTIVE TENANT ONBOARDING — Architecture Decision Records (ADR)

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-ADR-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect |
| Status | Approved for ONB-1 Architecture Baseline |

---

## ADR Index

| ADR ID | Title | Status | Date |
|---|---|---|---|
| **ADR-ONB-001** | Three-Tier Independent State Machine Architecture | APPROVED | 2026-11-19 |
| **ADR-ONB-002** | Single Owner Principle Across Onboarding, UCME-1E, and Navigator | APPROVED | 2026-11-19 |
| **ADR-ONB-003** | Rule-Based Deterministic Discovery Priority over AI-Assisted Output | APPROVED | 2026-11-19 |
| **ADR-ONB-004** | Dual-Target Additive Relational Persistence with Optimistic Locking | APPROVED | 2026-11-19 |
| **ADR-ONB-005** | Idempotent Provisioning Engine with Transactional Rollback and Job Ledger | APPROVED | 2026-11-19 |
| **ADR-ONB-006** | Server-Side Entitlement Enforcement Decoupled from Module Navigation Visibility | APPROVED | 2026-11-19 |
| **ADR-ONB-007** | Integration of AGX-1 Governed Dual-Terminology Layer | APPROVED | 2026-11-19 |
| **ADR-ONB-008** | Physical Separation and Separate Gating of Document Intake Pipeline (ONB-3B) | APPROVED | 2026-11-19 |
| **ADR-ONB-009** | Elimination of Synthetic Maturity Scores and Fabricated Persona Defaults | APPROVED | 2026-11-19 |
| **ADR-ONB-010** | Traceability Strength Scoring in Place of Model Self-Reported Confidence | APPROVED | 2026-11-19 |

---

### ADR-ONB-001: Three-Tier Independent State Machine Architecture

* **Context:** The legacy implementation conflated onboarding wizard progress (`currentStep: 1..19`), provisioning background execution (`ACTIVATING`, `ACTIVE`), and long-term tenant operational status (`SUSPENDED`, `ACTIVE`) into a single `status` column on `OnboardingSession`. This made it impossible to distinguish between a user filling out a questionnaire, an asynchronous infrastructure provisioning job running, and tenant subscription lifecycle.
* **Decision:** Decouple into three distinct, orthogonal state machines:
  1. `OnboardingSession`: Governs questionnaire and discovery intake (`DRAFT`, `IN_PROGRESS`, `PENDING_REVIEW`, `SUBMITTED`, `EXPIRED`, `ABANDONED`).
  2. `ProvisioningJob`: Governs workspace entity creation and activation tasks (`QUEUED`, `PROCESSING`, `SUCCEEDED`, `FAILED`, `CANCELLED`).
  3. `TenantLifecycle`: Governs tenant organizational state (`PROVISIONING`, `ACTIVE`, `SUSPENDED`, `ARCHIVED`).
* **Consequences:** Eliminates race conditions during activation. Guarantees that failure in provisioning does not destroy onboarding responses or corrupt tenant metadata.

---

### ADR-ONB-002: Single Owner Principle Across Onboarding, UCME-1E, and Navigator

* **Context:** In previous iterations, overlapping capabilities were duplicated across parallel initiatives. Navigator, UCME-1E, and Onboarding each implemented partial question banks, discovery logic, and mode selectors.
* **Decision:** Strictly enforce the "One Owner Per Capability" matrix (§2 of Master Directive):
  * **Onboarding (ONB):** Owns organization profile, onboarding session state machine, idempotent provisioning engine, workspace module activation, server entitlement checks, and document intake pipeline.
  * **UCME-1E:** Owns governed question bank (`cm_question_bank`), compliance profile, statutory requirement catalog, framework selection, applicability assessment, and diagnostic gap analysis.
  * **Navigator (NAV-1..3):** Owns user experience mode preferences (`BEGINNER`, `PROFESSIONAL`, `CONSULTANT`), feature tours, contextual guidance, and dashboard navigation.
  * **AGX:** Owns terminology layer (`TerminologyService`), claims policy, and claims scanner.
* **Consequences:** Zero code or schema duplication. ONB consumes UCME-1E question definitions and Navigator experience preferences via well-defined internal service contracts.

---

### ADR-ONB-003: Rule-Based Deterministic Discovery Priority over AI-Assisted Output

* **Context:** Tenant onboarding collects organization profiles and suggests compliance frameworks and controls. Executive authorization for live AI providers (SI-D01) is currently pending, meaning external LLM calls are prohibited.
* **Decision:** Split discovery into two distinct layers:
  1. `ONB-5A`: Deterministic rule-based discovery engine using approved expert heuristics based on jurisdiction, industry sector, employee count, and data classification. Runs 100% locally with zero external network dependencies.
  2. `ONB-5B`: AI-assisted suggestion engine routed strictly through the central AI Gateway (`ProviderRouter`). Under Mode P (`FakeProvider`), AI features display explicit unavailable states with seamless fallback to deterministic rule suggestions.
* **Consequences:** The platform delivers immediate, verified value to customers without waiting for external API approvals, while remaining fully prepared for AI augmentation once SI-D01 is granted.

---

### ADR-ONB-004: Dual-Target Additive Relational Persistence with Optimistic Locking

* **Context:** `OnboardingService` previously stored all onboarding sessions in an in-memory `Map<string, OnboardingSession>`. Server recycles caused catastrophic loss of in-progress customer work. Furthermore, concurrent edits by multiple team members silently overwrote data.
* **Decision:** Implement dedicated relational persistence tables (`onb_sessions`, `onb_responses`, `onb_provisioning_jobs`) compatible with both PostgreSQL and SQLite. Every session and response update requires `row_version` increment and optimistic concurrency verification (HTTP 409 Conflict if stale version supplied). All DDL is additive only, and schema rehearsal is executed on an isolated test database outside the repository.
* **Consequences:** Form progress survives server restarts. Multi-user concurrent editing is safe. Authoritative database `data/skanda.sqlite` is completely untouched during assessment.

---

### ADR-ONB-005: Idempotent Provisioning Engine with Transactional Rollback and Job Ledger

* **Context:** Legacy `activateWorkspace` executed a loose loop over selected programs. If a single program creation failed, previously created entities remained orphaned, leaving the tenant in an unrecoverable, half-activated state.
* **Decision:** Introduce a dedicated `ProvisioningService` utilizing an idempotent job ledger (`onb_provisioning_jobs`). Mutations require a client-supplied `Idempotency-Key`. Workspace initialization is executed inside a transactional Unit of Work. If any entity creation fails, the transaction is completely rolled back, leaving zero orphaned artifacts, and the job status transitions to `FAILED` with actionable error diagnostics.
* **Consequences:** Retrying a failed or timed-out activation request is guaranteed safe and idempotent.

---

### ADR-ONB-006: Server-Side Entitlement Enforcement Decoupled from Module Navigation Visibility

* **Context:** The legacy frontend coupled navigation visibility directly with feature permissions. Furthermore, `onboardingRoutes.ts` allowed any tenant to activate enterprise frameworks (e.g. ISO 42001, SOC 2) without verifying subscription tier.
* **Decision:**
  1. Enforce all framework and module entitlements strictly on the server at both selection time and activation time via `BillingEntitlementsService`.
  2. Decouple module navigation activation from entitlement permissions: modules included in the tenant's tier but not yet activated appear under "More modules"; modules not entitled display an upgrade requirement banner rather than silently failing.
* **Consequences:** Prevents entitlement escalation. Preserves clear upgrade pathways for SaaS customers.

---

### ADR-ONB-007: Integration of AGX-1 Governed Dual-Terminology Layer

* **Context:** Technical ISO/GRC terminology creates severe friction for non-expert startup founders and small business administrators.
* **Decision:** Standardize all customer-facing onboarding questions and UI copy on the AGX-1 `TerminologyService` (`src/services/terminology/`). Customer questions use plain business language paired with the standard professional GRC term using `DualTermBadge` or `DualTermInline`. In production, only expert-approved terminology pairs are rendered.
* **Consequences:** Non-specialists can onboard without learning compliance jargon, while professional auditors retain exact statutory terminology.

---

### ADR-ONB-008: Physical Separation and Separate Gating of Document Intake Pipeline (ONB-3B)

* **Context:** Document intake introduces complex security requirements: binary magic-number verification, file size limits, malware scanning (ClamAV), OCR text extraction, prompt injection defense, and quarantine storage. Bundling this into the core wizard creates unmanageable deployment risk.
* **Decision:** Formally isolate document intake into a dedicated sub-phase (`ONB-3B`). Uploaded documents are placed in an isolated quarantine storage volume and never moved to the evidence vault until verified clean. Uploaded text is strictly prohibited from entering AI prompt contexts during onboarding.
* **Consequences:** Core onboarding wizard (ONB-3) can ship independently without waiting for complex OCR/AV infrastructure approvals (Decision 4).

---

### ADR-ONB-009: Elimination of Synthetic Maturity Scores and Fabricated Persona Defaults

* **Context:** Legacy code calculated synthetic "Level 0–5 Maturity Scores" using arbitrary weighting and populated empty onboarding forms with hardcoded fictional personas ("Sarah Chen, CISO", "500 Howard Street, San Francisco").
* **Decision:**
  1. Strictly prohibit generating synthetic maturity scores without an executive-approved, industry-standard methodology. Replace with qualitative operational practice indicators.
  2. Enforce Master Principle 1 ("Declared, not inferred") and Principle 6 ("Unknown stays unknown"): forms start blank; uncompleted fields are stored as `UNKNOWN` (never defaulted to "no" or fictional personas).
* **Consequences:** Absolute compliance with Truthfulness Non-Negotiables. Zero misleading claims presented to customers.

---

### ADR-ONB-010: Traceability Strength Scoring in Place of Model Self-Reported Confidence

* **Context:** LLM self-reported confidence percentages (e.g. "94% confidence") are uncalibrated and violate the Claims Policy by implying mathematical precision where none exists.
* **Decision:** Replace all percentage-based AI confidence scores with a deterministic **Traceability Strength Indicator** (`DIRECT_STATUTORY_MATCH`, `HIGH_CORRELATION`, `HEURISTIC_SUGGESTION`, `LOW_CORRELATION`), backed by cited regulatory clauses or documented rule criteria.
* **Consequences:** Customers and auditors receive transparent, defensible rationales for why a framework or control is suggested.
