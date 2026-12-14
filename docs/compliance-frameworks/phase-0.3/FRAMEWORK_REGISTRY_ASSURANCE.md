# PHASE 0.3 — FRAMEWORK REGISTRY & LICENSING ASSURANCE (§8)

- **Registry Source of Truth:** [AuthoritativeFrameworkRegistry.ts](file:///c:/Users/karthikeyan.j/Downloads/Skandha/scratch/cf-phase-0-2-integration/server/services/regulatory/AuthoritativeFrameworkRegistry.ts)
- **Verification Method:** Independent source review + HTTP contract execution (`phase-0-2-foundation.test.ts` on `Node v22.23.5` & `v26.13.0`)

---

## 1. Authoritative Derived State Verification (All 4 Target Frameworks)

| Framework ID / Code | Derived `publicStatus` | `releaseLifecycle` | `licenceStatus` | `assuranceLevel` | Backend Enforcement Verified |
|---|---|---|---|---|---|
| `HIPAA_SECURITY_PRIVACY` | **`IN_DEVELOPMENT`** | `CONTENT_INGESTION_PENDING` | `LEGAL_REVIEW_REQUIRED` | `LEVEL_0_CATALOG_ONLY` | New activations blocked `403` (`FRAMEWORK_NOT_RELEASED`); recorded pre-existing activations flagged `200` (`§7.5`). |
| `NIST_SP_800_53_R5` | **`IN_DEVELOPMENT`** | `CONTENT_INGESTION_PENDING` | `LEGAL_REVIEW_REQUIRED` | `LEVEL_0_CATALOG_ONLY` | New activations blocked `403`; zero unearned assurance/hash claims. |
| `PCI_DSS_V4_0_1` *(+ `PCI_DSS_V4_0` alias)* | **`BLOCKED`** | `BLOCKED` | `BLOCKED_ON_LICENSED_SOURCE` | `LEVEL_0_CATALOG_ONLY` | Blocked `403` on import, requirements (`v1` & `grcCore`), AI copilot retrieval, & new assessment/activation; bundled text stripped. |
| `CIS_CONTROLS_V8` *(+ `CIS_V8` alias)* | **`BLOCKED`** | `BLOCKED` | `BLOCKED_ON_LICENSED_SOURCE` | `LEVEL_0_CATALOG_ONLY` | Blocked `403` on import, requirements, AI copilot, & new assessment/activation. |

---

## 2. Guarantees Verified vs Known Cross-Surface Gaps

| Requirement | Verified Status | Evidence / Open Action |
|---|---|---|
| Blocked frameworks cannot be newly activated | **VERIFIED_BY_EXECUTION** | `POST /api/v1/frameworks/:id/assess` -> `403` |
| Subscription entitlements cannot override restrictions | **VERIFIED_BY_EXECUTION** | Passing `{ tenantTier: 'ENTERPRISE' }` returns `403`; `EntitlementPort` CR `CR-P01-PRICING-01` logged |
| Existing customer records preserved | **VERIFIED_BY_EXECUTION** | `registerRecordedExistingActivation('tenant-p02-existing', 'HIPAA_SECURITY_PRIVACY')` -> `200` + `existingActivationFlagged: true` |
| Framework status is server-authoritative | **VERIFIED_BY_EXECUTION** | `derivePublicStatus()` + `assertNoFalseStaticDeclarations()` |
| UI / Marketing status matches backend status | **PARTIALLY_CONTRADICTED (Non-Owned Files)** | `Landing` (`landingContent.ts`), `Support_Matrix.md`, Stage 1.5 claims review, & `FrameworkFactoryWorkspace.tsx:77` await `CR-P01-LANDING-01` & marketplace UI wiring |
| AI Copilot cannot retrieve restricted content | **VERIFIED_BY_EXECUTION** | `POST /api/v1/frameworks/ai-copilot` with `CIS_CONTROLS_V8` / `PCI_DSS_V4_0_1` -> `403` |
| Five content author/source types separated cleanly | **VERIFIED_BY_INSPECTION** | `REGULATORY_TEXT` vs `SKANDA_AUTHORED_GUIDANCE` vs `CUSTOMER_SUPPLIED` vs `OFFICIAL_STANDARD` vs `SKANDA_RECOMMENDATION` |
