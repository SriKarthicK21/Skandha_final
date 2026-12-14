# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION
### LINK INVENTORY & OWNER GAPS REGISTER (v2)

**Document Reference:** SKANDA-LPT-LNK-001  
**Execution Reference:** SKANDA-LPT-001 (Stage 0)  
**Security Classification:** Public Commercial Safety & Navigation Governance  
**Rule:** Only verified routes, landing anchors, or valid external links may be published. Unbuilt destinations must be omitted and logged as Owner Gaps. Never create placeholder pages or dead links.

---

## 1. COMPREHENSIVE LINK INVENTORY

| Element / Menu Location | Proposed Label | Classification | Destination / Route | Published Status | Notes & Verification Evidence |
|---|---|---|---|---|---|
| **Header Brand** | Logo / "SKANDA" | `LANDING_ANCHOR` | `/#top` / `/#landing-main` | **PUBLISHED** | Navigates to landing page root. |
| **Header Navigation** | Platform | `LANDING_ANCHOR` | `/#capabilities` | **PUBLISHED** | Dropdown with direct links to on-page capability anchors. |
| ↳ Platform Sub-item | Compliance Management | `EXISTING_ROUTE` / `LANDING_ANCHOR` | `/app/compliance` (or `/#capabilities`) | **PUBLISHED** | Supported by `ComplianceWorkspace.tsx`. |
| ↳ Platform Sub-item | Risk Management | `EXISTING_ROUTE` / `LANDING_ANCHOR` | `/app/risk` (or `/#capabilities`) | **PUBLISHED** | Supported by `RiskWorkspace.tsx`. |
| ↳ Platform Sub-item | Policy & Document Management | `EXISTING_ROUTE` / `LANDING_ANCHOR` | `/app/policies` (or `/#capabilities`) | **PUBLISHED** | Supported by `PolicyGovernanceWorkspace.tsx`. |
| ↳ Platform Sub-item | Audit & Assurance | `EXISTING_ROUTE` / `LANDING_ANCHOR` | `/app/audit` (or `/#capabilities`) | **PUBLISHED** | Supported by `AuditAssuranceWorkspace.tsx`. |
| ↳ Platform Sub-item | Evidence Vault | `EXISTING_ROUTE` / `LANDING_ANCHOR` | `/app/evidence` (or `/#capabilities`) | **PUBLISHED** | Supported by `ControlsEvidenceWorkspace.tsx`. |
| ↳ Platform Sub-item | AI Governance (Copilot/Guardian) | `LANDING_ANCHOR` | `/#ai-governance` | **PUBLISHED** | Anchors to dedicated AI Governance section. |
| **Header Navigation** | Solutions | `LANDING_ANCHOR` | `/#how-it-works` | **PUBLISHED** | Dropdown with direct links to user journey anchors. |
| ↳ Solutions Sub-item | New to Compliance | `LANDING_ANCHOR` | `/#how-it-works` | **PUBLISHED** | Anchors to 4-step guided onboarding workflow. |
| ↳ Solutions Sub-item | Continuous Compliance | `LANDING_ANCHOR` | `/#continuous-compliance` | **PUBLISHED** | Anchors to continuous telemetry & drift monitoring section. |
| ↳ Solutions Sub-item | Enterprise Security | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Anchors to RBAC, encryption, and audit trail section. |
| **Header Navigation** | Frameworks | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to 14-framework multi-standard catalog grid. |
| **Header Navigation** | Resources | `NO_DESTINATION` | N/A | **OMITTED** | Omitted from header top-level because no public resources site exists. |
| **Header Navigation** | Security | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Direct link to platform security architecture section. |
| **Header Action** | Sign In | `EXISTING_ROUTE` | `/signin` | **PUBLISHED** | Existing verified sign-in route with SPA state fallback. |
| **Header Action** | Get Started | `EXISTING_ROUTE` | `/app/onboarding_survey` | **PUBLISHED** | Existing verified new entity onboarding wizard route. |
| **Hero Primary CTA** | "Set up my organisation" | `EXISTING_ROUTE` | `/app/onboarding_survey` | **PUBLISHED** | Semantic anchor `<a href="/app/onboarding_survey">` with `onGetStarted` hook. |
| **Hero Secondary CTA** | "I already have an account" | `EXISTING_ROUTE` | `/signin` | **PUBLISHED** | Semantic anchor `<a href="/signin">` with `onSignIn` hook. |
| **Conversion Primary CTA**| "Set up your organisation" | `EXISTING_ROUTE` | `/app/onboarding_survey` | **PUBLISHED** | Semantic anchor to onboarding wizard. |
| **Conversion Secondary CTA**| "Sign in to SKANDA" | `EXISTING_ROUTE` | `/signin` | **PUBLISHED** | Semantic anchor to sign-in portal. |

---

## 2. FOOTER DIRECTORY & DESTINATION VALIDATION

| Footer Column | Item Label | Classification | Destination | Published Status | Rationale / Rule Applied |
|---|---|---|---|---|---|
| **Product** | Compliance Management | `LANDING_ANCHOR` | `/#capabilities` | **PUBLISHED** | On-page anchor to compliance capability. |
| **Product** | Risk Management | `LANDING_ANCHOR` | `/#capabilities` | **PUBLISHED** | On-page anchor to risk intelligence capability. |
| **Product** | Policy Governance | `LANDING_ANCHOR` | `/#capabilities` | **PUBLISHED** | On-page anchor to policy lifecycle engine. |
| **Product** | Evidence Vault | `LANDING_ANCHOR` | `/#capabilities` | **PUBLISHED** | On-page anchor to evidence handling engine. |
| **Product** | AI Governance & Security | `LANDING_ANCHOR` | `/#ai-governance` | **PUBLISHED** | On-page anchor to AI Copilot & Guardian section. |
| **Frameworks** | ISO/IEC 27001:2022 | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to framework grid entry. |
| **Frameworks** | SOC 2 Type 2 | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to framework grid entry. |
| **Frameworks** | ISO/IEC 42001 (AI GRC) | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to framework grid entry. |
| **Frameworks** | GDPR & DPDP Act | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to framework grid entry. |
| **Frameworks** | MAS TRM (Singapore) | `LANDING_ANCHOR` | `/#frameworks` | **PUBLISHED** | Anchors to framework grid entry. |
| **Solutions** | Guided Onboarding | `LANDING_ANCHOR` | `/#how-it-works` | **PUBLISHED** | Anchors to simplified 4-step journey. |
| **Solutions** | Continuous Compliance | `LANDING_ANCHOR` | `/#continuous-compliance` | **PUBLISHED** | Anchors to real-time monitoring visualizer. |
| **Solutions** | Zero-Trust Architecture | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Anchors to enterprise security architecture. |
| **Security & Trust** | Access Control & RBAC | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Anchors to security architecture controls. |
| **Security & Trust** | Multi-Tenant Data Isolation | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Anchors to tenant isolation specifications. |
| **Security & Trust** | Immutable Audit Ledger | `LANDING_ANCHOR` | `/#enterprise-security` | **PUBLISHED** | Anchors to audit logging specifications. |
| **Resources** | Documentation Hub | `NO_DESTINATION` | N/A | **OMITTED** | Recorded as Owner Gap (no public doc site). |
| **Resources** | API Reference | `NO_DESTINATION` | N/A | **OMITTED** | Recorded as Owner Gap (no public API portal). |
| **Legal** | Privacy Policy | `NO_DESTINATION` | N/A | **OMITTED** | Recorded as Owner Gap (Owner must draft/supply). |
| **Legal** | Terms of Service | `NO_DESTINATION` | N/A | **OMITTED** | Recorded as Owner Gap (Owner must draft/supply). |

---

## 3. OWNER GAPS REGISTER (MISSING DESTINATIONS)

In strict accordance with Section 1.3 and Section 2.6, the engineering team is strictly prohibited from drafting legal text (Privacy Policy, Terms of Service), inventing contact channels, or fabricating placeholder routes. The following items from the brief have been omitted from the public UI and logged as Owner Gaps:

1. **GAP-LNK-01: Public Privacy Policy (`/privacy` or `/legal/privacy`)**
   - *Status:* Missing legal instrument.
   - *Action:* Omitted from public footer. Owner/Legal Counsel must supply formal text before publication.
2. **GAP-LNK-02: Public Terms of Service (`/terms` or `/legal/terms`)**
   - *Status:* Missing legal instrument.
   - *Action:* Omitted from public footer. Owner/Legal Counsel must supply formal text before publication.
3. **GAP-LNK-03: External Documentation Portal (`docs.skanda.io` or `/docs`)**
   - *Status:* No public documentation website configured in repository.
   - *Action:* Omitted from header and footer navigation to prevent dead links.
4. **GAP-LNK-04: Support / Help Center Portal (`support.skanda.io` or `/support`)**
   - *Status:* No public customer ticketing/support domain established.
   - *Action:* Omitted from public navigation.
