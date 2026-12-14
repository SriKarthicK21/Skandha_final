# SKANDA QUESTION BANK CATALOG — Enterprise Industry & Framework Packs

| Metadata Field | Value |
|---|---|
| Program | SKANDA Adaptive Tenant Onboarding & Organisational Discovery Engine (v2) |
| Phase | `[ONB-4]` Enterprise Dynamic Questionnaire & Organizational Assessment Engine |
| Document ID | `SKD-ONB-QBC-001` |
| Governing Directive | `docs/skanda-onboarding/ONB_4_PHASE_DIRECTIVE.md` (Section 4 & Section 7.1) |
| Author | Principal Enterprise SaaS Architect, Principal Information Security & Compliance Auditor |
| Content Review Status | **UNREVIEWED** (Provisional baseline pending formal legal and regulatory sign-off) |
| Date | 2026-11-19 |
| Status | **AUTHORITATIVE QUESTION BANK CATALOG SPECIFICATION** |

---

## 1. Catalog Architecture & Governance Invariants

The Skanda Dynamic Questionnaire Question Bank provides standardized, modular question packs organized into two primary dimensions:
1. **Industry Discovery Packs (13 Packs):** Assess sector-specific operational risk, regulatory compliance environments, specialized operational assets (e.g. medical devices, OT/SCADA, cardholder environments), and data processing characteristics.
2. **Framework Alignment Packs (6 Packs):** Map directly to authoritative standards and regulatory statutes, establishing baseline control maturity, risk indicators, and gap discovery across 5 distinct, unmingled dimensions.

### 1.1 Invariants & Truthfulness Rules
* **Review Status Flag:** All questions in this catalog carry a strict status label of **`UNREVIEWED`**. No claim of formal accredited certification readiness or legal adequacy is made or implied.
* **Scope Classification:** Each question is explicitly classified into one of three scopes:
  * `PRIMARY`: Essential for core scoping and baseline risk posture.
  * `SECONDARY`: In-depth discovery conditioned on organizational size, operations, or prior responses.
  * `INFORMATIONAL`: Contextual profiling without maturity scoring weight.
* **Separation of Concerns:** Questions evaluate self-declared organizational practices. In accordance with Directive Section 4.5 and Decision DEC-02, question responses never directly determine control effectiveness or certified compliance status.

---

## 2. Industry Question Packs Catalog (13 Packs)

### 2.1 Pack Index & Metadata
| Pack ID | Industry Name | Scope Model | Questions Count | Targeted Editions & Standards |
|---|---|---|:---:|---|
| `pack-ind-tech-saas-v1` | Technology & SaaS | Multi-Tier | 6 | Cloud Security Alliance CCM v4, SOC 2 Type II, ISO 27001:2022 |
| `pack-ind-healthcare-v1` | Healthcare & Life Sciences | High-Assurance | 7 | HIPAA Security Rule (45 CFR § 164), HITECH, FDA 21 CFR Part 11 |
| `pack-ind-financial-v1` | Banking, Financial Services & Insurance (BFSI) | High-Assurance | 6 | PCI DSS v4.0.1, GLBA (16 CFR 314), FFIEC CAT |
| `pack-ind-retail-v1` | Retail & E-Commerce | Commercial | 5 | PCI DSS v4.0.1, FTC Safeguards Rule |
| `pack-ind-manufacturing-v1` | Manufacturing & Industrial | Operational | 5 | ISA/IEC 62443 (OT/ICS Security), NIST SP 800-82r3 |
| `pack-ind-telecom-v1` | Telecommunications | Critical Infra | 5 | 3GPP Security, FCC CPNI Regulations, ISO 27011 |
| `pack-ind-energy-v1` | Energy & Utilities | Critical Infra | 5 | NERC CIP (CIP-002 through CIP-014), IEC 62351 |
| `pack-ind-government-v1` | Government & Public Sector | Public Sector | 5 | NIST SP 800-53 Rev. 5, FedRAMP Rev. 5, FISMA |
| `pack-ind-education-v1` | Education & EdTech | Regulated | 5 | FERPA (34 CFR Part 99), COPPA (16 CFR Part 312) |
| `pack-ind-profservices-v1` | Professional Services & Legal | Corporate | 5 | ABA Model Rules (Rule 1.6), ISO 27001:2022 A.5.33 |
| `pack-ind-media-v1` | Media & Entertainment | Creative | 5 | TPN (Trusted Partner Network) Content Security v5.1 |
| `pack-ind-logistics-v1` | Transportation & Logistics | Supply Chain | 5 | C-TPAT Security Criteria, ISO 28000:2022 |
| `pack-ind-nonprofit-v1` | Non-Profit & NGO | Public Benefit | 5 | Donor Privacy Best Practices, IRS Form 990 Sch O |

---

### 2.2 Detailed Industry Pack Inventories

#### 2.2.1 Technology & SaaS (`pack-ind-tech-saas-v1`)
* **ID:** `tech_cloud_architecture` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What is your primary production deployment architecture?"
  * *Options:* Multi-tenant public cloud, Dedicated VPC, Hybrid, Bare-metal/Colocation.
* **ID:** `tech_deployment_frequency` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "How frequently do you deploy software updates to production?"
  * *Options:* Multiple times per day, Weekly/Bi-weekly, Monthly or less.
* **ID:** `tech_cicd_security` | **Type:** `MULTI_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "Which automated security checks are integrated into your CI/CD pipeline?"
  * *Options:* SAST, DAST, SCA/Dependency scanning, Container scanning, Secrets detection.
* **ID:** `tech_tenancy_isolation` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "How is customer tenant data separated at rest in your primary datastore?"
  * *Options:* Separate databases, Separate schemas, Row-level tenant ID partitioning, Shared tables.
* **ID:** `tech_api_exposure` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Does your platform expose public APIs or programmatic developer interfaces?"
* **ID:** `tech_rate_limiting` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Are automated rate-limiting, WAF rules, and DDoS protections enforced on all public API endpoints?"
  * *Condition:* `tech_api_exposure == true`

#### 2.2.2 Healthcare & Life Sciences (`pack-ind-healthcare-v1`)
* **ID:** `hc_phi_handling` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Does your organization create, receive, maintain, or transmit Protected Health Information (PHI) or Electronic PHI (ePHI)?"
* **ID:** `hc_baa_execution` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are formal Business Associate Agreements (BAAs) executed with all third-party vendors with potential access to PHI?"
  * *Condition:* `hc_phi_handling == true`
* **ID:** `hc_ehr_integration` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Does your platform integrate directly with Electronic Health Record (EHR) systems via HL7, FHIR, or SMART-on-FHIR?"
* **ID:** `hc_phi_encryption` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What standard of encryption is enforced for all stored ePHI databases, backups, and message queues?"
  * *Options:* AES-256 with customer-managed keys, AES-256 platform-managed, TLS in transit only, No encryption.
  * *Condition:* `hc_phi_handling == true`
* **ID:** `hc_medical_devices` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Does your product include connected medical devices (IoMT) or Software as a Medical Device (SaMD)?"
* **ID:** `hc_clinical_trials` | **Type:** `BOOLEAN` | **Scope:** `INFORMATIONAL`
  * *Text:* "Does your organization conduct or support human subject clinical research governed by GCP or 21 CFR Part 11?"
* **ID:** `hc_emergency_access` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is a documented and audited 'Break-Glass' emergency access protocol established for critical patient health records?"
  * *Condition:* `hc_phi_handling == true`

#### 2.2.3 Banking, Financial Services & Insurance (`pack-ind-financial-v1`)
* **ID:** `fin_cardholder_data` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Does your organization store, process, or transmit cardholder data (PAN, CVV, PIN)?"
* **ID:** `fin_pci_level` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What is your PCI DSS Merchant or Service Provider compliance tier?"
  * *Options:* Level 1 (QSA Audited ROC), Level 2 (SAQ-D), Level 3, Level 4 / SAQ-A.
  * *Condition:* `fin_cardholder_data == true`
* **ID:** `fin_regulatory_oversight` | **Type:** `MULTI_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "Which financial regulatory bodies have direct supervisory jurisdiction over your operations?"
  * *Options:* SEC/FINRA, OCC/Fed/FDIC, FCA (UK), MAS (Singapore), RBI (India), BaFin (Germany).
* **ID:** `fin_fraud_monitoring` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are automated, real-time transaction monitoring and anomaly detection controls deployed to detect fraudulent activities?"
* **ID:** `fin_hsms_deployed` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Are Dedicated Hardware Security Modules (HSMs) with FIPS 140-2 Level 3+ certification used for cryptographic key management?"
* **ID:** `fin_glba_safeguards` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Has a qualified individual been formally designated to oversee the GLBA Safeguards Information Security Program?"

---

## 3. Framework Question Packs Catalog (6 Packs)

### 3.1 Targeted Editions & Clause Matrices

```
+---------------------------------------------------------------------------------------+
| SKANDA FRAMEWORK PACK MAPPING MATRIX                                                  |
+----------------------+--------------------+---------------------+---------------------+
| Framework ID         | Standard Edition   | Authoritative Body  | Clauses Covered     |
+----------------------+--------------------+---------------------+---------------------+
| pack-fw-iso27001-v1  | ISO/IEC 27001:2022 | ISO / IEC JTC 1/SC27| Cl 4-10, Annex A.5-8|
| pack-fw-iso27701-v1  | ISO/IEC 27701:2019 | ISO / IEC JTC 1/SC27| Cl 5-8, PII Add-ons |
| pack-fw-iso42001-v1  | ISO/IEC 42001:2023 | ISO / IEC JTC 1/SC42| Cl 4-10, Annex A    |
| pack-fw-soc2-v1      | 2017 TSC w/ 2022   | AICPA               | CC1-CC9, Conf, Avail|
| pack-fw-gdpr-v1      | Reg (EU) 2016/679  | European Parliament | Arts 5, 6, 12-22, 32|
| pack-fw-dpdp-v1      | Act No. 22 of 2023 | Parliament of India | Sec 4-16, SDF Sec 10|
+----------------------+--------------------+---------------------+---------------------+
```

---

### 3.2 Framework Question Packs Inventory

#### 3.2.1 ISO/IEC 27001:2022 (`pack-fw-iso27001-v1`)
* **ID:** `iso27001_isms_scope` | **Type:** `TEXT` | **Scope:** `PRIMARY`
  * *Text:* "Provide the formal boundary and scope statement of your Information Security Management System (ISMS)."
  * *Mapping:* ISO/IEC 27001:2022 Clause 4.3.
* **ID:** `iso27001_sec_policy` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Has executive management approved an overarching Information Security Policy that is communicated to all employees?"
  * *Mapping:* ISO/IEC 27001:2022 Clause 5.2.
* **ID:** `iso27001_risk_assessment_methodology` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "Which formal risk assessment methodology is utilized across the organization?"
  * *Options:* ISO/IEC 27005 compliant, NIST SP 800-30, Qualitative matrix, Ad-hoc / informal.
  * *Mapping:* ISO/IEC 27001:2022 Clause 6.1.2.
* **ID:** `iso27001_asset_inventory` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is an authoritative inventory of information and associated assets identified, maintained, and assigned to designated owners?"
  * *Mapping:* ISO/IEC 27001:2022 Annex A Control 5.9.
* **ID:** `iso27001_access_control` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are user access rights provisioned according to the principle of least privilege, with periodic quarterly access recertifications?"
  * *Mapping:* ISO/IEC 27001:2022 Annex A Control 5.15, 5.18.
* **ID:** `iso27001_supplier_relationships` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are information security requirements formally established and agreed upon with all third-party suppliers and cloud service providers?"
  * *Mapping:* ISO/IEC 27001:2022 Annex A Control 5.19, 5.20.
* **ID:** `iso27001_incident_management` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is there a documented incident management procedure ensuring detection, escalation, root-cause analysis, and reporting of security events?"
  * *Mapping:* ISO/IEC 27001:2022 Annex A Control 5.24, 5.26.
* **ID:** `iso27001_internal_audit` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Does an independent internal audit program evaluate ISMS conformance at planned intervals of at least once per year?"
  * *Mapping:* ISO/IEC 27001:2022 Clause 9.2.

#### 3.2.2 ISO/IEC 27701:2019 Privacy Information Management (`pack-fw-iso27701-v1`)
* **ID:** `iso27701_role` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What is your organization's primary privacy governance role under ISO/IEC 27701:2019?"
  * *Options:* PII Controller only, PII Processor only, Both Joint Controller and Processor.
  * *Mapping:* ISO/IEC 27701:2019 Clause 5.2.
* **ID:** `iso27701_privacy_officer` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Has a designated Data Protection Officer (DPO) or Data Privacy Officer been appointed to oversee privacy governance?"
  * *Mapping:* ISO/IEC 27701:2019 Clause 6.3.2.
* **ID:** `iso27701_dsar_process` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is a documented process established to log, verify, and resolve Data Subject Access Requests (DSARs) within mandated statutory timeframes?"
  * *Mapping:* ISO/IEC 27701:2019 Clause 7.3.
* **ID:** `iso27701_pia_process` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are Privacy Impact Assessments (PIAs / DPIAs) conducted prior to initiating new personal data processing activities?"
  * *Mapping:* ISO/IEC 27701:2019 Clause 7.2.5.
* **ID:** `iso27701_cross_border` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are personal data cross-border transfers safeguarded by standard contractual clauses (SCCs) or approved adequacy mechanisms?"
  * *Mapping:* ISO/IEC 27701:2019 Clause 7.5.

#### 3.2.3 ISO/IEC 42001:2023 Artificial Intelligence Management System (`pack-fw-iso42001-v1`)
* **ID:** `iso42001_aims_policy` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Has executive leadership formally approved an Artificial Intelligence Management System (AIMS) Policy defining ethical and trustworthy AI principles?"
  * *Mapping:* ISO/IEC 42001:2023 Clause 5.2.
* **ID:** `iso42001_ai_impact_assessment` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are formal AI System Impact Assessments conducted to evaluate risks regarding fairness, bias, transparency, and safety for individuals and society?"
  * *Mapping:* ISO/IEC 42001:2023 Clause 6.1.2 & Annex B.
* **ID:** `iso42001_data_provenance` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is data provenance, lineage, and licensing documented and audited for all training, validation, and testing datasets?"
  * *Mapping:* ISO/IEC 42001:2023 Annex A Control A.7.2.
* **ID:** `iso42001_human_oversight` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What level of human oversight is engineered into autonomous and AI-assisted decision-making workflows?"
  * *Options:* Human-in-the-loop (mandatory approval), Human-on-the-loop (real-time monitoring/override), Human-in-command, Fully autonomous.
  * *Mapping:* ISO/IEC 42001:2023 Annex A Control A.8.4.
* **ID:** `iso42001_model_transparency` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are system documentation, model cards, and explainability mechanisms maintained to inform stakeholders about AI capabilities and limitations?"
  * *Mapping:* ISO/IEC 42001:2023 Annex A Control A.9.

#### 3.2.4 AICPA SOC 2 (2017 Trust Services Criteria) (`pack-fw-soc2-v1`)
* **ID:** `soc2_tsc_categories` | **Type:** `MULTI_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "Which Trust Services Criteria categories are within your target SOC 2 examination scope?"
  * *Options:* Security (Common Criteria), Availability, Confidentiality, Processing Integrity, Privacy.
  * *Mapping:* AICPA 2017 TSC CC1-CC9.
* **ID:** `soc2_change_management` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are all infrastructure and software changes subjected to formal peer review, automated testing, and management authorization prior to production release?"
  * *Mapping:* AICPA 2017 TSC CC8.1.
* **ID:** `soc2_mfa_enforcement` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is Multi-Factor Authentication (MFA) strictly enforced for all administrative and user access to production infrastructure and code repositories?"
  * *Mapping:* AICPA 2017 TSC CC6.1.
* **ID:** `soc2_logging_monitoring` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Are security event logs aggregated into a centralized SIEM with automated alert rules and 24/7 incident triage procedures?"
  * *Mapping:* AICPA 2017 TSC CC7.2.
* **ID:** `soc2_dr_testing` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Is disaster recovery failover and business continuity tested and validated at least annually against defined RTO and RPO metrics?"
  * *Condition:* `soc2_tsc_categories CONTAINS 'Availability'`
  * *Mapping:* AICPA 2017 TSC A1.2.

#### 3.2.5 European Union GDPR (Regulation 2016/679) (`pack-fw-gdpr-v1`)
* **ID:** `gdpr_lawful_basis` | **Type:** `MULTI_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "Which lawful bases under Article 6 are formally documented for personal data processing activities?"
  * *Options:* Consent (Art 6(1)(a)), Contract performance (Art 6(1)(b)), Legal obligation (Art 6(1)(c)), Vital interests (Art 6(1)(d)), Legitimate interests (Art 6(1)(f)).
  * *Mapping:* EU GDPR Article 6.
* **ID:** `gdpr_ropa_maintained` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is an authoritative Record of Processing Activities (ROPA) under Article 30 maintained and kept up-to-date?"
  * *Mapping:* EU GDPR Article 30.
* **ID:** `gdpr_breach_notification` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is a documented breach response procedure capable of notifying supervisory authorities within 72 hours of becoming aware of a personal data breach?"
  * *Mapping:* EU GDPR Article 33.
* **ID:** `gdpr_dpo_appointed` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Has a Data Protection Officer been formally appointed pursuant to Article 37 criteria?"
  * *Mapping:* EU GDPR Article 37.

#### 3.2.6 India DPDP Act 2023 (`pack-fw-dpdp-v1`)
* **ID:** `dpdp_notice_consent` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is notice presented in English or any 8th Schedule language accompanying requests for consent with clear withdrawal mechanisms?"
  * *Mapping:* DPDP Act 2023 Section 5 & 6.
* **ID:** `dpdp_data_fiduciary_type` | **Type:** `SINGLE_CHOICE` | **Scope:** `PRIMARY`
  * *Text:* "What is your classification under the Digital Personal Data Protection Act, 2023?"
  * *Options:* Significant Data Fiduciary (SDF), Standard Data Fiduciary, Data Processor.
  * *Mapping:* DPDP Act 2023 Section 2(i) & Section 10.
* **ID:** `dpdp_sdf_dpo` | **Type:** `BOOLEAN` | **Scope:** `SECONDARY`
  * *Text:* "Has an India-resident Data Protection Officer reporting directly to the Board of Directors been appointed?"
  * *Condition:* `dpdp_data_fiduciary_type == 'Significant Data Fiduciary (SDF)'`
  * *Mapping:* DPDP Act 2023 Section 10(2)(a).
* **ID:** `dpdp_children_data` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Does your service process personal data of children (individuals under 18 years) or persons with disabilities?"
  * *Mapping:* DPDP Act 2023 Section 9.
* **ID:** `dpdp_grievance_redressal` | **Type:** `BOOLEAN` | **Scope:** `PRIMARY`
  * *Text:* "Is a readily accessible grievance redressal mechanism established to respond to Data Principal grievances within prescribed timelines?"
  * *Mapping:* DPDP Act 2023 Section 11.

---

## 4. Question Bank Maintenance & Governance Lifecycle

1. **Pack Immutability:** Once a pack version is published with its canonical SHA-256 hash, its questions, options, and conditions cannot be altered in-place.
2. **Deprecation Protocol:** If an authoritative regulation updates (e.g. ISO revisions or statutory amendments), the existing pack version is marked `DEPRECATED`, and a new major/minor pack version is authored.
3. **Carry-Forward Invariant:** In-flight assessments continue using their pinned pack version or apply the formal carry-forward transformation algorithm (`QUESTIONNAIRE_VERSIONING.md`) with explicit tenant confirmation.
