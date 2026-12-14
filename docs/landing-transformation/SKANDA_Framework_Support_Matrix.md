# SKANDA ENTERPRISE GRC PLATFORM
## PUBLIC LANDING PAGE TRANSFORMATION (STAGE 0)
### FRAMEWORK SUPPORT MATRIX & EVIDENCE REGISTER

**Document Identifier:** `SKANDA-S0-DOC-004`  
**Execution Reference:** `SKANDA-LPT-STAGE-0`  
**Parent Directive:** `SKANDA – STAGE 0: ENTERPRISE FRONTEND BASELINE AND REPOSITORY INTELLIGENCE – DIRECTIVE (v2)`  
**Scope:** Verification of Fourteen Compliance Frameworks, Standards, and Regulations  
**Security Classification:** Highly Confidential – Internal Technical Architecture  
**Authoritative Database (`data/skanda.sqlite`) SHA-256:** `BB650343F518D2AE8AE961A6C9553167ED53DC72EB5CA740956B0EB978359857` (LOCKED & PROTECTED)  
**Human Approver Field:** `PENDING – AWAITING OWNER, LEGAL AND SECURITY REVIEW`

---

## 1. LEGAL & GOVERNANCE DISCLAIMER

> [!IMPORTANT]
> **Framework Support is Not Certification:** The presence of a framework in SKANDA indicates that the platform contains structured requirements, control mappings, assessment questionnaires, and evidence collection workflows to support an organization's compliance efforts. SKANDA is a management software platform and NOT an accredited certification body, auditing firm, or legal counsel. Using SKANDA does not independently confer certification, compliance, or exemption from regulatory penalties.

---

## 2. SUPPORT LADDER & CLASSIFICATION CRITERIA

In accordance with Section 6.4:
1. **`REGISTRY_ONLY`**: Framework identifier and metadata exist in repository constants or database tables without parsed requirement breakdowns.
2. **`REQUIREMENTS_LOADED`**: Specific requirement identifiers and clause structures are seeded in data files or migration scripts.
3. **`MAPPED`**: Loaded requirements are cross-mapped to universal internal controls with mapped relationship types.
4. **`WORKFLOW_SUPPORTED`**: Dedicated user-facing workflows, readiness calculators, and evidence collection interfaces exist.
5. **`TESTED`**: Automated tests pass against the framework workflow, verifying scoring, mapping, and lifecycle behavior.

**Public Availability Rule:** A framework is classified as **`AVAILABLE`** on the public landing page **ONLY** if it reaches `TESTED` with requirements and mappings active. Otherwise, it is classified as **`IN_DEVELOPMENT`** or **`PLANNED`**.

---

## 3. FOURTEEN FRAMEWORKS COMPREHENSIVE MATRIX

| Framework ID | Official Title | Legal / Governance Category | Stored Edition & Identifier Range | Requirement Count | Control Mappings & Crosswalk Source | Implementation Workflows | Seed / Migration Source | Automated Tests | Support Ladder Level | Public Status |
|---|---|---|---|---|---|---|---|---|---|---|
| **FW-01** | ISO/IEC 27001 | Certifiable Management System Standard | 2022 (Clauses 4–10, Annex A.5.1–A.8.34) | 93 controls (Annex A) + 4 clauses | Mapped to internal controls; crosswalk to SOC 2 & NIST CSF | `ComplianceWorkspace.tsx`, `ImplementationWorkflowModule.tsx` | `server/data/`, `src/data/frameworkMasterCatalogData.ts` | `tests/cross-framework-compliance-engine.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-02** | ISO/IEC 27701 | Certifiable Management System Standard (PIMS) | 2019 (Clauses 5–8, Annex A & B) | 31 PIMS controls | Cross-mapped to ISO 27001 and GDPR data subject rights | `ComplianceWorkspace.tsx` | `src/data/frameworkMasterCatalogData.ts` | `tests/cross-framework-compliance-engine.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-03** | ISO/IEC 42001 | Certifiable Management System Standard (AIMS) | 2023 (Clauses 4–10, Annex A.2–A.10) | 38 AI controls | AI Risk Assessment, model registry mapping | `src/components/modules/ISO42001Workbench.tsx` | `server/services/iso42001PostgresService.ts`, `src/data/iso42001MasterData.ts` | `tests/iso42001-compliance-revalidation.test.ts` (11 passed) | `TESTED` | **AVAILABLE** |
| **FW-04** | SOC 2 | Attestation Report (AICPA Trust Services Criteria) | 2017 TSC / 2022 (CC1.1–CC9.9, A, C, PI, P) | 61 criteria (Security common criteria) | Mapped to ISO 27001 Annex A controls | `Auditor3LoDPortal.tsx`, `AuditorDigitalBinderService.ts` | `src/data/frameworkMasterCatalogData.ts` | `tests/live-monitoring-rbac.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-05** | GDPR | Binding Statutory Law (Regulation (EU) 2016/679) | 2016/679 (Articles 5–32) | 28 statutory obligations | Mapped to privacy notice, consent, breach ledger, DPO tasks | `ComplianceWorkspace.tsx`, `DPDPActComplianceModule.tsx` | `src/data/frameworkMasterCatalogData.ts` | `tests/cross-framework-compliance-engine.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-06** | DPDP Act | Binding Statutory Law (Republic of India) | 2023 (Sections 4–16) | 16 core statutory principles | Consent Manager, Data Principal rights, breach notice | `src/components/modules/DPDPActComplianceModule.tsx` | `server/services/DpdpPrivacyEngineService.ts` | `tests/cross-framework-compliance-engine.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-07** | MAS TRM | Regulatory Sector Guidance (Singapore) | 2021 Guidelines (Sections 3–14) | 48 technology risk requirements | Mapped to zero-trust, cyber hygiene, critical systems register | `MASBoardRiskCommitteeDeck.tsx`, `MASCriticalSystemsRegister.tsx` | `server/services/regulatory/MASRegulatorySourceAdapter.ts` | `tests/governance-foundation.test.ts` | `TESTED` | **AVAILABLE** |
| **FW-08** | NIST CSF | Voluntary Guidance Control Framework | Version 2.0 (Functions: GV, ID, PR, DE, RS, RC) | 106 subcategories | Mapped to ISO 27001:2022 and SOC 2 CC | `ComplianceWorkspace.tsx`, `UnifiedControlMappingEngine` | `server/services/controlMapping/` | `tests/control-mapping/readiness-engine.test.ts` | `TESTED` | **AVAILABLE** (with stated limitation) |
| **FW-09** | HIPAA | Binding Statutory Law (45 CFR Parts 160/164) | Security & Privacy Rules | 42 implementation specifications seeded | Partial mapping to access controls and audit logging | `ComplianceWorkspace.tsx` (generic) | `server/services/controlMapping/` (seed only) | None dedicated | `MAPPED` | **IN_DEVELOPMENT** |
| **FW-10** | PCI DSS | Industry Standard Enforced by Contract | Version 4.0 (Requirements 1–12) | 64 principal requirements | Cardholder data environment (CDE) controls seeded | Dedicated ROC workflow in development | `src/data/frameworkMasterCatalogData.ts` (partial) | None dedicated | `MAPPED` | **IN_DEVELOPMENT** |
| **FW-11** | NIST SP 800-53 | Federal Information Security Guideline | Revision 5 (Control Families AC–SR) | 20 control families | Crosswalk catalog seeded in UCME | Control crosswalk explorer | `server/services/controlMapping/` | `tests/control-mapping/api-and-services.test.ts` | `MAPPED` | **IN_DEVELOPMENT** |
| **FW-12** | CIS Controls | Voluntary Defensive Control Framework | Version 8 (Controls 1–18, IG1–IG3) | 18 top-level controls | IG1 safeguards mapped to basic cyber hygiene | Basic control checklist | Seed constants | None dedicated | `REQUIREMENTS_LOADED` | **IN_DEVELOPMENT** |
| **FW-13** | ISO 22301 | Certifiable Management System Standard (BCMS) | 2019 (Clauses 4–10) | N/A (Metadata only) | Roadmap mapping | None active | Roadmap register | None | `REGISTRY_ONLY` | **PLANNED** |
| **FW-14** | ISO 31000 / COBIT | Risk Management Guidance / Governance Framework | 2018 (ISO 31000) / 2019 (COBIT) | N/A (Metadata only) | Roadmap mapping | None active | Roadmap register | None | `REGISTRY_ONLY` | **PLANNED** |

---

## 4. OFFICIAL EDITION CURRENCY & LICENSING COMPLIANCE

1. **Official Edition Currency:**
   - ISO/IEC 27001:2022: Current official edition.
   - ISO/IEC 27701:2019: Current official edition.
   - ISO/IEC 42001:2023: Current official edition.
   - SOC 2: Aligned to 2017 Trust Services Criteria with 2022 revised points of focus.
   - NIST CSF 2.0: Reflects NIST 2.0 published February 2024.
   - DPDP Act 2023: Reflects Gazette publication August 2023.
   - Official editions confirmed from repository metadata records; external network live retrieval marked `NOT_VERIFIED` per invocation constraint.
2. **Intellectual Property & Licensing Rule:**
   - In strict compliance with Section 6.3, verbatim normative text of proprietary ISO/IEC standards is **NOT exposed** in landing page copy, public API responses, or documentation tables.
   - Only standard clause numbers, requirement counts, and official titles are published.

---

## 5. SUMMARY OF PUBLIC LANDING PAGE LABELS

The public landing page categorizes the 14 frameworks with clear, truthful status badges:
- **Available (8 Frameworks):** ISO/IEC 27001:2022, ISO/IEC 27701:2019, ISO/IEC 42001:2023, SOC 2, GDPR, DPDP Act 2023, MAS TRM, NIST CSF 2.0.
- **In Development (4 Frameworks):** HIPAA, PCI-DSS v4.0, NIST SP 800-53 Rev. 5, CIS Controls v8.
- **Roadmap – Not Yet Available (2 Frameworks):** ISO 22301:2019, ISO 31000 / COBIT.
