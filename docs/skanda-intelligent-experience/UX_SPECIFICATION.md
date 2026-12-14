# SKANDA GUIDED GRC EXPERIENCE (AGX) — User Experience & Interface Specification

| Field | Value |
|---|---|
| Document ID | `AGX-0-UX-001` |
| Title | UX Design Patterns, Dual-Terminology UI Components & Policy Drafting Wizard |
| Phase | `[AGX-0]` Design Gate |
| Status | Approved UX Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 9 |

---

## 1. Executive Summary & Design Principles

The Skanda Guided GRC Experience interfaces with two radically different user archetypes:
1. **The Non-Specialist Founder / Operator:** Easily overwhelmed by audit jargon; requires outcome-oriented, plain-language guidance with zero condescension.
2. **The Experienced GRC Lead / Auditor:** Demands uncompromising precision, standards clause mapping, and fast, dense, keyboard-friendly data tables.

### The Three Core UX Pillars
* **Understand Me:** Present questions framed around business reality, not regulatory abstract clauses. Respect uncertain declarations (`UNKNOWN`) without penalizing the user.
* **Guide Me:** Seamless dual-terminology annotations. The user never has to leave the screen to Google what a compliance term means.
* **Manage It for Me:** Automate the repetitive mechanics of compiling policies, formatting markdown, and calculating digests, while keeping consequential approval acts explicitly in human hands.

---

## 2. Dual-Terminology Component Patterns

### 2.1 Component 1: The Bilingual Header Badge (`<DualTermBadge />`)
Used in task lists, roadmap nodes, and document cards.

```
+----------------------------------------------------------------------------------+
|  The checklist of security controls that apply to us                             |
|  [Normative Term: Statement of Applicability (SoA) - ISO 27001 Cl. 6.1.3] (i)    |
+----------------------------------------------------------------------------------+
```
* **Visual Styling:** Primary text rendered in bold font-weight. Normative subtitle rendered in secondary muted text (`text-slate-500` / `dark:text-slate-400`) enclosed in subtle pill or parentheses.
* **Interactive Behavior:** Tapping the `(i)` info icon triggers an inline drawer or popover containing the full `shortDefinition` and official framework reference.

### 2.2 Component 2: Inline Dotted Annotation (`<DualTermInline />`)
Used within body text and policy guidance notes.
```html
<p>
  Before scheduling your 
  <span class="border-b-2 border-dotted border-indigo-400 cursor-help" 
        tabindex="0" 
        aria-describedby="tooltip-internal-audit">
    independent self-check
  </span>,
  ensure all evidence artifacts are attached.
</p>
```
* **Accessibility:** Supports full keyboard focus. Pressing `Enter` or `Space` toggles the tooltip popover. Pressing `Escape` closes it.

---

## 3. Governed Policy Drafting Wizard

The policy generator mounts inside the **Navigator Guided Task Workspace** (NAV-3):

```
+----------------------------------------------------------------------------------------------+
|  [STEP 1: PROFILE]  -->  [STEP 2: ANSWERS]  -->  [STEP 3: GAPS]  -->  [STEP 4: REVIEW & DRAFT] |
+----------------------------------------------------------------------------------------------+
|                                                                                              |
|  Information Security Policy — Automated Synthesis                                         |
|                                                                                              |
|  Reviewing Inputs for: Acme Financial Technologies Ltd (UK Jurisdiction)                     |
|                                                                                              |
|  +----------------------------------------------------------------------------------------+  |
|  | [!] 2 Information Gaps Identified (Will be flagged in draft):                          |  |
|  |  * Backup Retention Schedule (Not provided in onboarding questionnaire)                |  |
|  |  * Incident Reporting Phone Line (Marked as UNKNOWN)                                   |  |
|  +----------------------------------------------------------------------------------------+  |
|                                                                                              |
|  [ Preview Deterministic Draft ]                   [ Generate Official Policy Draft (v1.0) ]  |
+----------------------------------------------------------------------------------------------+
```

### 3.1 Visualizing Missing Data Gaps
Missing or uncertain inputs are never filled with generic guesses. In the generated document view, gaps are highlighted with a high-visibility alert token:

```markdown
> [!WARNING] **Action Required (Information Gap)**
> **Field:** Backup Retention Schedule
> **Status:** `[TO BE CONFIRMED – backup retention period not provided]`
> [Click here to resolve in Company Profile]
```

### 3.2 Segregation of Duties (SoD) Visual Cues
To prevent confusion regarding policy approval permissions:
* **When Viewed by the Draft Author:**
  The "Approve Policy" button is replaced with an inactive badge:
  `[Policy Author Cannot Approve - Awaiting Independent Review]` and a primary action button `[Request Review from Officer]`.
* **When Viewed by Independent Approver:**
  The action bar displays:
  `[Reject / Request Revisions]` and `[Approve and Publish Policy (Four-Eyes Verified)]`.

---

## 4. Accessibility (a11y) & WCAG 2.1 AA Compliance

1. **Color Contrast:** All text pairings (primary text, subtitles, badges, and warning callouts) maintain a minimum contrast ratio of **4.5:1** against light and dark backgrounds.
2. **Keyboard Traversal:** The entire wizard, terminology popovers, and policy editing tools are 100% navigable via standard keyboard controls (`Tab`, `Shift+Tab`, `Arrow` keys, `Escape`, `Enter`).
3. **Screen Reader Landmarks:** Uses semantic HTML5 landmarks (`<nav>`, `<main>`, `<aside>`, `<header>`, `<footer>`) with explicit `aria-label` attributes distinguishing between guided beginner wording and standard audit terms.
