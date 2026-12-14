# SKANDA ENTERPRISE GRC — FRAMEWORK REGISTRY & PRODUCT CAPABILITY INTEGRATION

**Document ID:** `SKD-CF-P04-008`  
**Workstream:** Phase 0.4 Backend Capability Endpoint & Accessible UI Integration  
**Ladder Step:** `APPLIED_IN_INTEGRATION_WORKTREE` (`scratch/cf-phase-0-2-integration/`)

---

## 1. Authoritative Capability Architecture (`AuthoritativeFrameworkRegistry`)

`server/services/regulatory/AuthoritativeFrameworkRegistry.ts:556-675` now provides `exportCapabilityManifest(options?)`, computing derived per-framework availability and capability states from the authoritative registry combined with catalog entries:

- **`publicStatus` (`DerivedPublicStatus`):** Strictly derived (`AVAILABLE`, `IN_DEVELOPMENT`, `BLOCKED`, `PLANNED`). `AVAILABLE_FOR_PREVIEW` is suppressed by default (`allowPreview: false`, `previewEnabledByPolicy: false` per `CF-DEC-03` default).
- **`capabilities` dimensions:**
  - `availability`: mirrors `publicStatus`
  - `contentAvailable`: `capabilityFlags.contentAvailable` (`false` for catalog-only / uningested standards)
  - `implementationComplete`: `capabilityFlags.fullyImplemented`
  - `licensingAuthorized`: `true` solely for `PUBLIC_DOMAIN_VERIFIED`, `OPEN_LICENSE_VERIFIED`, `LICENSE_ACQUIRED`, or `CUSTOMER_SUPPLIED_AUTHORIZED_SOURCE`
  - `assessmentAvailable`: `capabilityFlags.assessmentSupported && pubStatus === 'AVAILABLE'`
  - `releaseAuthorized`: `RELEASE_APPROVED` or `PRODUCTION_AVAILABLE`
  - `previewPermitted`: `allowPreview && previewPermittedByOwner && pubStatus !== 'BLOCKED'` (`false` by default)
- **`tenantEntitlement`:** Deferred cleanly to the Entitlement Owner via injected `entitlementReader` defaulting to `{ entitled: false, tier: 'UNRESOLVED', source: 'DEFERRED_TO_ENTITLEMENT_OWNER' }` without touching untracked `EntitlementPort.ts` or triggering filesystem side effects in `BillingEntitlementsService.ts`.

---

## 2. Backend API Wiring (`server/frameworkFactoryRoutes.ts`)

1. **`GET /api/v1/frameworks/capabilities`:** Returns full derived capability manifest across all registered + catalog frameworks (`previewEnabledByPolicy: false`, `sourceOfTruth: 'AuthoritativeFrameworkRegistry'`).
2. **`GET /api/v1/frameworks/:id/capability`:** Returns single-framework capability state by `frameworkCode` or `frameworkId` (`404` when absent).
3. **Existing Route Guards Retained (`UNIT-04`):** `POST /import`, `POST /ai-copilot`, `GET /:id/requirements`, `GET /:id/assurance`, `POST /:id/assess` continue enforcing fail-closed `403` licence/release blocks on new activations while flagging pre-existing activations (`CF-DEC-02`).

---

## 3. UI Truthfulness, Bypass Removal & Accessibility (`WCAG 2.2 AA`)

- **`src/components/framework-factory/FrameworkFactoryWorkspace.tsx`:**
  - Fetches `/api/v1/frameworks/capabilities` and injects `capabilitiesByCode` into `FrameworkMarketplaceView`.
  - Replaced misleading `"PROD HARDENED"` workspace badge with **`"CAPABILITY GOVERNED"`**.
  - Removed `'PCI_DSS_V4_0_1'` from `reuseMetrics` simulated telemetry chart.
  - Guards `onSubmitJob` (Ingestion) and `onQueryCopilot` (AI Copilot) client-side against `capabilities.licensingAuthorized === false` or `publicStatus === 'BLOCKED'` prior to delegating to engine.
- **`src/components/framework-factory/FrameworkMarketplaceView.tsx`:**
  - Renders accessible, high-contrast status pills: **`BLOCKED — LICENCE REQUIRED`** (`rose`), **`IN DEVELOPMENT`** (`amber`), **`PRODUCTION AVAILABLE`** (`emerald`) with `role="status"` and descriptive `aria-label`.
  - Eliminated false pulsing green `animate-pulse` dot and `AVAILABLE_FOR_PREVIEW`.
  - Renders native `disabled={isBlocked}`, `aria-disabled={isBlocked}`, **`Licence Blocked`** CTA and explicit `focus:outline-none focus:ring-2` focus indicators.
  - **SSR Verification:** Proven via `react-dom/server` `renderToStaticMarkup` in `tests/compliance-frameworks/phase-0-4-capability-and-gates.test.ts` (`EXIT=0`). **Limitation:** Automated DOM contrast/tree runner (`axe-core`) is absent from `package.json` (`hasAxe: false`; zero new dependencies permitted).

---

## 4. Cross-Programme Change Requests (Unmodified Other-Owner Files)

- `src/components/landing/landingContent.ts` -> **CHANGE_REQUEST_ONLY** (sync landing framework pills to derived `/api/v1/frameworks/capabilities` states under `CF-DEC-10`).
- `SKANDA_Framework_Support_Matrix.md` -> **CHANGE_REQUEST_ONLY** (sync ladder cells to `AuthoritativeFrameworkRegistry` under `CF-DEC-10`).
