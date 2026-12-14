# SKANDA NAVIGATOR: USER EXPERIENCE (UX) & ACCESSIBILITY SPECIFICATION
## Experience Modes, Tour Engine Interaction Patterns, Responsive Layouts & WCAG 2.2 AA — Phase NAV-0

---

### 1. User Experience Modes & Presentation Density

Navigator introduces three distinct user experience modes configured per user with a tenant-wide default set by the tenant administrator:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        EXPERIENCE MODES TAXONOMY                       │
│                                                                        │
│   ┌─────────────────────┐  ┌─────────────────────┐  ┌───────────────┐  │
│   │     GUIDED MODE     │  │  PROFESSIONAL MODE  │  │CONSULTANT MODE│  │
│   │ "Guide me step by   │  │ "I am experienced   │  │"Implementing  │  │
│   │  step"              │  │  with GRC"          │  │ for clients"  │  │
│   ├─────────────────────┤  ├─────────────────────┤  ├───────────────┤  │
│   │ - Auto-tour prompts │  │ - Dense UI tables   │  │ - Portfolio   │  │
│   │ - Persistent drawer │  │ - On-demand help (?)│  │   selector    │  │
│   │ - Step checklists   │  │ - Minimized banners │  │ - Multi-client│  │
│   │ - Explanatory cards │  │ - Direct navigation │  │   density     │  │
│   └─────────────────────┘  └─────────────────────┘  └───────────────┘  │
│                                                                        │
│   *CRITICAL RULE: Experience Mode changes presentation density only.   │
│    Zero security permissions or compliance gates are altered.          │
└────────────────────────────────────────────────────────────────────────┘
```

#### 1.1 Guided Mode ("Guide me step by step")
- **Target Audience:** Non-technical compliance officers, department managers, first-time audit coordinators.
- **UI Behavior:**
  - Onboarding and workflow pages open with contextual guidance drawer expanded.
  - Interactive walkthroughs auto-suggest on initial visit to each module.
  - Form inputs feature inline explanations ("Why this matters", "Example input").
  - Persistent "Next Best Action" banner pinned to top of screen.

#### 1.2 Professional Mode ("I am experienced with GRC")
- **Target Audience:** Certified lead auditors, CISO staff, seasoned security engineers.
- **UI Behavior:**
  - Compact tables with maximum data density.
  - Guidance drawer collapsed by default; accessible via hotkey (`?` or `Cmd/Ctrl + /`).
  - Next Best Action minimized to a status pill in the top header.
  - Zero intrusive popups or auto-launching tours.

#### 1.3 Consultant Mode ("Implementing compliance for clients")
- **Target Audience:** External GRC consultants and compliance advisors.
- **UI Behavior:**
  - Displays multi-tenant portfolio switcher (when authorized).
  - Displays comparative implementation progress across client workspaces.
  - *Strict Security Boundary:* Conveys zero cross-tenant access without an explicit client delegation grant (NAV-C).

---

### 2. Product Tour Engine Architecture

- **Semantic Target Identification:** Tours bind to DOM elements strictly via semantic data attributes (`data-tour="<identifier>"`), **never via fragile CSS class selectors**.
- **Static Registry Verification:** Every `semantic_target_id` is registered in `src/types/tourRegistry.ts`. CI tests verify that all tour targets exist in rendered component trees.
- **Resilient Fallback Handling:** If a targeted DOM element is not rendered (e.g. Due to responsive layout or missing role permissions):
  - Tour engine skips the step with a telemetry warning (`TOUR_STEP_TARGET_NOT_FOUND`).
  - Displays a centered fallback modal rather than a broken or off-screen highlight overlay.
- **Keyboard Navigation:**
  - `ArrowRight` / `Enter`: Advance to next step.
  - `ArrowLeft`: Return to previous step.
  - `Escape`: Exit / dismiss tour (prompts for confirmation).
  - `Tab` / `Shift + Tab`: Trapped strictly within the active tour popover.

---

### 3. Contextual Guidance Drawer Layout

```
┌───────────────────────────────────────────────────────────┐
│ Contextual Guidance: Risk Register              [X Close] │
├───────────────────────────────────────────────────────────┤
│ 💡 WHAT IS THIS?                                          │
│ The Risk Register maintains an authoritative inventory of │
│ information security risks evaluated against the Board    │
│ Risk Appetite ceiling.                                    │
│                                                           │
│ 🎯 WHY IT MATTERS (ISO 27001 Clause 6.1.2)                 │
│ External auditors require documented risk assessments     │
│ demonstrating repeatable likelihood and impact scoring.   │
│                                                           │
│ 📋 REQUIRED INPUTS TO PROCEED                             │
│ • Asset identification (Hardware, Software, Data)         │
│ • Threat and vulnerability pairing                        │
│ • Inherent likelihood (1-5) and impact (1-5)              │
│                                                           │
│ ⚙️ HOW TO COMPLETE THIS STEP                              │
│ 1. Click "Add Risk Item" in the top action bar.           │
│ 2. Select the affected asset from your asset inventory.   │
│ 3. Assign an owner and target remediation date.           │
│                                                           │
│ 🚀 WHAT HAPPENS NEXT?                                     │
│ Identified risks automatically propagate to the Unified   │
│ Control Mapping Engine to determine mitigating controls.  │
│                                                           │
│ 💬 NEED ASSISTANCE?                                       │
│ [Ask AI Guidance Assistant (Mode P)]                      │
└───────────────────────────────────────────────────────────┘
```

---

### 4. Responsive Design & Layout Assertions

Navigator interfaces are engineered and verified across three canonical viewport widths:
1. **Desktop ($1920 \times 1080$ and $1440 \times 900$):** Three-column layout; guidance drawer docks permanently on right edge ($380\text{px}$).
2. **Tablet ($1024 \times 768$ and $834 \times 1112$):** Two-column layout; guidance drawer slides out as an overlay.
3. **Mobile ($390 \times 844$ and $360 \times 800$):** Single-column layout; tours transform into full-screen bottom sheets; zero horizontal scroll (`overflow-x: hidden`).

---

### 5. WCAG 2.2 AA Accessibility Compliance

- **Color Contrast:** All text meets minimum contrast ratio of $4.5:1$ against backgrounds; large headers meet $3:1$.
- **Focus Management:** Active tour step moves keyboard focus to the tour popover; closing the tour returns focus to the initiating button.
- **Screen Reader Support:** Tour popovers announce via `aria-live="polite"` and `role="dialog"` with `aria-labelledby` and `aria-describedby`.
- **Reduced Motion:** When user prefers reduced motion (`prefers-reduced-motion: reduce`), slide transitions and pulse highlights are disabled in favor of instantaneous opacity toggles.
