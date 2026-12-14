# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### LANDING PAGE LINK INVENTORY & OWNER GAPS REGISTER

**Document Identifier:** `SKANDA-S0-DOC-006`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Supersession Notice:** Formally supersedes and consolidates preliminary working drafts in `LINK_INVENTORY.md` into the canonical Directive v2 specification.  
**Scope:** Exhaustive Destination Inventory Across Header, Hero, Body, and Footer  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. LINK CLASSIFICATION TAXONOMY

In strict accordance with Section 9.2:
- **`EXISTING_ROUTE`**: The destination route exists in the application router (`src/navigation/navConfig.ts`, `src/App.tsx`). Notes whether authentication is required.
- **`EXISTING_ROUTE_PLACEHOLDER`**: Route exists but renders a scaffold/placeholder view.
- **`LANDING_ANCHOR`**: An internal anchor targeting a verified DOM element ID on the landing page (`#capabilities`, `#frameworks`, etc.).
- **`BROKEN_ANCHOR`**: An internal anchor whose target ID is missing from the landing page DOM.
- **`EXTERNAL_VALID`**: Valid external URL verified by HTTP request with status code.
- **`EXTERNAL_UNVERIFIED`**: External URL not verified via network execution (per invocation constraint).
- **`NO_DESTINATION`**: Empty (`href=""`), hash-only (`href="#"`), dead, or missing destination.
- **`MAILTO_OR_TEL`**: Direct email or telephone initiator link.

*Standing Rule:* Engineering must never invent dummy destinations or placeholder legal routes. Unbuilt destinations are cataloged as **Owner Gaps**.

---

## 2. COMPREHENSIVE LINK & CTA INVENTORY

| Item ID | Component Location | Interactive Label / Element | Authored Destination (`href`) | Link Classification | Target Authentication Requirement | Verification Evidence / DOM Target |
|---|---|---|---|---|---|---|
| **LNK-001** | Header Brand | SKANDA Logo | `/#top` | `LANDING_ANCHOR` | None (Public) | Targets top of landing page viewport. |
| **LNK-002** | Header Skip Link | "Skip to main content" | `#landing-main` | `LANDING_ANCHOR` | None (Public) | Targets `<main id="landing-main">` in `LandingPage.tsx` line 54. |
| **LNK-003** | Header Nav (Platform) | Compliance Management | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="capabilities">` in `LandingPage.tsx` line 78. |
| **LNK-004** | Header Nav (Platform) | Risk Management | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="capabilities">`. |
| **LNK-005** | Header Nav (Platform) | Policy Governance | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="capabilities">`. |
| **LNK-006** | Header Nav (Platform) | Audit & Assurance | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="capabilities">`. |
| **LNK-007** | Header Nav (Platform) | Evidence Vault | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="capabilities">`. |
| **LNK-008** | Header Nav (Platform) | AI Governance | `/#ai-governance` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="ai-governance">` in `LandingPage.tsx` line 206. |
| **LNK-009** | Header Nav (Solutions) | Guided Onboarding | `/#how-it-works` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="how-it-works">` in `LandingPage.tsx` line 119. |
| **LNK-010** | Header Nav (Solutions) | Continuous Compliance | `/#continuous-compliance` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="continuous-compliance">` in line 266. |
| **LNK-011** | Header Nav (Solutions) | Enterprise Security | `/#enterprise-security` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="enterprise-security">` in line 298. |
| **LNK-012** | Header Nav (Direct) | Frameworks | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="frameworks">` in `LandingPage.tsx` line 158. |
| **LNK-013** | Header Nav (Direct) | Security | `/#enterprise-security` | `LANDING_ANCHOR` | None (Public) | Targets `<section id="enterprise-security">`. |
| **LNK-014** | Header Actions | Sign In | `/signin` | `EXISTING_ROUTE` | None (Public Gateway) | Renders `LoginPage.tsx` via `navConfig.ts` (`SIGN_IN_PATH`). |
| **LNK-015** | Header Actions | Get Started | `/app/onboarding_survey` | `EXISTING_ROUTE` | Gated Onboarding | Triggers `startNewEntityOnboarding()` -> `OnboardingWizard.tsx`. |
| **LNK-016** | Hero Primary CTA | "Set up my organisation" | `/app/onboarding_survey` | `EXISTING_ROUTE` | Gated Onboarding | Semantic `<a href="/app/onboarding_survey">` with `onGetStarted` prop. |
| **LNK-017** | Hero Secondary CTA | "I already have an account" | `/signin` | `EXISTING_ROUTE` | None (Public Gateway) | Semantic `<a href="/signin">` with `onSignIn` prop. |
| **LNK-018** | Capability Card 1 | "Learn more" (Compliance) | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `#capabilities`. |
| **LNK-019** | Capability Card 2 | "Learn more" (Risk) | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `#capabilities`. |
| **LNK-020** | Capability Card 3 | "Learn more" (Audit) | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `#capabilities`. |
| **LNK-021** | Capability Card 4 | "Learn more" (Policy) | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `#capabilities`. |
| **LNK-022** | Capability Card 5 | "Learn more" (Evidence) | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Targets `#capabilities`. |
| **LNK-023** | Capability Card 6 | "Learn more" (AI GRC) | `/#ai-governance` | `LANDING_ANCHOR` | None (Public) | Targets `#ai-governance`. |
| **LNK-024** | Conversion Primary CTA| "Set up your organisation" | `/app/onboarding_survey` | `EXISTING_ROUTE` | Gated Onboarding | Primary conversion button to onboarding survey. |
| **LNK-025** | Conversion Secondary CTA| "Sign in to SKANDA" | `/signin` | `EXISTING_ROUTE` | None (Public Gateway) | Secondary conversion button to sign-in gateway. |
| **LNK-026** | Footer Directory (Col 1)| Compliance Management | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-027** | Footer Directory (Col 1)| Risk Management | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-028** | Footer Directory (Col 1)| Policy Governance | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-029** | Footer Directory (Col 1)| Evidence Vault | `/#capabilities` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-030** | Footer Directory (Col 1)| AI Governance & Security | `/#ai-governance` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-031** | Footer Directory (Col 2)| ISO/IEC 27001:2022 | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-032** | Footer Directory (Col 2)| SOC 2 Type 2 | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-033** | Footer Directory (Col 2)| ISO/IEC 42001 (AI GRC) | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-034** | Footer Directory (Col 2)| GDPR & DPDP Act | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-035** | Footer Directory (Col 2)| MAS TRM (Singapore) | `/#frameworks` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-036** | Footer Directory (Col 3)| Guided Onboarding | `/#how-it-works` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-037** | Footer Directory (Col 3)| Continuous Compliance | `/#continuous-compliance` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |
| **LNK-038** | Footer Directory (Col 3)| Zero-Trust Architecture | `/#enterprise-security` | `LANDING_ANCHOR` | None (Public) | Verified on-page anchor. |

---

## 3. OWNER GAPS REGISTER (MISSING COMMERCIAL & LEGAL DESTINATIONS)

In strict accordance with Section 9.3, the following items frequently found on SaaS landing pages are missing from the repository. Engineering is strictly prohibited from fabricating legal text or inventing dead routes. These items are recorded as **Owner Gaps** to be resolved prior to public release:

| Gap ID | Intended Destination / Concept | Intended Location | Current Status | Required Action for Stage 1 Owner |
|---|---|---|---|---|
| **OG-LNK-01** | Public Privacy Policy | Footer Legal Strip | `NO_DESTINATION` | Owner and Legal Counsel must draft and provide approved privacy policy text and hosting endpoint before publication. |
| **OG-LNK-02** | Public Terms of Service | Footer Legal Strip | `NO_DESTINATION` | Owner and Legal Counsel must provide binding enterprise terms of service. |
| **OG-LNK-03** | Public Documentation Portal (`docs.skanda.io` / `/docs`) | Header / Footer | `NO_DESTINATION` | Owner must determine whether a public API/documentation portal will be launched or if docs remain authenticated-only. |
| **OG-LNK-04** | Customer Support Portal (`support.skanda.io` / `/support`) | Header / Footer | `NO_DESTINATION` | Owner must specify external support ticketing endpoint or dedicated support contact email. |
| **OG-LNK-05** | Public Status Page (`status.skanda.io`) | Footer / Security Strip | `NO_DESTINATION` | Owner must provision platform uptime monitor if SLA claims are to be made. |

---

## 4. INTEGRITY SUMMARY & AUDIT FINDINGS

- **Total Interactive Elements Audited:** 38 links and CTAs.
- **Total `EXISTING_ROUTE` Targets:** 6 (all verified in router).
- **Total `LANDING_ANCHOR` Targets:** 32 (all verified against DOM element IDs).
- **Total `BROKEN_ANCHOR` Targets:** 0 (zero dead anchors).
- **Total `EXTERNAL_VALID` Targets:** 0 (zero outbound external links authored on page).
- **Total `EXTERNAL_UNVERIFIED` Targets:** 0.
- **Total `NO_DESTINATION` Targets on Live Page:** 0 (all unbuilt items intentionally omitted and cataloged as Owner Gaps).
