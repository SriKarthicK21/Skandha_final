# PHASE 0.1 — PRODUCT CLAIMS RECONCILIATION & CHANGE REQUEST REGISTER

- **Programme:** Enterprise Regulatory Compliance Framework Engine — Phase 0.1
- **Primary Findings Addressed:** `CF-F-01`, `CF-F-04`, `CF-F-05`
- **Boundary Rule Applied:** Other-owner files (`Landing Page`, `EntitlementPort.ts`, `Onboarding`, `AI Copilot`, `src/data/iso*`) were **NOT modified**; formal **Change Requests** are issued below alongside the backend authoritative source of truth.

---

## 1. Backend Authoritative Public Snapshot

All public surfaces should consume `GET /api/v1/frameworks/registry/public-snapshot` (backed by `AuthoritativeFrameworkRegistry.exportPublicStatusManifest()`):

| Framework | Derived `publicStatus` | Allowed Public / UI Language | Prohibited Claims |
|---|---|---|---|
| `HIPAA_SECURITY_PRIVACY` | `IN_DEVELOPMENT` | `"Planned / In Development — Official eCFR ingestion & assurance verification pending."` | `"Active"`, `"Ready"`, `"Continuously Assured"`, `"92.6% Evidence Coverage"` |
| `NIST_SP_800_53_R5` | `IN_DEVELOPMENT` | `"Planned / In Development — Official NIST OSCAL Rev. 5 baseline ingestion pending."` | `"Active"`, `"Ready"`, `"88% Evidence Coverage"`, `"LEVEL_5_CONTINUOUSLY_ASSURED"` |
| `PCI_DSS_V4_0_1` | `BLOCKED` | `"Blocked — Pending PCI SSC commercial licence or authorized source workflow."` | `"Active"`, `"Production Verified"`, `"Ready"`, `"94.8% Evidence Coverage"` |
| `CIS_CONTROLS_V8` (v8.1) | `BLOCKED` | `"Blocked — Pending commercial CIS Controls licence clearance for SaaS use."` | `"Active"`, `"Ready"`, `"91.5% Evidence Coverage"` |

---

## 2. Issued Change Requests to Other-Owner Consumers (Unmodified in Phase 0.1)

| CR ID | Target Surface / File(s) | Requested Alignment | Urgency |
|---|---|---|---|
| `CR-P01-LANDING-01` | Landing Page / Stage 1.5 / Stage 2 claims manifest (`src/components/landing/*`, `scripts/scanProductClaims.cjs`) | Consume `GET /api/v1/frameworks/registry/public-snapshot` (or build-time manifest generated from `AuthoritativeFrameworkRegistry`) so HIPAA/NIST render as `In Development` and PCI/CIS render as `Blocked / Licence Pending` rather than live/active. | P1 — Before public marketing deployment |
| `CR-P01-PRICING-01` | `server/services/onboarding/EntitlementPort.ts` (line 20 & lines 83–85) | Keep commercial tier checks (`PRO_FRAMEWORKS` / `ENTERPRISE`), **and** intersect results with `AuthoritativeFrameworkRegistry.getEntry(framework)?.releaseLifecycle === 'PRODUCTION_AVAILABLE'` (or document clearly that tier entitlement does not override `FRAMEWORK_NOT_RELEASED` / `BLOCKED_ON_LICENSED_SOURCE`, which backend routes already enforce with HTTP `403`). | P1 — Prevents selling unreleased SKUs |
| `CR-P01-ONBOARD-01` | Onboarding questionnaire & pack recommendations (`src/data/` onboarding packs, `server/services/onboarding/`) | Filter out `BLOCKED` and `IN_DEVELOPMENT` frameworks from automated activation wizards until `derivePublicStatus === 'AVAILABLE'`; show transparent roadmap status when selected. | P1 — Prevents broken tenant onboarding |
| `CR-P01-COPILOT-01` | Platform AI Copilot & Policy Generation prompts | Honor `assertLicencePermitsAction(code, 'AI_RETRIEVAL')` and `TruthfulProviderReadiness.assertLiveExecutionPermitted(...)` across any non-FrameworkFactory AI routes; block PII/PHI/PAN retrieval per `RegulatedDataScreener`. | P0/P1 — Licence & Privacy |
| `CR-P01-ISO-LEGAL-01` | `src/data/iso27001_2022_masterControls.ts`, `iso27701MasterData.ts`, `iso42001MasterData.ts` | Legal review & licence confirmation of existing ISO taxonomy/summary text counts (`104`, `51`, `65`) under Legal Gate; out of Phase 0.1 write scope. | P2 — Legal Governance |

---

## 3. EntitlementPort Technical Separation Verified

Tests in `phase-0-1-remediation.test.ts` confirm that even when a caller holds an `ENTERPRISE` subscription tier or submits `{ tenantTier: 'ENTERPRISE' }`, `POST /api/v1/frameworks/:id/assess` returns HTTP `403` for `PCI_DSS_V4_0_1`, `CIS_CONTROLS_V8`, `HIPAA_SECURITY_PRIVACY`, and `NIST_SP_800_53_R5`. Pricing entitlements cannot bypass `AuthoritativeFrameworkRegistry`.
