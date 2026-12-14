# SKANDA GUIDED GRC EXPERIENCE (AGX) — Template Governance Framework & Launch Templates

| Field | Value |
|---|---|
| Document ID | `AGX-2-TMPL-001` |
| Title | Governed Template Lifecycle, IP Licensing Policy & Launch Template Specifications |
| Phase | `[AGX-0]` Design / Target Delivery `[AGX-2]` |
| Status | Approved Design Specification |
| Author Role | SKANDA CTO & Principal Enterprise Software Architect |
| Governing Document | Programme Charter (v2) Section 6 |

---

## 1. Template Governance Lifecycle

All policy templates provided within Skanda are formal, governed artifacts. They are subjected to the same rigor as safety-critical software.

```
+------------+       +-------------------------+       +-------------------+
|  1. DRAFT  | ----> | 2. LEGAL/STANDARDS REV  | ----> |  3. PEER REVIEW   |
+------------+       +-------------------------+       +-------------------+
                                                                 |
                                                                 v
+---------------+       +-------------------------+    +-------------------+
| 5. DEPRECATED | <---- |      5. PUBLISHED       | <--| 4. DUAL APPROVAL  |
|  (Append-Only)|       | (Immutable Version Seal)|    | (Lead GRC + Legal)|
+---------------+       +-------------------------+    +-------------------+
```

### 1.1 Lifecycle States
1. **DRAFT:** Template authored by GRC Architect. Editable. Not accessible to tenants.
2. **LEGAL/STANDARDS REVIEW:** Rigorous review verifying standard alignment, statutory accuracy, and IP licensing posture.
3. **PEER REVIEW:** Independent review by second GRC practitioner assessing usability, variable coverage, and gap handling.
4. **APPROVED (Dual Four-Eyes Sign-off):** Formally signed by Lead GRC Architect and Legal Counsel.
5. **PUBLISHED:** Template version is immutable. Assigned a cryptographic digest (SHA-256). Active for tenant draft generation.
6. **DEPRECATED:** Replaced by newer version. Existing tenant drafts retain reference to original immutable version.

---

## 2. Intellectual Property (IP) & Licensing Compliance

ISO standards (such as ISO/IEC 27001, ISO/IEC 27002, ISO/IEC 42001) are copyright-protected by the International Organization for Standardization (ISO) and national standard bodies (e.g. BSI, ANSI, DIN). Unauthorized reproduction of verbatim normative text constitutes copyright infringement.

### 2.1 Licensing Classifications

| Classification | Meaning | Permitted Usage |
|---|---|---|
| **`IDENTIFIERS_ONLY`** | Only standard numbers, clause numbers, and standardized titles are cited (e.g., "Clause 5.2 Policy", "Control A.8.2 Privileged Access"). | Standard referencing, mapping tables, UI labels. |
| **`PARAPHRASE_ONLY`** | Normative concepts are explained strictly in original, synthetic, plain-language wording authored by Skanda GRC team. | Guidance notes, beginner terminology, tooltips, questionnaire help text. |
| **`ORIGINAL_POLICY_TEXT`**| Operational policy commitments, procedure steps, and guidelines written by Skanda for tenant adoption. | Body copy of policy templates, procedure walkthroughs, checklists. |

**Strict Prohibition:** Verbatim quotes of ISO standard clause requirements longer than standard titles are strictly prohibited in all templates and database seed data.

---

## 3. Launch Template Specifications

In accordance with Section 6 of the Charter, AGX delivers three core launch templates:

---

### 3.1 Launch Template 1: Information Security Policy
* **Template Identifier:** `TMPL_ISO27001_CLAUSE_5_2_INFOSEC_POLICY`
* **Version:** `1.0.0`
* **Governing Standard:** ISO/IEC 27001:2022 Clause 5.2 (Information security policy)
* **Licensing Classification:** `ORIGINAL_POLICY_TEXT` with `IDENTIFIERS_ONLY` clause references.
* **Target Audience:** All company personnel, contractors, and external auditors.
* **Required Inputs:**
  * `tenant.legalEntityName` (string)
  * `tenant.chiefInformationSecurityOfficer.name` (string)
  * `tenant.chiefInformationSecurityOfficer.title` (string)
  * `tenant.chiefInformationSecurityOfficer.email` (string)
  * `answers.annual_review_month` (string)
  * `answers.risk_appetite_level` (string: `'LOW'` | `'MODERATE'` | `'BALANCED'`)
* **Optional Inputs:**
  * `tenant.tradingName` (string)
  * `answers.security_committee_exists` (boolean)
* **Structure & Key Clauses:**
  1. **Purpose & Scope:** Defines commitment to confidentiality, integrity, and availability across all systems operating within the ISMS boundary.
  2. **Management Commitment:** Top management statement signed by executive leadership committing resources, training, and governance oversight.
  3. **Information Security Objectives:** Framework for establishing measurable security objectives aligned with business strategy.
  4. **Roles & Responsibilities:** Explicit accountability assigned to CISO, Information Asset Owners, Line Managers, and all Employees.
  5. **Policy Compliance & Disciplinary Consequences:** Mandatory compliance expectation and reference to HR disciplinary procedures.
  6. **Review & Continual Improvement:** Mandatory annual review cycle or upon significant infrastructure change.

---

### 3.2 Launch Template 2: Access Control Policy
* **Template Identifier:** `TMPL_ISO27001_ANNEX_A_ACCESS_CONTROL`
* **Version:** `1.0.0`
* **Governing Standards:** ISO/IEC 27001:2022 Controls:
  * A.5.15 (Access control)
  * A.8.2 (Privileged access rights)
  * A.8.3 (Information access restriction)
  * A.8.4 (Access to source code)
  * A.8.5 (Secure authentication)
* **Licensing Classification:** `ORIGINAL_POLICY_TEXT` with `IDENTIFIERS_ONLY` control references.
* **Target Audience:** System Administrators, Developers, DevOps Engineers, and End Users.
* **Required Inputs:**
  * `tenant.legalEntityName` (string)
  * `answers.mfa_enforced_everywhere` (boolean)
  * `answers.password_manager_mandated` (boolean)
  * `answers.password_minimum_length` (number, default: 14)
  * `answers.access_review_frequency` (string: `'MONTHLY'` | `'QUARTERLY'` | `'BIANNUAL'`)
  * `answers.privileged_access_management_tool` (string)
* **Structure & Key Clauses:**
  1. **Principle of Least Privilege & Need-to-Know:** Zero default access; role-based access control (RBAC); strict segregation between staging and production environments.
  2. **User Registration & Deregistration:** Formal onboarding approval; immediate deprovisioning within 24 hours of employee departure.
  3. **Privileged Access Management (PAM):** Restricting administrator credentials; prohibiting shared generic accounts (`root`, `admin`); requiring just-in-time (JIT) access and multi-party approval for production changes.
  4. **Authentication Standards:** Mandatory Multi-Factor Authentication (MFA / FIDO2 / TOTP) across all SaaS and cloud console access; phishing-resistant credentials for engineers.
  5. **Periodic Access Reviews:** Formal quarterly access certification conducted by asset owners; immediate revocation of orphaned accounts.
  6. **Source Code & Sensitive Data Access:** Network-level restrictions, branch protection rules, and signed commit requirements.

---

### 3.3 Launch Template 3: Incident Response Procedure
* **Template Identifier:** `TMPL_ISO27001_ANNEX_A_INCIDENT_MANAGEMENT`
* **Version:** `1.0.0`
* **Governing Standards:** ISO/IEC 27001:2022 Controls:
  * A.5.24 (Information security incident management planning and preparation)
  * A.5.25 (Assessment and decision on information security events)
  * A.5.26 (Response to information security incidents)
  * A.5.27 (Learning from information security incidents)
  * A.5.28 (Collection of evidence)
  * Statutory Alignment: GDPR Article 33 (72h supervisory breach notification); India CERT-In Directions (6h reporting).
* **Licensing Classification:** `ORIGINAL_POLICY_TEXT` with `IDENTIFIERS_ONLY` control references.
* **Target Audience:** Computer Security Incident Response Team (CSIRT), Engineering, Legal, and Public Relations.
* **Required Inputs:**
  * `tenant.legalEntityName` (string)
  * `tenant.jurisdiction` (string)
  * `answers.incident_reporting_channel` (string: email/Slack webhook)
  * `answers.incident_coordinator_role` (string)
  * `answers.external_forensic_retainer` (string or 'None')
  * `answers.subject_to_gdpr` (boolean)
  * `answers.subject_to_cert_in` (boolean)
* **Structure & Key Clauses:**
  1. **Incident Definition & Severity Classification:** Four-tier classification matrix (Sev-1 Critical Data Breach, Sev-2 Major Service Disruption, Sev-3 Minor Security Event, Sev-4 Low / Near Miss).
  2. **Detection & Immediate Internal Reporting:** 24/7 internal reporting channel; mandatory reporting for all staff within 1 hour of suspicion.
  3. **Triage & Incident Response Team Activation:** Incident Commander appointment; communication silence protocols; establishing secure out-of-band communication channel.
  4. **Containment, Eradication & Recovery:** System isolation steps; forensic memory and disk imaging prior to rebooting; validation of clean state before service restoration.
  5. **Forensic Evidence Preservation (Chain of Custody):** Strict timestamped log retention; legal hold instructions; cryptographic hashing of forensic dumps.
  6. **Statutory & Regulatory Notification Timelines:**
     * GDPR Breach Notification: 72 hours to lead supervisory authority if risk to rights and freedoms of individuals.
     * India CERT-In Notification: 6 hours for mandatory reportable cyber incidents.
     * Customer Contractual Notification: Specific notification deadlines under Data Processing Agreements (DPAs).
  7. **Post-Incident Review & Root Cause Analysis (Blameless Post-Mortem):** Mandatory post-incident review within 5 business days; creation of nonconformity records in Skanda for corrective action tracking.

---

## 4. Template Metadata & Version Manifest Schema

Templates are stored in the database in `agx_templates` and versioned in `agx_template_versions`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "AgxTemplateVersionManifest",
  "type": "object",
  "properties": {
    "templateId": { "type": "string", "pattern": "^TMPL_[A-Z0-9_]+$" },
    "version": { "type": "string", "pattern": "^[0-9]+\\.[0-9]+\\.[0-9]+$" },
    "title": { "type": "string" },
    "licensingClassification": { 
      "type": "string", 
      "enum": ["IDENTIFIERS_ONLY", "PARAPHRASE_ONLY", "ORIGINAL_POLICY_TEXT"] 
    },
    "frameworkMappings": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "standard": { "type": "string" },
          "clauseOrControl": { "type": "string" },
          "relationship": { "type": "string", "enum": ["DIRECT_CONFORMANCE", "SUPPORTING"] }
        },
        "required": ["standard", "clauseOrControl", "relationship"]
      }
    },
    "governanceSignOff": {
      "leadGrcArchitect": { "type": "string" },
      "legalCounsel": { "type": "string" },
      "signedAt": { "type": "string", "format": "date-time" },
      "contentSha256": { "type": "string", "pattern": "^[a-f0-9]{64}$" }
    }
  },
  "required": ["templateId", "version", "title", "licensingClassification", "frameworkMappings", "governanceSignOff"]
}
```
