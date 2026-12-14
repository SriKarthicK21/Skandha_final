# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### PUBLIC COMMERCIAL CLAIMS REGISTER & COPY GOVERNANCE

**Document Identifier:** `SKANDA-S0-DOC-005`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Supersession Notice:** Formally supersedes and consolidates preliminary working drafts in `CLAIMS_REGISTER.md` into the canonical Directive v2 specification.  
**Security Classification:** Public Commercial Statements & Legal Review  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. CLAIMS GOVERNANCE RULES & CRITERIA

1. **Truthfulness Outranks Marketing:** Statements on public landing pages must reflect verified repository code and operational capabilities.
2. **Permission Categories:**
   - **`PERMITTED`**: Supported by `AVAILABLE` capability evidence. Clear, factual, and strictly truthful without qualification.
   - **`PERMITTED_WITH_WORDING`**: Permitted only when hedged with precise technical phrasing, excluding superlatives and unearned guarantees.
   - **`REQUIRES_OWNER_APPROVAL`**: Applies to commitments involving `IN_DEVELOPMENT` or `PLANNED` roadmap capabilities, pricing, or organizational SLAs.
   - **`EXCLUDED`**: Unsupported claims, unverified superlatives ("military-grade", "100% secure", "bank-grade"), fabricated testimonials, unverified uptime statistics, or claims of accredited certification.
3. **The Non-Certification Principle:** SKANDA is an enterprise management software platform. It must never claim to "certify" an entity or "guarantee" an audit pass.
4. **Information Exposure Guard:** Public copy must never reveal internal database schemas, API secrets, cryptographic key material, private routes, or tenant records.

---

## 2. PART A: CLAIMS EXTRACTED FROM EXISTING PUBLIC SURFACES

| Claim ID | Exact Published / Existing Text | Page Location | Origin | Underlying Capability / Evidence | Capability Status | Claim Permission | Permitted Public Wording | Reviewer Needed / Status |
|---|---|---|---|---|---|---|---|---|
| **LP-CL-001** | "Get compliant step by step — even if you have never done it before." | Hero Headline | `EXISTING_PAGE` | `src/components/onboarding/OnboardingWizard.tsx`, `CAP-GRC-01` | **AVAILABLE** | **PERMITTED** | "Get compliant step by step — even if you have never done it before." | Legal: PENDING |
| **LP-CL-002** | "SKANDA guides your team from the first question to audit readiness, and keeps you compliant after that." | Hero Subheadline | `EXISTING_PAGE` | `ImplementationWorkflowModule.tsx`, `CAP-GRC-01` | **AVAILABLE** | **PERMITTED_WITH_WORDING** | "SKANDA guides your team from the first question toward audit readiness, and supports continuous compliance monitoring after that." | Legal: PENDING |
| **LP-CL-003** | "Enterprise Role-Based Access Control" | Trust Strip (Card 1) | `EXISTING_PAGE` | `server/rbac/permissions.ts` (7 roles), `CAP-SEC-01` | **AVAILABLE** | **PERMITTED** | "Enterprise Role-Based Access Control (7 Canonical Roles)" | Security: PENDING |
| **LP-CL-004** | "Multi-Tenant Data Isolation" | Trust Strip (Card 2) | `EXISTING_PAGE` | `server/lib/tenantGuard.ts`, `CAP-SEC-03` | **AVAILABLE** | **PERMITTED** | "Multi-Tenant Data Isolation with Database Path Guards" | Security: PENDING |
| **LP-CL-005** | "Continuous Telemetry & Control Evaluation" | Trust Strip (Card 3) | `EXISTING_PAGE` | `server/services/liveMonitoring/`, `CAP-CC-01` | **AVAILABLE** | **PERMITTED_WITH_WORDING** | "Continuous Telemetry & Automated Control Evaluation (Seeded Connectors)" | Security: PENDING |
| **LP-CL-006** | "Cryptographic Evidence Chain of Custody" | Trust Strip (Card 4) | `EXISTING_PAGE` | `server/services/SecureEvidenceService.ts`, `CAP-GRC-05` | **AVAILABLE** | **PERMITTED** | "Cryptographic Evidence Chain of Custody (SHA-256 Digest Chains)" | Security: PENDING |
| **LP-CL-007** | "AI-Assisted Policy & Procedure Generation" | Trust Strip (Card 5) | `EXISTING_PAGE` | `server/policyGenerationRoutes.ts`, `CAP-GRC-04` | **AVAILABLE** | **PERMITTED_WITH_WORDING** | "AI-Assisted Policy & Procedure Drafting with Mandatory Human Sign-Off" | Legal: PENDING |
| **LP-CL-008** | "Compliance Management: Structured workflows, control mapping, and readiness tracking across multiple industry standards." | Capabilities (Card 1) | `EXISTING_PAGE` | `ComplianceWorkspace.tsx`, `CAP-GRC-01`, `FW-01..08` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; accurately describes readiness tracking. | Legal: PENDING |
| **LP-CL-009** | "Risk Management: Risk register, threat modeling, vulnerability tracking, and automated mitigation planning." | Capabilities (Card 2) | `EXISTING_PAGE` | `EnterpriseRiskIntelligenceEngine.ts`, `CAP-GRC-02` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; qualitative & risk register capabilities verified. | Security: PENDING |
| **LP-CL-010** | "Audit Management: Internal audit programs, sampling methodology, auditor portals, and digital audit packs." | Capabilities (Card 3) | `EXISTING_PAGE` | `AuditorDigitalBinderService.ts`, `CAP-GRC-03` | **AVAILABLE** | **PERMITTED_WITH_WORDING** | "Audit Management: Internal audit coordination, sampling workflows, auditor portals, and digital audit binders." | Legal: PENDING |
| **LP-CL-011** | "Policy & Document Management: Production-grade policy drafting, approval workflows with segregation of duties, and version history." | Capabilities (Card 4) | `EXISTING_PAGE` | `PolicyGovernanceEngine.ts`, `CAP-GRC-04`, `CAP-SEC-06` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; SoD and versioning verified by test. | Legal: PENDING |
| **LP-CL-012** | "Evidence Vault: Secure document storage, automated freshness checks, and tamper-evident audit trails." | Capabilities (Card 5) | `EXISTING_PAGE` | `SecureEvidenceService.ts`, `CAP-GRC-05` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; WORM digest chains verified. | Security: PENDING |
| **LP-CL-013** | "AI Governance & Security: Evaluate AI models against ISO/IEC 42001, manage AI risks, and govern safe organizational usage." | Capabilities (Card 6) | `EXISTING_PAGE` | `iso42001PostgresService.ts`, `CAP-AI-02`, `FW-03` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; 38 AI governance controls verified. | Security: PENDING |
| **LP-CL-014** | "SKANDA AI Copilot: Interactive assistance for policy drafting, control interpretation, and evidence verification with human-in-the-loop sign-off." | AI GRC Section | `EXISTING_PAGE` | `AICopilotWidget.tsx`, `CAP-AI-01` | **AVAILABLE** (with LLM config) | **PERMITTED_WITH_WORDING** | "SKANDA AI Copilot: Interactive assistance for policy drafting and control interpretation (requires configured LLM provider; human review mandatory)." | Legal: PENDING |
| **LP-CL-015** | "SKANDA AI Guardian: Enterprise AI data loss monitoring, telemetry schema governance, and privacy boundary enforcement." | AI GRC Section | `EXISTING_PAGE` | `docs/ai-guardian/`, `CAP-AI-03` | **IN_DEVELOPMENT** (Locked) | **REQUIRES_OWNER_APPROVAL** | "SKANDA AI Guardian: Enterprise AI data loss monitoring and telemetry governance (Roadmap / In Development)." Must carry visible Roadmap badge. | Owner: PENDING |
| **LP-CL-016** | "Continuous Telemetry & Drift Monitoring: Monitor control operating effectiveness, track evidence expiration, and detect configuration drift." | Continuous Compliance | `EXISTING_PAGE` | `LiveMonitoringPipeline.ts`, `CAP-CC-01..03` | **AVAILABLE** | **PERMITTED** | Exact copy permitted; telemetry pipeline verified by automated test. | Security: PENDING |

---

## 3. PART B: PROPOSED CLAIMS & MARKETPLACE REPRESENTATIONS

| Claim ID | Proposed Claim Text / Marketing Concept | Origin | Underlying Capability / Evidence | Capability Status | Claim Permission | Required Permitted Copy / Governing Constraint | Reviewer Needed / Status |
|---|---|---|---|---|---|---|---|
| **LP-CL-017** | "Guaranteed audit certification across ISO 27001 and SOC 2." | `V2_DIRECTIVE` | N/A | None (Third-party audit mandatory) | **EXCLUDED** | **STRICTLY PROHIBITED.** Platform assists readiness; accredited auditors issue certifications. | Legal: REJECTED |
| **LP-CL-018** | "Military-grade end-to-end encryption and unhackable database security." | Commercial Brief | TLS 1.3, AES-256-GCM (`CAP-SEC-05`) | **AVAILABLE** | **EXCLUDED** | **PROHIBITED SUPERLATIVE.** Permitted replacement: "Encrypted data in transit via TLS 1.3 and at-rest cryptographic protection." | Security: REJECTED |
| **LP-CL-019** | "Real-time employee keystroke and screen monitoring for AI data leaks." | Commercial Brief | AI Guardian (`CAP-AI-03`) | **IN_DEVELOPMENT** (Locked) | **EXCLUDED** | **STRICTLY PROHIBITED.** Employee monitoring is explicitly disabled under the platform privacy standard. | Legal: REJECTED |
| **LP-CL-020** | "Fully automated policy generation with zero human intervention required." | Commercial Brief | Policy Gen (`CAP-GRC-04`) | **AVAILABLE** | **EXCLUDED** | **PROHIBITED.** GRC governance standards mandate segregation of duties and human author sign-off. | Legal: REJECTED |
| **LP-CL-021** | "Comprehensive coverage across 14 global standards and laws." | `V2_DIRECTIVE` | `FW-01` through `FW-14` | 8 Available, 4 In Dev, 2 Roadmap | **PERMITTED_WITH_WORDING** | "Multi-Standard Framework Catalog supporting 14 standards and regulations across active, in-development, and roadmap tracks." | Legal: PENDING |
| **LP-CL-022** | "100% compliant with EU GDPR and Indian DPDP Act." | Commercial Brief | `FW-05`, `FW-06` | **AVAILABLE** | **EXCLUDED** | Legal compliance cannot be guaranteed by software. Permitted: "Equipped with mapped obligations and privacy workflows for GDPR and the DPDP Act." | Legal: PENDING |
| **LP-CL-023** | "99.99% platform uptime and SLA availability." | Commercial Brief | Production Hosting | `NOT_VERIFIABLE` | **REQUIRES_OWNER_APPROVAL** | Requires formal infrastructure SLA contract signed by platform operations owner. | Owner: PENDING |
| **LP-CL-024** | "Trusted by over 500 enterprise customers worldwide." | Commercial Brief | Customer Registry | `NOT_VERIFIABLE` | **EXCLUDED** | No public customer testimonials or logos authorized in repository. | Owner: REJECTED |

---

## 4. CONTRADICTIONS & ASSURANCE DATA RECONCILIATION

- **Contradiction `CON-001` (Assurance Reports vs. Independent Certification):**
  - *Finding:* Predecessor executive summaries frequently reference "Assurance Ratified" or "Assurance Level 4".
  - *Analysis:* These ratings are executor-produced engineering telemetry from local test execution and do not constitute independent SOC 2 Type 2 or ISO 27001 accredited certifications.
  - *Governance Enforcement:* The public landing page copy explicitly disclaims certification, defining SKANDA as an internal management operating system.
- **Contradiction `CON-002` (Employee Monitoring):**
  - *Finding:* Certain marketing drafts describe "Live Employee Monitoring".
  - *Analysis:* Contradicts `docs/ai-guardian/EMPLOYEE_MONITORING_PRIVACY_STANDARD.md`, which strictly locks and prohibits covert employee surveillance.
  - *Governance Enforcement:* All marketing statements referencing employee monitoring are permanently `EXCLUDED`.
