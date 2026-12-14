# SKANDA ADAPTIVE TENANT ONBOARDING — UX & Accessibility Specification

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-UX-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Section 5.2, Section 9 & Section 11) |
| Accessibility Target | **WCAG 2.2 Level AA Standard** |
| Experience Modes | `GUIDED` (Default), `PROFESSIONAL`, `CONSULTANT` |
| Author | Principal Enterprise SaaS Architect, UX Architect |
| Status | **AUTHORITATIVE DESIGN SYSTEM & USER JOURNEY SPECIFICATION** |

---

## 1. Product Principles & Experience Philosophy

Tenant onboarding transforms an intimidating statutory compliance process into a smooth, business-language journey.
1. **One Concept Per Screen:** Eliminates cognitive overload. Complex technical questionnaires are partitioned across 10 progressive stages.
2. **Dual-Terminology Layer (AGX-1):** Every compliance question renders in plain business language alongside its formal standard term via `DualTermBadge` or `DualTermInline`. Startup founders answer without learning GRC jargon; professional auditors retain precision.
3. **Continuous Background Autosave:** User inputs are debounced (300ms) and committed to relational persistence (`onb_sessions`, `onb_responses`). Refreshing the browser or losing connection never loses customer data.
4. **Transparent Traceability:** Framework suggestions display transparent `TraceabilityStrength` badges (`DIRECT_STATUTORY_MATCH`, `HIGH_CORRELATION`) rather than uncalibrated percentage scores.
5. **Human Consequence Gate:** AI and heuristic rules propose configurations; a named authorized administrator must confirm every consequential decision.

---

## 2. Canonical 10-Stage Guided Onboarding Journey

```
Stage 1: Organization Profile   ──► Legal identity, sector, country, headquarters, contacts
Stage 2: Experience & Objectives──► Select Guided vs Professional; choose primary business goals
Stage 3: Technology Infrastructure─► Hosting model (Cloud / Hybrid), major cloud providers (AWS, Azure, GCP)
Stage 4: Applications & Vendors ──► Core enterprise systems (Salesforce, GitHub), key suppliers
Stage 5: Data Classification    ──► Declared data types (Customer PII, Financial, Health, Confidential)
Stage 6: Core Business Processes──► Key revenue-generating activities (SaaS portal, payment processing)
Stage 7: Practices & Readiness  ──► Existing operational practices (MFA, backups, policies, training)
Stage 8: Suggestions & Scope    ──► Rule-based framework recommendations, draft scope boundary review
Stage 9: Stakeholder Invitations──► Optional team invites, cryptographic token generation
Stage 10: Review & Activation   ──► Final confirmation, scope statement lock, idempotent provisioning
```

---

## 3. Responsive Tokens & Layout Geometry

The onboarding layout strictly prevents horizontal scroll, text clipping, and overlapping elements across three viewport breakpoints:

| Viewport Tier | Width Range | Layout Structure | Spacing & Token Rules | Form Width Constraint |
|---|---|---|---|---|
| **Desktop** | $1280\text{px} - 1920\text{px}+$ | Centered 2-column layout: Sticky left stepper ($280\text{px}$) + active form pane ($800\text{px}$). | `px-8 py-10`, gap `$2rem$` (`gap-8`). Focus ring `$2\text{px}$` blue-500. | `max-w-3xl` |
| **Tablet** | $768\text{px} - 1024\text{px}$ | Stacked layout: Top collapsible progress bar ($64\text{px}$) + centered form card. | `px-6 py-8`, gap `$1.5rem$` (`gap-6`). Full touch target $\ge 44\times 44\text{px}$. | `max-w-2xl` |
| **Mobile** | $375\text{px} - 430\text{px}$ | Single column fluid layout: Minimal top progress indicator + full-width inputs. | `px-4 py-6`, gap `$1rem$` (`gap-4`). No horizontal scroll; full touch targets. | `w-full` |

### Standard State Designs
* **Loading State:** Subtle skeleton pulse on form cards; buttons show animated spinner with `aria-busy="true"`.
* **Autosave Indicator:** Non-intrusive top-right badge: `● Saving...` $\rightarrow$ `✓ Saved` (with timestamp).
* **Conflict State (HTTP 409):** Modal alert: *"Another session has updated this form. Reload latest answers or overwrite with current changes."*
* **Mode P Pill:** Visible status pill in header: `[Mode P: Offline / Deterministic Mode]`.

---

## 4. Accessibility Specification (WCAG 2.2 Level AA)

1. **SC 1.4.3 Contrast (Minimum):**
   * Normal text ($\ge 4.5:1$ contrast against background).
   * Large text / headers ($\ge 3:1$ contrast).
   * UI components and input borders ($\ge 3:1$ contrast against adjacent background).
2. **SC 2.1.1 Keyboard Navigation:**
   * 100% of controls, inputs, radio groups, checkboxes, and buttons operable via `Tab`, `Shift+Tab`, `Space`, `Enter`, and Arrow keys.
   * Modals trap focus; `Escape` key closes active dialogs and restores focus to triggering element.
3. **SC 2.4.7 Focus Visible:**
   * High-visibility focus indicator: `outline: 2px solid #3b82f6; outline-offset: 2px;` active on all focused interactive elements.
4. **SC 3.3.7 Redundant Entry Avoidance:**
   * Information captured in earlier stages (e.g., employee count, country, company name) is never re-prompted in downstream questions; it is automatically bound and referenced.
5. **SC 3.3.8 Accessible Authentication:**
   * Supports standard password managers; inputs declare proper `autocomplete` attributes (`organization`, `country-name`, `email`, `name`).
6. **Screen Reader Live Regions:**
   * Autosave updates and stage progress announced politely via `aria-live="polite"` regions (`role="status"`).
   * Validation errors announced assertively via `aria-live="assertive"` with `aria-invalid="true"` and `aria-describedby` linked to error message IDs.

---

## 5. Five Scripted Persona Walkthrough Specifications

| # | Persona Profile | Key Journey Characteristics | Success & Completion Criteria | Friction Disclaimers |
|---|---|---|---|---|
| **1** | **Startup Founder** *(No GRC experience)* | Defaults to `GUIDED` mode; answers business questions using dual-term badges; marks unfamiliar infrastructure `UNKNOWN`; selects single-person approval. | Completes 10 stages in $\le 15$ minutes; provisions ISO 27001 baseline without jargon confusion. | Heuristic evaluation only; real user testing has not been performed. |
| **2** | **IT Operations Manager** | Focuses on Stage 3 (Cloud Infrastructure) and Stage 4 (Systems & Applications); configures AWS multi-region and Okta identity integrations. | Correctly maps discovered IT assets to ISO 27001 Annex A controls. | Scripted walkthrough passing; formal usability testing pending. |
| **3** | **Experienced GRC Manager** | Selects `PROFESSIONAL` mode; skips beginner narrative; inputs exact regulatory references; reviews statement of applicability directly. | Bypasses introductory guides; customizes statutory scoping parameters efficiently. | Scripted automated walkthrough only. |
| **4** | **External ISO Consultant** | Manages multi-tenant client onboarding. | **FORMALLY BLOCKED BY DEPENDENCY (AGX-C / NAV-C)**. Single-tenant sessions supported via explicit client authorization. | Cross-tenant switching blocked pending platform membership architecture. |
| **5** | **Enterprise CISO** | Selects integrated multi-framework scope (ISO 27001 + SOC 2 + ISO 42001); reviews detailed data classification and third-party vendor risks. | Approves formal statutory boundary statement with Four-Eyes audit provenance. | Synthetic persona execution verified. |
