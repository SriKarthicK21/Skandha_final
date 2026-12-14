# SKANDA UCME: GUIDED ONBOARDING & ORCHESTRATION UX SPECIFICATION
## Step-Based Journey, Design System Tokens, Heuristics & Accessibility (WCAG 2.2 AA)

**Document Reference:** `SKD-UCME-1E-UX-001`  
**Classification:** RESTRICTED — ENTERPRISE UX & PRODUCT DESIGN  
**Program:** SKANDA Unified Control Mapping Engine (UCME) — Phase 1  
**Sub-Stage:** `[UCME-1E.0]` (UX Architecture & Readiness Gate)  
**Version:** 1.0.0  
**Date:** 2026-11-18  
**Author:** Chief Product Architect, Principal UX Architect, Accessibility Specialist  
**Status:** **APPROVED FOR SUB-STAGE GATE REVIEW**  

---

### 1. UX Mission & Design Principles

The onboarding experience must never feel like filling out a compliance questionnaire or administering a database. It is engineered as a **premium, step-based executive console** that guides the user through complex regulatory decisions with clarity, reassurance, and continuous feedback.

#### Design Principles:
1. **Never One Giant Form:** Work is segmented into focused, manageable steps with clear progress tracking and optimistic autosaving.
2. **Progressive Disclosure:** Advanced technical configurations and regulatory crosswalks are tucked behind expandable drawers; primary views stay clean.
3. **No Dead Ends:** Every screen features explicit empty states, error states with recovery paths, and informative "Not Yet Available" banners for future capabilities.
4. **Honest Usability Disclosure:** Usability is certified strictly via heuristic evaluation in this stage. The specification explicitly records that live customer user testing has not yet taken place.

---

### 2. Step-Based Journey Map & Wireframe Architecture

```
+-------------------------------------------------------------------------------------------------------+
|  [Header: Skanda Enterprise GRC Console]               [Tenant: Acme Cloud] [User: CISO] [Save & Exit] |
+-------------------------------------------------------------------------------------------------------+
|  Step Indicator:                                                                                      |
|  (1) Profile --> (2) Frameworks --> (3) Scope --> (4) Assess --> (5) Gaps --> (6) Roadmap --> (7) Desk  |
|  [========================== 45% Completed ==========================                               ]  |
+-------------------------------------------------------------------------------------------------------+
|  Main Stage Container:                                                                                |
|                                                                                                       |
|  +---------------------------------------------------+  +-------------------------------------------+ |
|  | Active Stage Content:                             |  | Contextual Guidance Panel:                | |
|  | - Clear Title & Intent                            |  | - Why this matters                        | |
|  | - Plain-language business questions               |  | - Regulatory citation & rationale         | |
|  | - Multi-format input controls                     |  | - Required evidence & format              | |
|  | - Optimistic autosave indicator                   |  | - What happens downstream                 | |
|  +---------------------------------------------------+  +-------------------------------------------+ |
|                                                                                                       |
|  [< Previous Step]                                                    [Save Draft] [Next Step >]      |
+-------------------------------------------------------------------------------------------------------+
```

---

### 3. Responsive Layout Specifications

| Device Breakpoint | Target Viewport Width | Navigation & Sidebar Behavior | Content Grid Structure | Touch & Click Target Size |
| :--- | :---: | :--- | :--- | :---: |
| **Desktop / Widescreen** | `1440px` and above | Fixed left navigation; full horizontal step indicator | Two-column: 65% form / 35% contextual guidance drawer | Min $32 \times 32\text{px}$ |
| **Laptop / Tablet Landscape**| `1024px` to `1439px` | Collapsible sidebar; compact step pill indicator | Two-column with collapsible right drawer | Min $40 \times 40\text{px}$ |
| **Tablet Portrait** | `768px` to `1023px` | Hidden drawer menu; compact step counter ("Step 3 of 7") | Single column; guidance accessible via floating info button | Min $44 \times 44\text{px}$ |
| **Mobile** | `375px` to `767px` | Bottom navigation bar; progress percentage bar | Single column stacked; full-screen modal sheets for help | Min $48 \times 48\text{px}$ |

---

### 4. Accessibility Mandates (WCAG 2.2 AA Compliance)

1. **Contrast Parity:** All text and interactive controls maintain a contrast ratio of $\ge 4.5:1$ against backgrounds in both Light and Dark themes (evaluated via automated tooling and manual inspection).
2. **Keyboard Operability:** The entire onboarding flow is operable via keyboard alone (`Tab`, `Shift+Tab`, `Space`, `Enter`, `Esc`). Modal dialogues enforce strict focus trapping.
3. **Screen Reader Accessibility:** All custom form controls, progress bars, and tabs carry appropriate ARIA attributes (`aria-current="step"`, `aria-live="polite"`, `role="progressbar"`).
4. **Reduced Motion:** If `prefers-reduced-motion` is detected, all transitions, spinners, and accordion animations are disabled immediately.

---

### 5. Internationalization (i18n) Readiness Protocol

- **Zero Hardcoded Text:** All user-facing strings are externalized into JSON namespace bundles (`src/locales/en-US/onboarding.json`).
- **Locale-Aware Formatting:** Dates, numbers, currency, and plurals use native `Intl` formatters (`Intl.DateTimeFormat`, `Intl.NumberFormat`, `Intl.PluralRules`).
- **Layout Tolerance:** Layouts allow at least 35% text expansion for German (`de-DE`) and Japanese (`ja-JP`).
- **Pseudo-Locale Verification:** Verified via automated pseudo-localization test (`qps-ploc`) asserting that zero strings remain unextracted.
