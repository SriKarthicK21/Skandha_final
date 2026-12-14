# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION
### PUBLIC COMMERCIAL CLAIMS REGISTER & COPY DEVIATIONS LOG (v2)

**Document Reference:** SKANDA-LPT-CLM-001  
**Execution Reference:** SKANDA-LPT-001 (Stage 0)  
**Security Classification:** Public Commercial Statements & Legal Compliance  
**Human Approver Field:** `PENDING – AWAITING OWNER CLAIMS, LEGAL AND DESIGN REVIEW`  
**Standing Rule:** Truthfulness outranks visual impact. Only statements with `AVAILABLE` code evidence are published as active features. Items in development or planned carry visible roadmap labels. No superlatives, no certification claims, no invented metrics, and no customer logos.

---

## 1. COMPREHENSIVE PUBLIC CLAIMS REGISTER

| Claim ID | Exact Published Wording | Section Location | Underlying Capability | Repository Evidence (Symbol / File / Test) | Verified Status | Wording Rule Applied | Reviewer Status |
|---|---|---|---|---|---|---|---|
| **CLM-001** | "Get compliant step by step — even if you have never done it before." | Hero Headline | Guided Onboarding Workflow | `src/components/onboarding/OnboardingWizard.tsx`, `pathForModule('onboarding_survey')` | **AVAILABLE** | Exact approved headline from brief; no claim of certification. | PENDING |
| **CLM-002** | "SKANDA guides your team from the first question to audit readiness, and keeps you compliant after that. Every step says what it is, why it matters and what to do next." | Hero Subheadline | Step-by-Step Task Guidance | `src/components/modules/ImplementationWorkflowModule.tsx`, `src/utils/isoImplementationWorkflow.ts` | **AVAILABLE** | Exact approved copy; promises guidance towards readiness, not audit outcome. | PENDING |
| **CLM-003** | "Enterprise Role-Based Access Control" | Trust Strip (Item 1) | Multi-Role RBAC Matrix | `server/rbac/permissions.ts` (7 canonical roles), `tests/rbac-authorization.test.ts` (47 passed) | **AVAILABLE** | Specific technical mechanism; no "military-grade" adjective. | PENDING |
| **CLM-004** | "Multi-Tenant Data Isolation" | Trust Strip (Item 2) | Tenant Database Guarding | `server/lib/tenantGuard.ts`, `server/lib/persistenceKeyGuard.ts`, `tests/tenant-isolation/` | **AVAILABLE** | Concrete architectural boundary verified by automated test. | PENDING |
| **CLM-005** | "Continuous Telemetry & Control Evaluation" | Trust Strip (Item 3) | Live Monitoring Engine | `server/services/liveMonitoring/LiveMonitoringPipeline.ts`, `tests/live-monitoring-data-integrity.test.ts` | **AVAILABLE** | Describes automated evaluation; does not claim 100% guarantee. | PENDING |
| **CLM-006** | "Cryptographic Evidence Chain of Custody" | Trust Strip (Item 4) | SHA-256 WORM Evidence Vault | `server/services/SecureEvidenceService.ts`, `server/services/PolicyVersionIntegrityService.ts` | **AVAILABLE** | Concrete hashing and storage standard stated factually. | PENDING |
| **CLM-007** | "AI-Assisted Policy & Procedure Generation" | Trust Strip (Item 5) | Deterministic GRC Synthesis | `server/policyGenerationRoutes.ts`, `tests/policy-procedure-generation.test.ts` (7 passed) | **AVAILABLE** | Describes AI-assisted draft generation with mandatory human review. | PENDING |
| **CLM-008** | "Compliance Management: Structured workflows, control mapping, and readiness tracking across multiple industry standards." | Platform Capabilities (Card 1) | Framework Crosswalk & Readiness | `src/components/compliance/ComplianceWorkspace.tsx`, `server/services/controlMapping/` | **AVAILABLE** | Scoped strictly to workflow management and readiness tracking. | PENDING |
| **CLM-009** | "Risk Management: Risk register, threat modeling, vulnerability tracking, and automated mitigation planning." | Platform Capabilities (Card 2) | Enterprise Risk Intelligence | `src/components/risk/RiskWorkspace.tsx`, `server/services/regulatory/EnterpriseRiskIntelligenceEngine.ts` | **AVAILABLE** | Names actual risk register and scoring components. | PENDING |
| **CLM-010** | "Audit Management: Internal audit programs, sampling methodology, auditor portals, and digital audit packs." | Platform Capabilities (Card 3) | Auditor Digital Binder | `src/components/audit/AuditAssuranceWorkspace.tsx`, `server/services/AuditorDigitalBinderService.ts` | **AVAILABLE** | Names internal audit coordination; does not claim accredited audit results. | PENDING |
| **CLM-011** | "Policy & Document Management: Production-grade policy drafting, approval workflows with segregation of duties, and version history." | Platform Capabilities (Card 4) | Policy Governance Studio | `server/services/PolicyGovernanceEngine.ts`, `server/policyGenerationRoutes.ts` | **AVAILABLE** | Accurately describes SoD enforcement and version digests. | PENDING |
| **CLM-012** | "Evidence Vault: Secure document storage, automated freshness checks, and tamper-evident audit trails." | Platform Capabilities (Card 5) | Secure Evidence Pipeline | `server/services/SecureEvidencePipelineService.ts`, `server/services/SecureEvidenceService.ts` | **AVAILABLE** | Specific to evidence intake, MIME verification, and freshness. | PENDING |
| **CLM-013** | "AI Governance & Security: Evaluate AI models against ISO/IEC 42001, manage AI risks, and govern safe organizational usage." | Platform Capabilities (Card 6) | AI Risk & ISO 42001 Governance | `server/services/iso42001PostgresService.ts`, `src/data/iso42001MasterData.ts` | **AVAILABLE** | Focuses on risk assessment and framework mapping for AI. | PENDING |
| **CLM-014** | "SKANDA AI Copilot: Interactive assistance for policy drafting, control interpretation, and evidence verification with human-in-the-loop sign-off." | AI GRC Section (Block 1) | Conversational GRC Copilot | `src/components/ai/AICopilotWidget.tsx`, `server/services/PolicyAiGeneratorService.ts` | **AVAILABLE** | Explicitly specifies mandatory human-in-the-loop review. | PENDING |
| **CLM-015** | "SKANDA AI Guardian: Enterprise AI data loss monitoring, telemetry schema governance, and privacy boundary enforcement." | AI GRC Section (Block 2) | AI Telemetry & DLP Governance | `docs/ai-guardian/`, `server/services/aiGuardian/` | **IN_DEVELOPMENT** (Roadmap Tag) | Carries visible "Roadmap / In Development" label; employee monitoring disabled. | PENDING |
| **CLM-016** | "Continuous Telemetry & Drift Monitoring: Monitor control operating effectiveness, track evidence expiration, and detect configuration drift." | Continuous Compliance | Signal Normalization & Drift | `server/services/liveMonitoring/`, `src/components/live-monitoring/` | **AVAILABLE** | Illustrated with static preview; no false claim of live network telemetry. | PENDING |

---

## 2. FOURTEEN FRAMEWORKS AVAILABILITY STATUS MATRIX

| Framework Identifier | Framework Official Title | Category | Availability Status | Visible Label on Page | Repository Verification Evidence |
|---|---|---|---|---|---|
| **ISO-27001** | ISO/IEC 27001:2022 | Security & ISMS | **AVAILABLE** | `Available` | `server/data/`, `src/data/frameworkMasterCatalogData.ts`, full 93 controls seeded. |
| **ISO-27701** | ISO/IEC 27701:2019 | Privacy & PIMS | **AVAILABLE** | `Available` | Privacy controls seeded in `src/data/frameworkMasterCatalogData.ts`. |
| **ISO-42001** | ISO/IEC 42001:2023 | AI Governance | **AVAILABLE** | `Available` | `server/services/iso42001PostgresService.ts`, `src/data/iso42001MasterData.ts`. |
| **SOC-2** | SOC 2 (Type 1 & Type 2) | Trust Services | **AVAILABLE** | `Available` | Trust Services Criteria CC1–CC9 seeded in master catalog. |
| **GDPR** | General Data Protection Regulation (EU) | Privacy Law | **AVAILABLE** | `Available` | Articles 5–32 privacy obligations seeded in master data. |
| **DPDP-2023** | Digital Personal Data Protection Act 2023 (India) | Privacy Law | **AVAILABLE** | `Available` | `src/components/modules/DPDPActComplianceModule.tsx`, complete statutory crosswalk. |
| **MAS-TRM** | MAS Technology Risk Management Guidelines (Singapore)| Banking / FinTech | **AVAILABLE** | `Available` | `server/services/regulatory/MASRegulatorySourceAdapter.ts`. |
| **NIST-CSF** | NIST Cybersecurity Framework 2.0 | Security Baseline | **AVAILABLE** | `Available` | Core Functions (GV, ID, PR, DE, RS, RC) mapped in Unified Control Engine. |
| **HIPAA** | HIPAA Security & Privacy Rules | Healthcare (US) | **IN_DEVELOPMENT** | `In development` | Crosswalk seeds exist in UCME; dedicated healthcare module in progress. |
| **PCI-DSS** | PCI-DSS v4.0 | Payment Security | **IN_DEVELOPMENT** | `In development` | Cardholder data requirements seeded; full ROC workflow in development. |
| **NIST-800-53** | NIST SP 800-53 Rev. 5 | Federal Security | **IN_DEVELOPMENT** | `In development` | Control catalog mappings in progress under Unified Control Mapping Engine. |
| **CIS-CONTROLS**| CIS Critical Security Controls v8 | Defensive Baseline | **IN_DEVELOPMENT** | `In development` | Implementation Group (IG1/IG2/IG3) seeds mapped in repository. |
| **ISO-22301** | ISO 22301:2019 | Business Continuity | **PLANNED** | `Roadmap – not yet available` | Confirmed in platform roadmap documentation. |
| **CSA-STAR** | CSA Cloud Controls Matrix (CCM v4) | Cloud Security | **PLANNED** | `Roadmap – not yet available` | Confirmed in platform roadmap documentation. |

---

## 3. COPY DEVIATIONS LOG (BRIEF VS. VERIFIED REALITY)

| Section | Brief Copy / Proposed Statement | Published Copy (Adjusted for Truthfulness) | Reason for Deviation | Repository Evidence |
|---|---|---|---|---|
| **Trust Strip** | "Enterprise-grade security and bank-level encryption" | "Enterprise Role-Based Access Control & Multi-Tenant Data Isolation" | Wording rule prohibits superlative "bank-level" and vague "enterprise-grade"; replaced with specific technical mechanisms. | Section 1.3; `server/rbac/permissions.ts` |
| **Frameworks** | Implied all 14 frameworks are currently available in production. | Explicitly partitioned: 8 **Available**, 4 **In development**, 2 **Roadmap – not yet available**. | Truthfulness outranks marketing. Features must not be claimed before code is active. | Section 1.1; `src/data/frameworkMasterCatalogData.ts` |
| **AI Guardian** | "Real-time automated employee AI monitoring and enforcement" | "SKANDA AI Guardian: Enterprise AI data loss monitoring and telemetry governance (Roadmap / In Development)" | Capability locks are active in Gate 3b; employee monitoring is strictly disabled by privacy standard. | `docs/ai-guardian/EMPLOYEE_MONITORING_PRIVACY_STANDARD.md` |
| **Product Preview** | Implied live interactive preview of customer tenant. | Static typed fixture with prominent visible label: `"Product preview – illustrative data"`. | Never display real customer data or imply live telemetry on public page. | Section 6.3; `src/components/landing/ProductPreviewFrame.tsx` |
| **Certifications** | Generic claim of "Certified compliance" or audit pass. | "Assists your team from first question to audit readiness." | Platform is a management tool, not an accredited certification body. | Section 1.3; RFC 2119 compliance guidelines |
