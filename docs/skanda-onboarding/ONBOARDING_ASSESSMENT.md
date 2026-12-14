# SKANDA ADAPTIVE TENANT ONBOARDING — Existing Architecture Assessment

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Document ID | `SKD-ONB-ASSESS-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_MASTER_DIRECTIVE.md` (Sections 3 & 4.1) |
| Author | Principal Enterprise SaaS Architect, Senior GRC Domain Architect, UX Architect |
| Baseline Commit | `eaa2b34d3d93b146103a89ae620033d7f239e9f8` on branch `ai-guardian/gate-3b` |
| Status | **FORMAL ARCHITECTURE & FORENSIC GROUND TRUTH ASSESSMENT** |

---

## 1. Executive Summary

This document establishes the authoritative baseline assessment of the existing tenant onboarding capabilities within SKANDA. Conducted under Phase `ONB-1`, this investigation evaluated live code, runtime services, schemas, and API routes against the six testable product principles and non-negotiables.

### Assessment Verdict Summary
* **Retained Capabilities:** Cryptographic JWT authentication, role permission matrix (`server/rbac/permissions.ts`), claims scanner infrastructure (`scripts/scanProductClaims.cjs`), dual-terminology service (`src/services/terminology/TerminologyService.ts`), and binary MIME magic-number validation (`server/services/SecureEvidencePipelineService.ts`).
* **Major Architectural Gaps Requiring Remediation:** In-memory session volatility, non-idempotent workspace activation, direct external AI SDK imports bypassing the gateway, unverified default personas violating the zero-fabrication principle, absence of server-side framework entitlement checks, and fragmented frontend wizards.

---

## 2. Forensic Ground Truth Audit (Master Directive §4.1 Items 1–12)

| # | Audit Item | Status | Verified Evidence & Analysis |
|---|---|---|---|
| **1** | Existing Onboarding Workflow & Half-Finished Session Persistence | **FAIL** | *Routes:* `server/onboardingRoutes.ts` (21 endpoints). *Service:* `server/services/OnboardingService.ts`. *Persistence:* **In-Memory `Map<string, OnboardingSession>` only** (line 33). A server restart, container recycle, or node crash instantly destroys all active sessions, in-progress answers, and uploaded metadata. Half-finished sessions cannot be resumed after a restart. |
| **2** | Tenant Registration & Provisioning Idempotency (1:1 Model) | **FAIL** | *Registration:* No public self-service tenant registration endpoint exists. Tenants are created via seed scripts or `SKANDA_ADMIN_EMAIL` bootstrap. *Provisioning:* `activateWorkspace` loops over programs sequentially without database transactions or rollback; network failure leaves orphaned partial programs. *Model:* Strictly 1:1 user-to-tenant (`StoredUser.tenantId` in `server/services/AuthSessionService.ts`); external consultants cannot belong to multiple tenants. |
| **3** | Subscription & Entitlement Management | **FAIL** | *Source:* `server/services/BillingEntitlementsService.ts` backed by `data/billing_entitlements.json`. Tiers: `FREE`, `PRO`, `ENTERPRISE`. *Server Enforcement:* Only coarse boolean flags (`ai.assist`, `policy.docx`) are checked; **framework-level entitlements (ISO 27001, SOC 2, DPDP) are completely unenforced on the server**. Any tenant can activate any framework. *Billing Endpoints:* `POST /api/v1/billing/webhook` (Stripe HMAC verification skipped in dev), `GET /api/v1/billing/entitlements` (contains dev-mode query parameter fallback). |
| **4** | Authentication, Authorization & Tenant Isolation | **PASS_WITH_CONDITIONS** | *Auth Middleware:* `server/middleware/authMiddleware.ts` enforces HMAC-SHA-256 JWT tokens with constant-time equality check, issuer, audience, and expiry verification. `getTenantId(req)` extracts verified `req.tenantContext.tenantId`. *Condition:* `server/billingRoutes.ts` line 34 retains a non-production fallback to `req.query.tenantId` and header `x-tenant-id`, which must be eradicated in production configurations. |
| **5** | Questionnaire Engine & UCME-1E Question Bank Alignment | **FAIL** | *Current Engine:* `server/services/QuestionnaireEngine.ts` maintains an in-memory TypeScript array of questions (IDs 1.01 to 15.x). *Gap:* Duplicates UCME-1E's governed relational question bank schema (`cm_question_bank` in `docs/ucme/phase1/UCME_1E_QUESTIONNAIRE_ENGINE.md`). Violates the Single-Owner Principle; must be refactored in ONB-4 to consume UCME-1E content. |
| **6** | File Upload Handling, OCR, Extraction & Quarantine | **FAIL** | *Upload Service:* `server/services/SecureEvidencePipelineService.ts` and `DocumentExtractionService.ts`. *Security:* 25MB/50MB size limits, binary magic-number sniffing (PDF, PNG, JPEG), and prompt injection regex sanitization are implemented. *Gap:* `DocumentExtractionService` contains zero real OCR or AI; it uses keyword regex to return hardcoded mock data ("CloudMetrics Global Analytics Inc"). Physical files uploaded via `onboardingRoutes.ts` are stored as raw strings in-memory (`session.discoveredDocuments`) with **zero physical quarantine volume or ClamAV integration**. |
| **7** | Shared AI Gateway, Mode P & Assistant Bypasses | **FAIL** | *Gateway:* `server/services/ai/gateway/ProviderRouter.ts` exists with Mode P `FakeProvider.ts`. SI-D01 remains **PENDING / NOT APPROVED**. *Direct Bypasses:* **7 files directly import `@google/genai`**, bypassing the gateway entirely: `server/geminiAiChatRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server.ts`, and `scratch/cm-branch-server.ts`. |
| **8** | Approval Workflow, Audit Ledger & Invitations | **PASS_WITH_CONDITIONS** | *Audit:* `server/services/audit/DurableAuditLedger.ts` and `EnterpriseAuditService.ts` log events with actor, tenant, and timestamp. *Approvals:* `PolicyGovernanceEngine.ts` implements multi-stage approval. *Invitations:* `server/userManagementRoutes.ts` implements `/users/invite` with temporary passwords and audit logging. *Condition:* Zero real email delivery configured (no SMTP/SES); in onboarding, section delegation only writes to in-memory session assignments without sending tokens. |
| **9** | Design System, Localization & Terminology Layer | **PASS** | *Design System:* Tailwind CSS tokens, dark/light theme parity in core layouts. *Localization:* `src/i18n/config.ts` supports standard BCP 47 locales (`en-US`, `en-GB`, `en-IN`, `en-SG`, `de-DE`, etc.). *Terminology:* `src/services/terminology/TerminologyService.ts` implements AGX-1 dual-terminology resolution with `DualTermBadge.tsx` and `DualTermInline.tsx`. Unreviewed beginner terms are strictly hidden in production. |
| **10** | Technical Debt, Duplicate Components & UX Friction | **FAIL** | Cataloged below in Section 3 (10 major architectural findings with code evidence). |
| **11** | Test Infrastructure & Clean-Worktree Diagnostic Baseline | **PASS_WITH_CONDITIONS** | *Harness:* Vitest and TSX runners operational. `tests/tenant-isolation/api-auth-policy.test.ts` passed 15/15 assertions. Claims scanner `tests/ci/claims-scanner.test.ts` passed 100% precision and recall. *TypeScript Snapshot:* Real exit code `1`; **163 errors across 24 files** (predominantly in `server/services/PolicyDocxGenerator.ts` [64 errors] and `server/repositories/MySqlGrcRepository.ts` [43 errors]; 0 errors in onboarding docs). |
| **12** | Authoritative Database State & File Checksum | **PASS** | Database file: `data/skanda.sqlite`. Start Size: `5,566,464 bytes` | Start SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`. Current Size: `5,566,464 bytes` | Current SHA-256: `995c0230749d8af2872bf4a3c4664d8f33b281dc2dbd803d5e3ae380b7ae73ea`. **100% Bit-for-bit unchanged.** |

---

## 3. Catalog of Architecture Deficiencies & UX Friction Findings

### Finding F-01: In-Memory Volatility of Customer Onboarding Sessions
* **Location:** `server/services/OnboardingService.ts` (Line 33)
* **Evidence:** `private sessions: Map<string, OnboardingSession> = new Map();`
* **Risk:** High. Any container restart, auto-scaling event, or server reboot causes immediate, unrecoverable data loss for prospective enterprise customers midway through onboarding.
* **Remediation in ONB-2:** Introduce persistent relational tables (`onb_sessions`, `onb_responses`) with continuous autosave and optimistic locking (`row_version`).

### Finding F-02: Violation of Truthfulness & Zero-Fabrication Principles via Mock Persona Defaults
* **Location:** `server/services/BusinessDiscoveryService.ts` (Lines 42–100)
* **Evidence:** Pre-populates uncompleted profiles with fictional data: `"500 Howard Street, Suite 400, San Francisco"`, `"Sarah Chen, CISO"`, `"Alex Mercer"`, `"Eleanor Vance, CIPP/E"`.
* **Risk:** Critical compliance violation. Directly breaches Master Principle 1 ("Declared, not inferred") and Principle 6 ("Unknown stays unknown").
* **Remediation in ONB-3:** Forms start clean; uncompleted fields remain strictly `UNKNOWN`. Fictional persona defaults are eradicated.

### Finding F-03: Non-Idempotent Workspace Activation without Transactional Rollback
* **Location:** `server/services/OnboardingService.ts` (Lines 645–660)
* **Evidence:** Iterates through `selectedPrograms` calling `complianceProgramService.createProgram` in a plain try/catch loop. If the second program fails, the first remains created, and no database rollback is triggered.
* **Risk:** High. Leaves tenants in corrupted, half-provisioned states that prevent subsequent logins or clean retries.
* **Remediation in ONB-2:** Encapsulate activation inside a transactional UnitOfWork backed by `onb_provisioning_jobs` with client `Idempotency-Key` verification.

### Finding F-04: Direct Provider SDK Imports Bypassing AI Gateway
* **Location:** `server/geminiAiChatRoutes.ts`, `server/meetingAiScopeRoutes.ts`, `server/policyGenerationRoutes.ts`, `server/complianceNewsTickerRoutes.ts`, `server.ts`
* **Evidence:** Direct imports of `import { GoogleGenAI } from '@google/genai';`.
* **Risk:** High. Circumvents `ProviderRouter`, `QuotaManager`, `UsageAndCostLedger`, and `OutboundDataProtection` sanitization filters.
* **Remediation in ONB-5B:** Reroute all AI interactions through `ProviderRouter.routeAndExecute`. Enforce Mode P while SI-D01 is pending.

### Finding F-05: Absence of Server-Side Framework Entitlement Checks
* **Location:** `server/onboardingRoutes.ts` (Lines 438–448) and `server/services/BillingEntitlementsService.ts`
* **Evidence:** `onboardingRoutes.ts` accepts any framework codes in `selectedPrograms` and activates them without checking the tenant's tier in `BillingEntitlementsService`.
* **Risk:** High. A tenant on the `FREE` tier can activate enterprise-grade frameworks (ISO 42001, SOC 2 Type II) without paying for them.
* **Remediation in ONB-8:** Middleware gate validates requested framework codes against tenant entitlement records before permitting selection or provisioning.

### Finding F-06: Synthetic Numerical Maturity Scores Violating Claims Policy
* **Location:** `server/services/BusinessDiscoveryService.ts` (Lines 185–195)
* **Evidence:** Calculates composite numerical scores (e.g., `overallScore: 85%`) based on arbitrary weighted heuristics.
* **Risk:** High. Creates misleading compliance claims that fail auditor scrutiny and violate the AGX-1 Claims Policy.
* **Remediation in ONB-5A:** Replace with qualitative practice indicators (DEC-02).

### Finding F-07: Fragmented Frontend Wizard Implementations
* **Location:** `src/components/onboarding/EnterpriseOnboardingWizard.tsx` (153 KB) vs `src/components/onboarding/OnboardingWizard.tsx` (10 KB) vs `src/components/dashboard/WelcomeGuideModal.tsx`
* **Evidence:** Three competing wizard implementations with diverging state models, styling, and step numbers (10 steps vs 19 steps vs 4 steps).
* **Risk:** Medium. Confusion for end users and massive maintenance overhead.
* **Remediation in ONB-3:** Consolidate into a single canonical 10-stage adaptive guided journey matching Master Directive Section 5.2.

### Finding F-08: Absence of Physical Quarantine Storage for Uploaded Documents
* **Location:** `server/onboardingRoutes.ts` (Lines 240–263)
* **Evidence:** Ingests base64 document content and pushes it directly into in-memory array `session.discoveredDocuments` without writing to an isolated quarantine disk volume or invoking an antivirus scanner.
* **Risk:** High. Malicious files could be forwarded to downstream users or evidence vaults without inspection.
* **Remediation in ONB-3B:** Dedicated quarantine volume, ClamAV daemon scanning, and strict mime verification before any file metadata is persisted.

### Finding F-09: Uncalibrated Model Confidence Percentages
* **Location:** `server/services/DocumentExtractionService.ts` (Lines 254, 260, 274, 286)
* **Evidence:** Hardcoded confidence percentages: `confidence = 94`, `confidence = 92`, `confidence = 96`.
* **Risk:** Medium. Misleads users into believing an AI model has evaluated the document with 96% statistical confidence.
* **Remediation in ONB-5A/5B:** Replace with Traceability Strength Indicators (`DIRECT_STATUTORY_MATCH`, `HIGH_CORRELATION`, `HEURISTIC_SUGGESTION`).

### Finding F-10: Inflexible 1:1 User-to-Tenant Model Blocking Consultant Workflows
* **Location:** `server/services/AuthSessionService.ts` (Line 29)
* **Evidence:** `StoredUser` schema has `tenantId: string` strictly tied 1:1 to the user.
* **Risk:** Blocks Phase ONB-7 (Consultant-Led Onboarding). An external consultant cannot switch between client tenants without logging out and creating separate credentials.
* **Remediation:** Formally classify ONB-7 as `BLOCKED_BY_DEPENDENCY` awaiting core platform multi-tenant membership architecture (AGX-C / NAV-C).

---

## 4. Retained vs. Refactored Component Matrix

| Component / Subsystem | Path | Action | Architectural Justification |
|---|---|---|---|
| **Auth & Session Service** | `server/services/AuthSessionService.ts` | **RETAIN** | Cryptographic scrypt password hashing, session revocation, and brute-force throttling operate securely. |
| **API Auth Policy & JWT Gate** | `server/middleware/authMiddleware.ts` | **RETAIN** | Cryptographic HS256 verification and `req.tenantContext` extraction are verified robust. |
| **Role Permission Registry** | `server/rbac/permissions.ts` | **RETAIN** | Exhaustive RBAC permission definitions; directly supports `onboarding.read`, `onboarding.update`, `onboarding.approve`. |
| **Dual-Terminology Engine** | `src/services/terminology/TerminologyService.ts` | **RETAIN** | Governed AGX-1 dual-term resolution; directly integrated into onboarding UI components. |
| **Claims Governance Scanner** | `scripts/scanProductClaims.cjs` | **RETAIN** | 100% precision and recall; automated CI gate protecting customer-facing copy. |
| **MIME Magic Sniffing Logic** | `server/services/SecureEvidencePipelineService.ts` | **RETAIN & EXTEND** | Robust file header verification logic; reused in ONB-3B quarantine pipeline. |
| **Onboarding REST Routes** | `server/onboardingRoutes.ts` | **REFACTOR** | Replace in-memory service calls with relational `OnboardingEngine` and optimistic locking. |
| **Onboarding Service** | `server/services/OnboardingService.ts` | **REPLACE (in ONB-2)** | Replace in-memory Map with SQLite/PostgreSQL relational repository and transactional UnitOfWork. |
| **Questionnaire Engine** | `server/services/QuestionnaireEngine.ts` | **REFACTOR (in ONB-4)** | Eradicate hardcoded in-memory question bank; integrate directly with UCME-1E `cm_question_bank`. |
| **Document Extraction Service** | `server/services/DocumentExtractionService.ts` | **REFACTOR (in ONB-3B)** | Remove hardcoded mock extraction and uncalibrated percentages; isolate behind quarantine gate. |
| **Enterprise Onboarding Wizard UI** | `src/components/onboarding/EnterpriseOnboardingWizard.tsx` | **REFACTOR (in ONB-3)** | Modernize into 10-stage adaptive journey with dual-terminology badges and debounced autosave. |
| **Direct AI Route Bypasses** | `server/*Ai*Routes.ts` | **REFACTOR (in ONB-5B)** | Route all AI prompts through `ProviderRouter.routeAndExecute` under Mode P. |
