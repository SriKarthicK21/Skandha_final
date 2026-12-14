# SKANDA ADAPTIVE TENANT ONBOARDING — Discovery Rules & AI Integration Architecture

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-DISCOV-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 3 [Items 3, 4, 6, 7] & Section 5.7) |
| Phases Covered | **ONB-5A (Deterministic Rules)** & **ONB-5B (AI Gateway Integration)** |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, AI Solution Architect |
| Status | **AUTHORITATIVE DISCOVERY ENGINE & TRACEABILITY SPECIFICATION** |

---

## 1. Architectural Strategy: Deterministic Rules First, AI Second

In accordance with Master Principles 2, 4, and 6, the discovery engine decouples into two clearly defined layers:
1. **Layer 1: Deterministic Expert Rule Engine (`ONB-5A`):** Purely algebraic, local evaluation of organizational profiles against an approved heuristic rule catalog. Requires zero external network access, produces 100% reproducible suggestions, and serves as the primary engine for both production and automated CI suites.
2. **Layer 2: AI-Assisted Gateway Extension (`ONB-5B`):** Routes contextually enriched prompts through the central AI Gateway (`ProviderRouter.routeAndExecute`). While executive authorization for live AI providers (SI-D01) is pending, Layer 2 executes strictly under **Mode P (`FakeProvider`)**, rendering an explicit `Mode P (Deterministic Mode)` badge with transparent rule-based fallbacks.

```
[Declared Organization Profile & Questionnaire Responses]
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │ Layer 1: Deterministic Rule Engine   │
        │           (Phase ONB-5A)             │
        │ - Industry Sector Rules              │
        │ - Geographic Jurisdiction Rules      │
        │ - Data Classification Rules          │
        │ - Employee Headcount Rules           │
        └──────────────────┬───────────────────┘
                           │
                 [Deterministic Baseline]
                           │
                           ▼
        ┌──────────────────────────────────────┐
        │ Layer 2: AI Gateway Integration      │
        │           (Phase ONB-5B)             │
        ├──────────────────────────────────────┤
        │ SI-D01 PENDING:                      │
        │   ► Mode P (FakeProvider Active)     │
        │   ► Explicit Offline Badge in UI     │
        │   ► Zero External Network Calls      │
        ├──────────────────────────────────────┤
        │ SI-D01 APPROVED (Future):            │
        │   ► Outbound DLP & Sanitization      │
        │   ► Context Assembly via RAG         │
        │   ► Typed JSON Schema Validation     │
        └──────────────────┬───────────────────┘
                           │
                           ▼
        [Suggestions with Traceability Strength]
        (DIRECT_STATUTORY_MATCH, HIGH_CORRELATION)
```

---

## 2. Layer 1: Deterministic Rule Catalog Specification (ONB-5A)

### Rule Evaluation Model
Every rule evaluates a deterministic boolean expression against the `OrganizationProfile` and `QuestionnaireResponse` fields. If triggered, it emits a framework suggestion with a documented rationale and assigned `TraceabilityStrength`.

### Canonical Expert Rules (Exemplar Set)

| Rule ID | Trigger Condition | Suggested Framework | Traceability Strength | Statutory / Heuristic Rationale |
|---|---|---|---|---|
| `RULE-IND-SAAS-01` | `industrySector === 'SAAS_CLOUD_SOFTWARE'` | `ISO_27001_2022` | `HIGH_CORRELATION` | Globally recognized information security baseline standard for multi-tenant SaaS providers. |
| `RULE-IND-FINTECH-01` | `industrySector === 'FINTECH_BANKING'` | `SOC_2_TYPE_2` | `HIGH_CORRELATION` | Mandatory for enterprise banking procurement and third-party risk assurance across financial institutions. |
| `RULE-GEO-SG-MAS-01` | `countryCode === 'SG' AND industrySector === 'FINTECH_BANKING'` | `MAS_TRM_2021` | `DIRECT_STATUTORY_MATCH` | Monetary Authority of Singapore statutory Technology Risk Management Guidelines for financial entities. |
| `RULE-GEO-IN-DPDP-01` | `countryCode === 'IN' OR processesIndianData === true` | `DPDP_ACT_2023` | `DIRECT_STATUTORY_MATCH` | Statutory obligation under India Digital Personal Data Protection Act for data fiduciaries. |
| `RULE-DATA-HEALTH-01` | `dataCategories.includes('PHI') AND countryCode === 'US'` | `HIPAA_SECURITY_RULE` | `DIRECT_STATUTORY_MATCH` | Statutory US federal mandate under 45 CFR Part 160/164 for Protected Health Information. |
| `RULE-AI-GOV-01` | `usesAIFeatures === true OR industrySector === 'AI_ML_DATA_ANALYTICS'` | `ISO_42001_2023` | `HEURISTIC_SUGGESTION` | Best-practice international standard for Artificial Intelligence Management Systems (AIMS). |
| `RULE-DATA-PCI-01` | `handlesCardholderData === true` | `PCI_DSS_V4` | `DIRECT_STATUTORY_MATCH` | Contractual mandate from Payment Card Industry Security Standards Council for payment data. |

---

## 3. Traceability Strength Scoring Framework

In accordance with Master Directive Section 3 (Resolution 4), **uncalibrated model self-reported confidence percentages (e.g. "94% confidence") are strictly prohibited**. All suggestions display a transparent, audited **Traceability Strength Indicator**:

| Level | Traceability Label | UI Badge Styling | Criteria & Defensibility |
|---|---|---|---|
| **Tier 1** | `DIRECT_STATUTORY_MATCH` | Emerald / Solid | Direct legal or regulatory statute based on confirmed jurisdiction or regulated data category. Non-discretionary. |
| **Tier 2** | `HIGH_CORRELATION` | Blue / Solid | Universal enterprise market standard for the organization's business model (e.g. ISO 27001 for SaaS). |
| **Tier 3** | `HEURISTIC_SUGGESTION` | Amber / Outline | Recommended proactive framework based on technology stack, AI usage, or growth roadmap. |
| **Tier 4** | `LOW_CORRELATION` | Slate / Subdued | Secondary framework available for voluntary adoption. |

---

## 4. Layer 2: AI Gateway Integration & Mode P Handling (ONB-5B)

### Mode P (Offline / Deterministic) Guarantees
1. **SI-D01 Blocker:** Because SI-D01 is PENDING, all calls to `ProviderRouter.routeAndExecute` resolve to `FakeProvider.ts`.
2. **UI Transparency:** The frontend renders a visible pill: `[Mode P: Offline Engine]`. No static mock response is presented as live AI (Principle 6).
3. **Zero Outbound Calls:** Automated CI network tests assert that 0 bytes leave the server process during onboarding operations.

### Typed Schema Enforcement (Future Live Execution)
When SI-D01 is approved, Layer 2 routes through `ProviderRouter` enforcing strict JSON schema parsing:
```typescript
export interface AiFrameworkSuggestionResult {
  suggestedFrameworkCode: string;
  traceabilityStrength: 'DIRECT_STATUTORY_MATCH' | 'HIGH_CORRELATION' | 'HEURISTIC_SUGGESTION';
  plainLanguageRationale: string;
  citedClauses: string[];
  requiresHumanConfirmation: boolean;
}
```
*Human Confirmation Invariant: Regardless of model output, suggestions remain proposals in `cm_applicability_decisions` (`status = 'PENDING_REVIEW'`) until confirmed by an authorized human administrator.*
