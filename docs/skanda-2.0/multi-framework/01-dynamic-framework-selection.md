# 01 — Dynamic Framework Selection

| Field | Value |
|---|---|
| Version / date | 1.0 · 2026-11-13 |
| Status | **Assessment and proposal.** No code, schema or configuration changed. |
| Scope | Stage 7–9 of the customer flow: recommendations → selection → activation request. |
| Rule | Selection is a **customer intent record**. It never grants access, never activates work, and never marks anything compliant. |

---

## 1. What exists today

| Capability | Evidence | Verdict |
|---|---|---|
| Framework master library | `src/data/frameworkMasterCatalogData.ts:38` — `MASTER_FRAMEWORK_REGISTRY`, **26 unique `frameworkCode` values across 29 entries** (three codes recur inside bundles at `:1650`, `:1669`, `:1688`) | **Real, reachable, and richer than the brief requires** |
| Framework typing | Same file: `frameworkType` (`CERTIFICATION_STANDARD` at `:41`, `AI_GOVERNANCE_FRAMEWORK` at `:113`), `bindingNature` (`VOLUNTARY_INTERNATIONAL_STANDARD` at `:52`), `applicabilityModel`, `maturityLevel`, `sourceUrl`, `citation`, `sourceHash` | Already distinguishes standard vs. regulation vs. attestation — the brief's §3 requirement is **partly met by data that exists** |
| Requirement/section master data | `src/data/frameworkRequirementsMasterData.ts:15` — clauses, Annex A sections, SOC 2 CC1–CC9, NIST functions, PCI requirements, MAS sections | Real |
| Read API | `server/frameworkFactoryRoutes.ts:6-18` — `/api/v1/frameworks`, `/:id`, `/:id/versions`, `/requirements`, `/controls`, `/mappings`, `/applicability`, `/coverage`, `/changes`, `/assurance`, `import`, `assess`, `compare` | Real |
| Tenant's chosen frameworks | `server/db/sqliteManager.ts:189-190` — `selected_frameworks TEXT DEFAULT '[]'`, `selected_framework_requirements TEXT DEFAULT '[]'` on the tenants row | **JSON blob, no activation record** |
| Activation engine | `server/services/compliance/CoreComplianceAutomationEngine.ts:356-427` | **Exists but not usable as-is — see §2** |
| Selection UI | `src/components/admin/TenantProvisioningWizardModal.tsx:79-100` (platform admin, at provisioning) | Platform-side only; a customer cannot self-select |
| Recommendation engine | `grep` for a single recommendation service | **Not found in repository** as a discrete service; `src/components/onboarding/SmartFrameworkCrosswalkSelector.tsx` offers a manual selector |
| Framework catalogue screen | `navConfig.ts` destination `compliance` → `frameworks`, `crosswalk`, `iso27001`, `iso27701_pims`, `dpdp`, `mas_trm`, `iso42001` | Real modules, but organised per-framework, not per-customer-choice |

### 1.1 The 26 frameworks already catalogued

ISO/IEC 27001:2022 · ISO/IEC 27701:2019 · ISO/IEC 42001:2023 · ISO 22301:2019 · ISO 31000:2018 · SOC 2 Type 2 (TSC) · NIST CSF 2.0 · NIST SP 800-53 R5 · NIST SP 800-171 R3 · CIS Controls v8 · COBIT 2019 · PCI DSS v4.0.1 · EU GDPR · India DPDP Act 2023 · California CCPA/CPRA · MAS TRM 2021 · MAS Notice 655 · EU DORA · EU NIS2 · EU AI Act · NIST AI RMF 1.0 · HIPAA Security & Privacy · HITRUST CSF v11.3 · CSA CCM v4 · FedRAMP Rev5 · FISMA 2014.

All 13 frameworks named in the brief are present. Nothing needs to be invented (R6 / "do not fabricate framework mappings").

---

## 2. Why the existing activation cannot be exposed to customers

`CoreComplianceAutomationEngine.activateFramework` (`:356`) is the only activation path. Four defects make it unusable as a customer-facing activation:

1. **In-memory only.** Programs live in `this.tenantPrograms` (`:340-345`); nothing persists. A restart loses every activation.
2. **Fabricated numbers returned to the caller** (`:404-417`):
   `requirementsLoaded: requirementsLoaded || 18`, `controlsMapped: matchingControls.length || 5`, `initialPosture: 'MANAGED'`, `initialReadinessScore: 88`. These are defaults, not measurements — a direct violation of truthful status.
3. **A hard-coded person as owner** — `assignedOwner: defaultControlOwner || 'sarah.chen@acme.com'` (`:404`).
4. **No tenant guard on the write path** — the caller supplies `tenantId` in `FrameworkActivationRequest` (`src/types/coreComplianceAutomationTypes.ts:104-114`); there is no proof the caller may act for that tenant.

Similarly, `src/services/auth/identityGatewayService.ts:1243-1245` **invents three active frameworks when none are stored** (`['ISO27001_2022', 'MASTRM_2021', 'SOC2_TYPE2']`) and hard-codes posture `94 / 96 / 92 / 88` (`:1251-1268`). A brand-new tenant therefore appears to run three frameworks it never selected.

**Conclusion:** the selection feature must be built on a real activation record, and the two fallbacks above must be removed before any customer sees a framework list.

---

## 3. Three vocabularies that must be unified

| Vocabulary | Values | Where |
|---|---|---|
| Master catalog | `ISO_27001_2022`, `SOC2_TYPE2_TSC`, `INDIA_DPDP_2023`, … (26) | `frameworkMasterCatalogData.ts:35-958` |
| Visibility keys | `ISO_27001`, `ISO_42001`, `MAS_TRM`, `DPDP`, `BRANDGUARD`, `SOC_2`, `ISO_22301` (7) | `src/utils/frameworkVisibility.ts:1-8` |
| Provisioning strings | `ISO27001_2022`, `MASTRM_2021`, `SOC2_TYPE2` | `TenantProvisioningWizardModal.tsx:79` |

`isFrameworkSelected` (`frameworkVisibility.ts:466-489`) resolves these by **substring matching** (`f.includes('27001')`), and when the array is empty it **enables ISO 27001 by default** (`:472-475`). That is why today's gating is unpredictable and why one tenant appears to have SOC 2 while its stored code is `SOC2_TYPE2`.

**Proposal (no new registry):** add a `framework_key` alias column to the catalog record (or a single `FRAMEWORK_ALIASES` map in the same file) so every vocabulary resolves through the master catalog. `SupportedFrameworkKey` is then derived, never hand-maintained. Decision **C-1**.

---

## 4. Selection model

### 4.1 Customer-visible statuses

| Status | Meaning | Who sets it |
|---|---|---|
| `RECOMMENDED` | Suggested by SKANDA with a stated reason | system |
| `SELECTED_PENDING_ACTIVATION` | Customer confirmed; no work generated yet | customer (permitted role) |
| `ACTIVE` | Acting framework for this tenant; activities and scope exist | system after activation approval |
| `DEFERRED` | "Not now" — remains visible, generates nothing | customer |
| `REJECTED` | Declined, with optional reason; not recommended again without new evidence | customer |
| `DEACTIVATED` | Was active; activates nothing new; all history preserved | authorised user, with reason |
| `UNAVAILABLE` | Not in the tenant's entitlement | system (entitlement) |

Selection never equals activation: `SELECTED_PENDING_ACTIVATION` produces **no tasks, no scope changes, no audit programme**. This is the brief's "do not activate frameworks automatically".

### 4.2 Classification shown to the customer

Every framework displays its class from existing master data, in plain English:

| Class | Plain label | Example |
|---|---|---|
| Certification standard | "You can be certified against this" | ISO 27001, ISO 27701, ISO 42001, ISO 22301, SOC 2 (attestation, not certification — worded precisely) |
| Regulation | "The law requires this where it applies to you" | GDPR, DPDP, HIPAA, DORA, NIS2, MAS TRM/Notice 655 |
| Voluntary framework | "Good practice, no certificate" | NIST CSF, CIS v8, COBIT, ISO 31000, NIST AI RMF |

SOC 2 is an **attestation**, not a certification; the UI must say so (existing `bindingNature`/`frameworkType` data supports this without new content).

### 4.3 Recommendation reasons (explainable, deterministic)

Each recommendation cites the discovery answers that produced it:

> **ISO/IEC 27701:2019 — recommended**
> Because you said you process personal data of EU residents and you already selected ISO/IEC 27001. 27701 extends the ISMS you are building rather than duplicating it.
> Not recommended for: organisations with no personal data in scope.

Rules: at most 3 recommendations, each with a reason and an explicit "not recommended because" line where relevant; a framework the customer rejected is not re-recommended unless a discovery answer changes (then it returns marked "reconsidered — your answers changed"); no recommendation implies certification.

---

## 5. Selection UX (Stage 8)

```
Choose the standards you want to work on          Step 8 of 20
────────────────────────────────────────────────────────────────
Search  [                         ]      Show: All · Certified · Law · Good practice

┌────────────────────────────────────────────────────────────┐
│ ISO/IEC 27001:2022            Recommended · Certificate     │
│ Information security management system                      │
│ Why: you hold customer data and buyers ask for security     │
│ proof. Most common starting point.                          │
│ Best for: SaaS, services, any company handling client data  │
│ [ Select ]  [ Tell me more ]  [ Not for us ]                │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│ DPDP Act 2023                 Law · India                   │
│ Applies if you handle personal data of people in India.     │
│ We cannot tell from your answers whether it applies.        │
│ [ Select ]  [ Why might this apply? ]  [ Not sure yet ]     │
└────────────────────────────────────────────────────────────┘

Selected: 2 · Your plan allows 3 · [ Continue to activation ]
```

"Not sure yet" is a first-class answer (deferred), never a silent "no". A plan limit is stated before the click, not after a rejected save.

---

## 6. Gaps to close

| ID | Gap | Severity | Fix in |
|---|---|---|---|
| S-01 | No customer-facing selection step; selection exists only in the platform provisioning wizard | High | Phase 1 |
| S-02 | No persisted selection or activation record; `selected_frameworks` is a JSON blob with no owner, date, scope or status | **Critical** | Phase 1 (schema, approval C-2) |
| S-03 | Activation returns fabricated counts and a hard-coded readiness score | **Critical (truthfulness)** | Phase 1 |
| S-04 | Three framework vocabularies resolved by substring matching | High | Phase 1 (C-1) |
| S-05 | Empty selection silently means "ISO 27001 active" | High | Phase 1 |
| S-06 | New tenants appear to run ISO 27001 + MAS TRM + SOC 2 by default (`identityGatewayService.ts:1243-1245`) | **Critical (truthfulness)** | Phase 1 |
| S-07 | No recommendation service with explainable reasons | Medium | Phase 2 |
| S-08 | No rejection/deferral memory; the same suggestion repeats | Medium | Phase 2 |
| S-09 | No deactivation path with history preservation | High | Phase 2 |
| S-10 | Framework class (certification / law / voluntary) is in data but not surfaced to customers | Medium | Phase 2 |

## 7. Decisions needed

- **C-1** — unify framework keys behind the master catalog (one alias map).
- **C-2** — introduce `tenant_framework_selection` and `tenant_framework_activation` tables (schema approval).
- **C-3** — remove the fabricated activation response fields and the three-framework default before any customer-facing release.
