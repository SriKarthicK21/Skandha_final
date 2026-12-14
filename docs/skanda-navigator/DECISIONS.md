# SKANDA NAVIGATOR: DECISIONS REGISTER & ADR INDEX
## Formal Architectural Decisions, Governance Directives & Safe Defaults — Phase NAV-0
### "Implement Once. Comply Many. Guide Accurately."

**File Reference:** `docs/skanda-navigator/DECISIONS.md`  
**Classification:** RESTRICTED — EXECUTIVE DECISION RECORD  
**Program:** SKANDA Navigator — Phase NAV-0  
**Status:** **PROVISIONAL — AWAITING EXECUTIVE AUTHORIZATION**  

---

### 1. Decision Status Summary Table

| Decision ID | Decision Title | Status | Required Gate | Approved Option & Safeguard Directives | Authorizing Party |
| :---: | :--- | :---: | :---: | :--- | :---: |
| **NAV-D01** | Navigator & UCME-1E Architectural Boundary | **PROVISIONAL** | NAV-0 | **Option A**: Layer Navigator on UCME-1E roadmap and task services; zero duplicate tables | Executive Sponsor |
| **NAV-D02** | Guidance Content Authoring & Copyright Policy | **PROVISIONAL** | NAV-0 | **Option A**: Strict Paraphrase Policy (`IDENTIFIERS_ONLY` + `PARAPHRASE_ONLY`); Four-Eyes approval | General Counsel / CPO |
| **NAV-D03** | Guidance & Tour Governance Lifecycle | **PROVISIONAL** | NAV-0 | **Option A**: Adapt UCME-1D-1 Clean Architecture lifecycle with immutable content versions | Chief Architect |
| **NAV-D04** | Consultant Mode Scope & Multi-Tenant Model | **PROVISIONAL** | NAV-0 | **Option A**: Presentation preference in NAV-1; cross-tenant grants deferred to NAV-C (BLOCKED) | CISO / Legal |
| **NAV-D05** | AI Assistant Operation while SI-D01 is Pending | **PROVISIONAL** | NAV-0 | **Option A**: Shared AI Gateway in Mode P; explicit "AI Unavailable" state; zero live model calls | AI Architect / CISO |
| **NAV-D06** | Role Definitions & Segregation of Duties | **PROVISIONAL** | NAV-0 | **Option A**: 6 Functional Roles mapped to `PolicyRegistry.ts`; author cannot approve content/task | CISO / GRC Lead |
| **NAV-D07** | Dashboard Metric Governance & Forbidden Claims | **PROVISIONAL** | NAV-0 | **Option A**: Enforce Metric Definition Register; "Audit Readiness" displayed as Not Assessed | GRC Lead Consultant |
| **NAV-D08** | Next Best Action Rules, Priority & Lifecycle | **PROVISIONAL** | NAV-0 | **Option A**: Deterministic server-side evaluation over persisted data; dismissal hides card only | Product Architect |
| **NAV-D09** | Tour Eligibility, Re-Trigger & Analytics | **PROVISIONAL** | NAV-0 | **Option A**: Server-evaluated eligibility; re-trigger only on major versions; minimal aggregated telemetry | CPO / Privacy Officer |
| **NAV-D10** | Locale List, Translations & Fallback Locale | **PROVISIONAL** | NAV-0 | **Option A**: 17 BCP 47 locales; baseline `en-US`; human review required for guidance translations | Internationalization Lead |
| **NAV-D11** | Event Contract Consumption & DLQ Handling | **PROVISIONAL** | NAV-0 | **Option A**: Consume via `OutboxBrokerService`; idempotent processing; tenant context re-verified | Backend Lead |
| **NAV-D12** | Feature Flag Hierarchy & Rollout Policy | **PROVISIONAL** | NAV-0 | **Option A**: Server-side flag hierarchy with `navigator.enabled` master kill-switch | CTO / Head of Infra |
| **NAV-D13** | Activity Data Retention & Analytics Lawful Basis | **PROVISIONAL** | NAV-0 | **Option A**: GDPR Art 6(1)(f) legitimate interest; 90-day retention for activity resume data | Data Protection Officer |
| **NAV-D14** | Migration Sequencing across Unapplied Chain | **PROVISIONAL** | NAV-0 | **Option A**: Additive Migration 019 rehearsed on copies; zero mutations to `data/skanda.sqlite` | Database Architect |
| **NAV-D15** | Test Tooling & Dependency Authorizations | **PROVISIONAL** | NAV-0 | **Option A**: Utilize existing `tsx`, `vitest`, `@testing-library`; defer Playwright/axe-core | QA Automation Lead |
| **NAV-D16** | Alignment with Inherited Platform Decisions | **PROVISIONAL** | NAV-0 | **Option A**: Inherit UCME-D01..D10, Mode P (SI-3B), and synthetic testing protocols | Principal Architect |

*Note: In accordance with Section 0, all decisions are recorded as "Provisional, awaiting approval". None is marked Approved without explicit executive written authorization.*

---

### 2. Architectural Decision Records (ADR) Index

| ADR ID | Title | Status | Scope |
| :---: | :--- | :---: | :--- |
| **ADR-NAV01** | Layering on UCME-1E vs Standalone Roadmap Persistence | **PROVISIONAL** | Prevents architectural fracturing and parallel task tables |
| **ADR-NAV02** | Separation of Experience Mode Preference from Tenant Security Grants | **PROVISIONAL** | Maintains Zero-Trust invariant; Consultant preference grants 0 access |
| **ADR-NAV03** | Server-Side Authority for Eligibility, Feature Flags, and Recommendations | **PROVISIONAL** | Prohibits client-side tampering; treats localStorage as untrusted cache |
| **ADR-NAV04** | Four-Eyes Segregation of Duties for Governed Content Publication | **PROVISIONAL** | Enforces `approverId !== authorId` for tour and guidance definitions |
| **ADR-NAV05** | Strict Mode P Operation for AI Guidance Features Pending SI-D01 | **PROVISIONAL** | Protects tenant data; returns explicit unavailable states; zero egress |
