# SKANDA ENTERPRISE PRODUCT ASSURANCE — UI / UX & Accessibility Assessment (Phase 7)

| Control Field | Value |
|---|---|
| **Document ID** | `SKANDA-AIA-P7-UI` |
| **Programme ID** | `SKANDA-AI-ASSURANCE-001` (`directive v2.0`, §12) |
| **Execution Artifact** | [p7_ui_results.json](file:///C:/Users/karthikeyan.j/Downloads/Skandha/docs/assurance/ai-guardian-iso42001/runs/p7-ui/p7_ui_results.json) |
| **Method** | React SSR (`renderToStaticMarkup`) in `JSDOM` + Static TSX Accessibility / API-Wiring Audit *(Playwright visual viewport screenshots: `NOT_TESTED`)* |
| **Date (IST)** | `2026-12-02T17:16:00+05:30` |

> **Label Legend:** **`[FACT]`** Verified by SSR execution / code inspection | **`[NOT_TESTED]`** No live browser screenshot sweep executed | **`[REQUIRES_HUMAN_CONFIRMATION]`** Subjective UX evaluation.

---

## 1. Functional UI Wiring & SSR Verification (`[FACT]`)

| Component | Lines | SSR Execution Verdict (`p7_ui_results.json`) | Live Backend API Calls | Critical UX / Trust Finding (`[FACT]`) |
|---|---|---|---|---|
| `FEATGenAIRiskSentinel.tsx` | `948` | **`RENDERED_SSR_CLEAN`** (`939` chars default -> `16,841` chars with `skanda_demo_tools=true`) | **`false`** (`0`) | Upgrades `AIG-FND-015` to **`VERIFIED_DEMO_GATED_IN_SSR`**: default render explicitly shows a non-available notice; demo rows only expand under `skanda_demo_tools=true`. |
| `ISO42001EnterpriseHub.tsx` | `994` | **`RENDERED_SSR_CLEAN`** (`40,507` chars) | **`false`** (`0`) | Mounted as sole ISO/IEC 42001 entry point (`ComplianceWorkspace.tsx:510`). **`containsFakeGradeAPlus: true` (`'Grade A+'`)** and **`containsHardcodedScore: true` (`92.4`)** on zero real customer data. Uses un-tenant-keyed `localStorage`. |
| `ISO42001SoAGenerator.tsx` | `1,295` | Static audit | **`false`** (`0`) | Defaults all `38/38` Annex A controls `'Implemented'` (`ExtendedMasterData`) vs backend `'Not Started'`. |
| `AISIAAssessmentWizard.tsx` | `2,010` | Static audit | **`false`** (`0`) | Saves AI-SIAs to un-tenant-keyed `localStorage` (`iso42001Service`), bypassing backend `/ai-sia`. |
| `ThirdPartyAISupplierDueDiligence.tsx` | `733` | Static audit | **`false`** (`0`) | Persists supplier due diligence purely in un-tenant-keyed `localStorage`. |
| **Orphaned Modules (`4`)**: `ISO42001DashboardModule`, `WorkbenchModule`, `ScopingModule`, `ReportingModule` | `488` / `772` / `550` / `217` | Static audit | **`false`** (`0`) | Unmounted by `ComplianceWorkspace.tsx:510`; zero live API integration. |

**Critical Aggregate Finding:** **`0 / 9`** AI Guardian & ISO/IEC 42001 frontend React modules issue any live fetch to `/api/v1/ai-guardian/*` or `/api/v1/iso42001/*`.

---

## 2. WCAG 2.2 AA & Keyboard Accessibility Audit (`[FACT]`)

| File | `<div onClick>` Without `onKeyDown` / `role` | `aria-*` / `role` / `sr-only` Present | Tailwind Responsive Breakpoints (`sm/md/lg/xl`) | Accessibility Risk |
|---|---|---|---|---|
| `FEATGenAIRiskSentinel.tsx` | `0` | **`false`** | `true` | Missing ARIA landmarks/labels on status metrics |
| `ISO42001EnterpriseHub.tsx` | **`1`** | `true` | `true` | Interactive `<div>` lacks keyboard handler/role (WCAG 2.1.1 Keyboard fail) |
| `ISO42001SoAGenerator.tsx` | `0` | **`false`** | `true` | Complex 38-control matrix lacks explicit ARIA table/filter labelling |
| `AISIAAssessmentWizard.tsx` | **`2`** | **`false`** | `true` | `2` clickable `<div>` elements inaccessible via keyboard navigation |
| `ThirdPartyAISupplierDueDiligence.tsx` | **`1`** | **`false`** | `true` | Interactive `<div>` lacks keyboard accessibility |
| `ISO42001DashboardModule.tsx` | **`1`** | **`false`** | `true` | Orphaned module clickable `<div>` violation |
| `Workbench`/`Scoping`/`Reporting` | `0` | **`false`** | `true` | Zero ARIA roles/labels across all 3 orphaned modules |

---

## 3. Explicit Coverage Disclaimers & Subjective Review Notes

- **Multi-Viewport Visual & Computed-Contrast Checks (`NOT_TESTED`):** Playwright is absent (`PRQ`/Phase 0 discovery), and sandbox loopback limits block launching a browser against local Vite dev servers. Pixel overflow, real light/dark computed contrast ratios across `1280×800` / `768×1024` / `390×844`, and focus-ring visibility remain **`NOT_TESTED`**.
- **Subjective Cognitive Load & Workflow Clarity (`REQUIRES_HUMAN_CONFIRMATION`):** Consolidating 2,010-line wizards and eliminating split-brain UI trees (`ISO42001EnterpriseHub` vs 4 orphaned `ISO42001*Module` files) requires human product design review once backend persistence is wired.
