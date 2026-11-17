# LIRA — Program Index and Cold-Start Guide

**SKANDA Legal & Regulatory Governance Intelligence ("LIRA")**
*Understand Regulations. Identify Legal Risks. Govern with Confidence.*

| Field | Value |
|---|---|
| Current phase | **LIRA-0 complete — awaiting decision review** |
| Phase 1 (next, not started) | LIRA-1 Foundational governance |
| Decision authority | KarthicK |
| Program state | `PHASE_STATUS.md` (phase register) · `IMPLEMENTATION_LOG.md` (append-only sessions) · `DECISIONS.md` (open decisions, ADR index, authorisations) |
| Branch / base | `ai-guardian/gate-3b` @ `0c54634`; LIRA-0 docs tagged `lira-0` |

## Reading order (cold start, ~25 minutes)

1. `LIRA_0_PHASE_REPORT.md` — what this phase established, with real counts and labels.
2. `LIRA_CURRENT_STATE_ASSESSMENT.md` — what the platform actually is today, and which existing behaviour LIRA must not inherit.
3. `DECISION_REQUEST_PACK.md` — the ten decisions that block later phases.
4. `LIRA_ARCHITECTURE_DESIGN.md` — target architecture, data model, AI guardrails, API and UX.
5. `LIRA_IMPLEMENTATION_ROADMAP.md` — phase-by-phase delivery with entry conditions.
6. Reference registers: `ENTITY_REUSE_MATRIX.md`, `LIRA_EXISTING_MODULE_MAPPING.md`, `PREREQUISITE_GATE_STATUS.md`, `SOURCE_TERMS_REGISTER_PLAN.md`, `THREAT_MODEL.md`, `TERMINOLOGY_GLOSSARY.md`.

## Non-negotiable boundaries carried into every phase

1. **Inspect first, reuse first.** No parallel mapping, risk, evidence, audit, workflow, notification or AI system.
2. **No fabricated legal content.** No regulation, section, citation, URL, date, deadline or penalty enters through anything but the import pipeline with provenance and a verification layer. Unverified content is labelled `Needs verification`.
3. **AI assists; qualified humans decide.** AI never approves a legal interpretation, determination, mapping or its own output. A role title never establishes legal qualification.
4. **Missing information never yields `Not Applicable`.** Unknown stays unknown.
5. **History is preserved.** Approved legal records are versioned, never silently mutated.
6. **Shared regulatory knowledge and tenant legal data are separate at every layer** (storage, index, retrieval, cache, export).
7. **Synthetic data only** until the platform security prerequisite gate in `PREREQUISITE_GATE_STATUS.md` clears for the relevant tables.
8. **No claim beyond implementation.** "Append-only by application design" is not immutability. A content fingerprint is not a signature. An attributable approval record is not a digital signature.

## What LIRA-0 deliberately did not do

No product code, schema, migration, dependency, configuration, feature flag, route or UI change. No tenant data read or written. No external service contacted. No legal text stored or reproduced.
