// ============================================================================
// SKANDA ENTERPRISE GRC: HIPAA SECURITY, PRIVACY & BREACH NOTIFICATION RULES
// Statutory Reference: 45 CFR Parts 160 and 164 (Omnibus Rule Consolidation)
// Public Domain U.S. Federal Regulations (HHS Office for Civil Rights)
// Path: src/data/hipaaMasterData.ts
// ============================================================================

export type HipaaRuleCategory =
  | 'ADMINISTRATIVE'
  | 'PHYSICAL'
  | 'TECHNICAL'
  | 'ORGANIZATIONAL_DOCS'
  | 'PRIVACY'
  | 'BREACH';

export type HipaaSpecType = 'REQUIRED' | 'ADDRESSABLE';

export interface HipaaSpecification {
  id: string;
  citation: string;
  ruleCategory: HipaaRuleCategory;
  standardTitle: string;
  specTitle: string;
  specType: HipaaSpecType;
  description: string;
  ownerRole: string;
  evidenceRequired: string[];
  crosswalk: {
    iso27001?: string[];
    nist80053?: string[];
    soc2?: string[];
  };
}

export const HIPAA_RULE_CATEGORIES: Record<HipaaRuleCategory, { label: string; cfrSubpart: string; description: string }> = {
  ADMINISTRATIVE: {
    label: 'Administrative Safeguards',
    cfrSubpart: '45 CFR § 164.308',
    description: 'Administrative actions, policies, risk management, workforce clearance, and contingency planning to protect ePHI.'
  },
  PHYSICAL: {
    label: 'Physical Safeguards',
    cfrSubpart: '45 CFR § 164.310',
    description: 'Physical measures, facility access controls, workstation security, and device/media disposal protecting ePHI systems.'
  },
  TECHNICAL: {
    label: 'Technical Safeguards',
    cfrSubpart: '45 CFR § 164.312',
    description: 'Technology controls governing unique identity, audit logging, ePHI integrity, authentication, and transmission encryption.'
  },
  ORGANIZATIONAL_DOCS: {
    label: 'BAA & Documentation',
    cfrSubpart: '45 CFR §§ 164.314 & 164.316',
    description: 'Business Associate Contracts (BAAs), group health plan requirements, written policies, and 6-year retention.'
  },
  PRIVACY: {
    label: 'Privacy Rule Core',
    cfrSubpart: '45 CFR Part 164 Subpart E',
    description: 'Permitted uses/disclosures, Minimum Necessary standard, Notice of Privacy Practices, individual access, and de-identification.'
  },
  BREACH: {
    label: 'Breach Notification Rule',
    cfrSubpart: '45 CFR Part 164 Subpart D',
    description: '4-factor low-probability compromise assessment, 60-day individual/HHS OCR reporting, and media notice (>= 500).'
  }
};

export const HIPAA_SPECIFICATIONS: HipaaSpecification[] = [
  // ── 1. ADMINISTRATIVE SAFEGUARDS (§ 164.308) ───────────────────────────────
  {
    id: 'hipaa-164-308-a-1-ii-a',
    citation: '45 CFR § 164.308(a)(1)(ii)(A)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Management Process',
    specTitle: 'Risk Analysis',
    specType: 'REQUIRED',
    description: 'Conduct an accurate and thorough assessment of the potential risks and vulnerabilities to the confidentiality, integrity, and availability of ePHI held by the organization.',
    ownerRole: 'CISO / HIPAA Security Officer',
    evidenceRequired: ['Annual Enterprise ePHI Risk Analysis Report', 'ePHI System & Asset Inventory'],
    crosswalk: { iso27001: ['Clauses 6.1.2', 'A.5.7'], nist80053: ['RA-3', 'PM-9'], soc2: ['CC3.2'] }
  },
  {
    id: 'hipaa-164-308-a-1-ii-b',
    citation: '45 CFR § 164.308(a)(1)(ii)(B)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Management Process',
    specTitle: 'Risk Management',
    specType: 'REQUIRED',
    description: 'Implement security measures sufficient to reduce risks and vulnerabilities to a reasonable and appropriate level.',
    ownerRole: 'CISO / Risk Owner',
    evidenceRequired: ['Risk Treatment Plan', 'Remediation Sign-Off Ledger'],
    crosswalk: { iso27001: ['Clause 6.1.3'], nist80053: ['RA-7', 'PM-4'], soc2: ['CC3.3', 'CC4.2'] }
  },
  {
    id: 'hipaa-164-308-a-1-ii-c',
    citation: '45 CFR § 164.308(a)(1)(ii)(C)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Management Process',
    specTitle: 'Sanction Policy',
    specType: 'REQUIRED',
    description: 'Apply appropriate sanctions against workforce members who fail to comply with the security policies and procedures.',
    ownerRole: 'HR & Legal / HIPAA Privacy Officer',
    evidenceRequired: ['Workforce Security Sanction Policy', 'Disciplinary Action Audit Log'],
    crosswalk: { iso27001: ['A.6.4'], nist80053: ['PS-8'], soc2: ['CC1.4'] }
  },
  {
    id: 'hipaa-164-308-a-1-ii-d',
    citation: '45 CFR § 164.308(a)(1)(ii)(D)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Management Process',
    specTitle: 'Information System Activity Review',
    specType: 'REQUIRED',
    description: 'Implement procedures to regularly review records of information system activity, such as audit logs, access reports, and security incident tracking reports.',
    ownerRole: 'SecOps Lead',
    evidenceRequired: ['SIEM Review Checklist', 'ePHI Access Log Review Evidence'],
    crosswalk: { iso27001: ['A.8.15', 'A.8.16'], nist80053: ['AU-6'], soc2: ['CC7.2'] }
  },
  {
    id: 'hipaa-164-308-a-2',
    citation: '45 CFR § 164.308(a)(2)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Assigned Security Responsibility',
    specTitle: 'Designated HIPAA Security Official',
    specType: 'REQUIRED',
    description: 'Identify the security official who is responsible for the development and implementation of the policies and procedures required by the Security Rule.',
    ownerRole: 'Executive Leadership / CEO',
    evidenceRequired: ['Signed HIPAA Security Officer Charter'],
    crosswalk: { iso27001: ['Clause 5.3', 'A.5.2'], nist80053: ['PM-2'], soc2: ['CC1.3'] }
  },
  {
    id: 'hipaa-164-308-a-3-ii-a',
    citation: '45 CFR § 164.308(a)(3)(ii)(A)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Workforce Security',
    specTitle: 'Authorization and/or Supervision',
    specType: 'ADDRESSABLE',
    description: 'Implement procedures for the authorization and/or supervision of workforce members who work with ePHI or in locations where it might be accessed.',
    ownerRole: 'IAM Lead / Department Heads',
    evidenceRequired: ['RBAC Entitlement Matrix', 'Supervisor Approval Records'],
    crosswalk: { iso27001: ['A.5.15', 'A.5.18'], nist80053: ['AC-2', 'AC-6'], soc2: ['CC6.2'] }
  },
  {
    id: 'hipaa-164-308-a-3-ii-b',
    citation: '45 CFR § 164.308(a)(3)(ii)(B)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Workforce Security',
    specTitle: 'Workforce Clearance Procedure',
    specType: 'ADDRESSABLE',
    description: 'Implement procedures to determine that the access of a workforce member to ePHI is appropriate prior to granting access.',
    ownerRole: 'HR / People Operations',
    evidenceRequired: ['Pre-Employment Screening Policy', 'Access Clearance Attestations'],
    crosswalk: { iso27001: ['A.6.1'], nist80053: ['PS-3'], soc2: ['CC1.4'] }
  },
  {
    id: 'hipaa-164-308-a-3-ii-c',
    citation: '45 CFR § 164.308(a)(3)(ii)(C)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Workforce Security',
    specTitle: 'Termination Procedures',
    specType: 'ADDRESSABLE',
    description: 'Implement procedures for terminating access to ePHI when the employment or arrangement with a workforce member ends or changes.',
    ownerRole: 'IT Identity / HR',
    evidenceRequired: ['SCIM Deprovisioning SLA Logs', 'Quarterly Access Recertification'],
    crosswalk: { iso27001: ['A.6.5', 'A.5.18'], nist80053: ['PS-4', 'AC-2'], soc2: ['CC6.2', 'CC6.3'] }
  },
  {
    id: 'hipaa-164-308-a-4-ii-a',
    citation: '45 CFR § 164.308(a)(4)(ii)(A)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Information Access Management',
    specTitle: 'Isolating Health Care Clearinghouse Functions',
    specType: 'REQUIRED',
    description: 'If a health care clearinghouse is part of a larger organization, implement policies isolating ePHI from unauthorized access by the larger organization.',
    ownerRole: 'Platform Security Architect',
    evidenceRequired: ['Tenant / Network Segmentation Proof or Formal Non-Clearinghouse Statement'],
    crosswalk: { iso27001: ['A.8.22'], nist80053: ['SC-7', 'AC-4'], soc2: ['CC6.6'] }
  },
  {
    id: 'hipaa-164-308-a-4-ii-b',
    citation: '45 CFR § 164.308(a)(4)(ii)(B)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Information Access Management',
    specTitle: 'Access Authorization',
    specType: 'ADDRESSABLE',
    description: 'Implement policies and procedures for granting access to ePHI, for example through access to a workstation, transaction, program, or process.',
    ownerRole: 'IAM Owner',
    evidenceRequired: ['Role-Based Access Control Standard', 'Access Request Workflow Records'],
    crosswalk: { iso27001: ['A.5.15', 'A.5.18'], nist80053: ['AC-1', 'AC-2'], soc2: ['CC6.3'] }
  },
  {
    id: 'hipaa-164-308-a-4-ii-c',
    citation: '45 CFR § 164.308(a)(4)(ii)(C)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Information Access Management',
    specTitle: 'Access Establishment and Modification',
    specType: 'ADDRESSABLE',
    description: 'Implement policies and procedures that establish, document, review, and modify a user’s right of access to workstations, transactions, or programs.',
    ownerRole: 'IAM Owner',
    evidenceRequired: ['Joiner-Mover-Leaver Audit Logs', 'Privileged Access Review Records'],
    crosswalk: { iso27001: ['A.5.18'], nist80053: ['AC-2'], soc2: ['CC6.2', 'CC6.3'] }
  },
  {
    id: 'hipaa-164-308-a-5-ii-a',
    citation: '45 CFR § 164.308(a)(5)(ii)(A)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Awareness and Training',
    specTitle: 'Security Reminders',
    specType: 'ADDRESSABLE',
    description: 'Periodic security updates and reminders delivered to the workforce covering ePHI handling and phishing threats.',
    ownerRole: 'HIPAA Privacy/Security Training Lead',
    evidenceRequired: ['Annual HIPAA Training Completion Ledger', 'Security Bulletins'],
    crosswalk: { iso27001: ['A.6.3'], nist80053: ['AT-2'], soc2: ['CC2.2'] }
  },
  {
    id: 'hipaa-164-308-a-5-ii-b',
    citation: '45 CFR § 164.308(a)(5)(ii)(B)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Awareness and Training',
    specTitle: 'Protection from Malicious Software',
    specType: 'ADDRESSABLE',
    description: 'Procedures for guarding against, detecting, and reporting malicious software.',
    ownerRole: 'SecOps / Endpoint Lead',
    evidenceRequired: ['EDR Coverage Report', 'Attachment Malware Quarantine Config'],
    crosswalk: { iso27001: ['A.8.7'], nist80053: ['SI-3'], soc2: ['CC6.8'] }
  },
  {
    id: 'hipaa-164-308-a-5-ii-c',
    citation: '45 CFR § 164.308(a)(5)(ii)(C)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Awareness and Training',
    specTitle: 'Log-in Monitoring',
    specType: 'ADDRESSABLE',
    description: 'Procedures for monitoring log-in attempts and reporting discrepancies.',
    ownerRole: 'SecOps Lead',
    evidenceRequired: ['Failed Authentication Alert Rules', 'ZTNA/Auth Anomaly Logs'],
    crosswalk: { iso27001: ['A.8.15', 'A.8.16'], nist80053: ['AC-7', 'AU-12'], soc2: ['CC7.2'] }
  },
  {
    id: 'hipaa-164-308-a-5-ii-d',
    citation: '45 CFR § 164.308(a)(5)(ii)(D)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Awareness and Training',
    specTitle: 'Password Management',
    specType: 'ADDRESSABLE',
    description: 'Procedures for creating, changing, and safeguarding passwords and MFA credentials.',
    ownerRole: 'IAM Owner',
    evidenceRequired: ['MFA Enforcement Policy', 'Password Complexity Configuration'],
    crosswalk: { iso27001: ['A.5.17'], nist80053: ['IA-5'], soc2: ['CC6.1'] }
  },
  {
    id: 'hipaa-164-308-a-6-ii',
    citation: '45 CFR § 164.308(a)(6)(ii)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Security Incident Procedures',
    specTitle: 'Response and Reporting',
    specType: 'REQUIRED',
    description: 'Identify and respond to suspected or known security incidents; mitigate harmful effects and document incidents and outcomes.',
    ownerRole: 'Incident Response Commander',
    evidenceRequired: ['HIPAA Incident Response Runbook', 'Incident Post-Mortem Ledger'],
    crosswalk: { iso27001: ['A.5.24', 'A.5.26'], nist80053: ['IR-4', 'IR-6'], soc2: ['CC7.3', 'CC7.4'] }
  },
  {
    id: 'hipaa-164-308-a-7-ii-a',
    citation: '45 CFR § 164.308(a)(7)(ii)(A)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Contingency Plan',
    specTitle: 'Data Backup Plan',
    specType: 'REQUIRED',
    description: 'Establish and implement procedures to create and maintain retrievable exact copies of ePHI.',
    ownerRole: 'Infrastructure / SRE Lead',
    evidenceRequired: ['Automated Encrypted Backup Schedule', 'Restore Verification Logs'],
    crosswalk: { iso27001: ['A.8.13'], nist80053: ['CP-9'], soc2: ['A1.2'] }
  },
  {
    id: 'hipaa-164-308-a-7-ii-b',
    citation: '45 CFR § 164.308(a)(7)(ii)(B)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Contingency Plan',
    specTitle: 'Disaster Recovery Plan',
    specType: 'REQUIRED',
    description: 'Establish procedures to restore any loss of ePHI data.',
    ownerRole: 'Infrastructure / SRE Lead',
    evidenceRequired: ['Business Continuity & DR Plan', 'RTO/RPO Architecture Spec'],
    crosswalk: { iso27001: ['A.5.30'], nist80053: ['CP-2', 'CP-10'], soc2: ['A1.3'] }
  },
  {
    id: 'hipaa-164-308-a-7-ii-c',
    citation: '45 CFR § 164.308(a)(7)(ii)(C)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Contingency Plan',
    specTitle: 'Emergency Mode Operation Plan',
    specType: 'REQUIRED',
    description: 'Establish procedures to enable continuation of critical business processes for protection of ePHI security while operating in emergency mode.',
    ownerRole: 'Operations / Business Continuity Lead',
    evidenceRequired: ['Emergency Mode SOP', 'Break-Glass Access Procedure'],
    crosswalk: { iso27001: ['A.5.29'], nist80053: ['CP-2'], soc2: ['A1.2'] }
  },
  {
    id: 'hipaa-164-308-a-7-ii-d',
    citation: '45 CFR § 164.308(a)(7)(ii)(D)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Contingency Plan',
    specTitle: 'Testing and Revision Procedures',
    specType: 'ADDRESSABLE',
    description: 'Implement procedures for periodic testing and revision of contingency plans.',
    ownerRole: 'SRE / Risk Lead',
    evidenceRequired: ['Annual DR Tabletop Drill Report', 'Backup Restoration Test Proof'],
    crosswalk: { iso27001: ['A.5.30', 'A.8.13'], nist80053: ['CP-4'], soc2: ['A1.3'] }
  },
  {
    id: 'hipaa-164-308-a-7-ii-e',
    citation: '45 CFR § 164.308(a)(7)(ii)(E)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Contingency Plan',
    specTitle: 'Applications and Data Criticality Analysis',
    specType: 'ADDRESSABLE',
    description: 'Assess the relative criticality of specific applications and data in support of other contingency plan components.',
    ownerRole: 'Architecture / Risk Owner',
    evidenceRequired: ['System Tiering & BIA Matrix'],
    crosswalk: { iso27001: ['A.5.29'], nist80053: ['CP-2', 'RA-9'], soc2: ['A1.1'] }
  },
  {
    id: 'hipaa-164-308-a-8',
    citation: '45 CFR § 164.308(a)(8)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Evaluation',
    specTitle: 'Periodic Technical & Non-Technical Evaluation',
    specType: 'REQUIRED',
    description: 'Perform periodic technical and nontechnical evaluation establishing the extent to which security policies and procedures meet Security Rule requirements.',
    ownerRole: 'Internal Audit / Security Officer',
    evidenceRequired: ['Annual HIPAA Security Evaluation Report', 'Penetration Test Summary'],
    crosswalk: { iso27001: ['Clause 9.2', 'A.5.35'], nist80053: ['CA-2', 'CA-7'], soc2: ['CC4.1'] }
  },
  {
    id: 'hipaa-164-308-b-1',
    citation: '45 CFR § 164.308(b)(1)',
    ruleCategory: 'ADMINISTRATIVE',
    standardTitle: 'Business Associate Contracts & Other Arrangements',
    specTitle: 'Written Business Associate Assurances',
    specType: 'REQUIRED',
    description: 'Obtain satisfactory assurances via a written contract or arrangement (BAA) that a Business Associate will appropriately safeguard ePHI.',
    ownerRole: 'Legal / Procurement / TPRM',
    evidenceRequired: ['Executed BAA Register', 'Subprocessor Flow-Down Tracker'],
    crosswalk: { iso27001: ['A.5.19', 'A.5.20'], nist80053: ['SA-9'], soc2: ['CC9.2'] }
  },

  // ── 2. PHYSICAL SAFEGUARDS (§ 164.310) ─────────────────────────────────────
  {
    id: 'hipaa-164-310-a-2-i',
    citation: '45 CFR § 164.310(a)(2)(i)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Facility Access Controls',
    specTitle: 'Contingency Operations (Facility)',
    specType: 'ADDRESSABLE',
    description: 'Establish procedures allowing facility access in support of restoration of lost data under the disaster recovery and emergency mode plan.',
    ownerRole: 'Facilities / Cloud Infra Owner',
    evidenceRequired: ['Cloud Provider SOC 2 Physical Controls / Data Center Access SOP'],
    crosswalk: { iso27001: ['A.7.1'], nist80053: ['PE-3'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-a-2-ii',
    citation: '45 CFR § 164.310(a)(2)(ii)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Facility Access Controls',
    specTitle: 'Facility Security Plan',
    specType: 'ADDRESSABLE',
    description: 'Implement policies and procedures to safeguard the facility and equipment therein from unauthorized physical access, tampering, and theft.',
    ownerRole: 'Physical Security / Hosting Compliance',
    evidenceRequired: ['Physical Security Policy', 'Hosted Cloud Provider Attestation'],
    crosswalk: { iso27001: ['A.7.2', 'A.7.3'], nist80053: ['PE-1', 'PE-3'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-a-2-iii',
    citation: '45 CFR § 164.310(a)(2)(iii)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Facility Access Controls',
    specTitle: 'Access Control and Validation Procedures',
    specType: 'ADDRESSABLE',
    description: 'Control and validate a person’s access to facilities based on role or function, including visitor control and software/hardware access.',
    ownerRole: 'Facilities / Security',
    evidenceRequired: ['Badge Access Logs', 'Cloud Data Center SOC 2 Bridge Letter'],
    crosswalk: { iso27001: ['A.7.2'], nist80053: ['PE-3', 'PE-6'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-a-2-iv',
    citation: '45 CFR § 164.310(a)(2)(iv)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Facility Access Controls',
    specTitle: 'Maintenance Records',
    specType: 'ADDRESSABLE',
    description: 'Document repairs and modifications to the physical components of a facility related to security (e.g., hardware, walls, doors, locks).',
    ownerRole: 'Facilities / Hardware Ops',
    evidenceRequired: ['Hardware Maintenance & Physical Repair Ledger'],
    crosswalk: { iso27001: ['A.7.13'], nist80053: ['MA-2'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-b',
    citation: '45 CFR § 164.310(b)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Workstation Use',
    specTitle: 'Proper Functions & Physical Attributes',
    specType: 'REQUIRED',
    description: 'Specify the proper functions to be performed, the manner of performance, and the physical attributes of workstation surroundings accessing ePHI.',
    ownerRole: 'Endpoint Engineering / SecOps',
    evidenceRequired: ['Workstation Acceptable Use & Clean Desk Standard'],
    crosswalk: { iso27001: ['A.7.7', 'A.8.1'], nist80053: ['AC-11', 'PE-5'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-c',
    citation: '45 CFR § 164.310(c)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Workstation Security',
    specTitle: 'Physical Safeguards for Workstations',
    specType: 'REQUIRED',
    description: 'Implement physical safeguards for all workstations that access ePHI to restrict access to authorized users.',
    ownerRole: 'MDM / IT Operations',
    evidenceRequired: ['MDM Full-Disk Encryption Compliance', 'Screen Lock Enforcement Proof'],
    crosswalk: { iso27001: ['A.8.1', 'A.7.8'], nist80053: ['AC-11', 'SC-28'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-d-2-i',
    citation: '45 CFR § 164.310(d)(2)(i)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Device and Media Controls',
    specTitle: 'Disposal',
    specType: 'REQUIRED',
    description: 'Policies and procedures for final disposition of ePHI and/or the hardware or electronic media on which it is stored.',
    ownerRole: 'IT Asset Management',
    evidenceRequired: ['NIST SP 800-88 Media Sanitization Certificates'],
    crosswalk: { iso27001: ['A.7.14', 'A.8.10'], nist80053: ['MP-6'], soc2: ['CC6.5'] }
  },
  {
    id: 'hipaa-164-310-d-2-ii',
    citation: '45 CFR § 164.310(d)(2)(ii)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Device and Media Controls',
    specTitle: 'Media Re-use',
    specType: 'REQUIRED',
    description: 'Implement procedures for removal of ePHI from electronic media before the media are made available for re-use.',
    ownerRole: 'IT Asset Management',
    evidenceRequired: ['Crypto-Shredding & Media Wipe Procedures'],
    crosswalk: { iso27001: ['A.7.14', 'A.7.10'], nist80053: ['MP-6'], soc2: ['CC6.5'] }
  },
  {
    id: 'hipaa-164-310-d-2-iii',
    citation: '45 CFR § 164.310(d)(2)(iii)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Device and Media Controls',
    specTitle: 'Accountability',
    specType: 'ADDRESSABLE',
    description: 'Maintain a record of the movements of hardware and electronic media and any person responsible therefore.',
    ownerRole: 'CMDB / IT Ops',
    evidenceRequired: ['Hardware Asset Custody Chain Report'],
    crosswalk: { iso27001: ['A.5.9', 'A.7.10'], nist80053: ['MP-5', 'CM-8'], soc2: ['CC6.4'] }
  },
  {
    id: 'hipaa-164-310-d-2-iv',
    citation: '45 CFR § 164.310(d)(2)(iv)',
    ruleCategory: 'PHYSICAL',
    standardTitle: 'Device and Media Controls',
    specTitle: 'Data Backup and Storage (Media Movement)',
    specType: 'ADDRESSABLE',
    description: 'Create a retrievable, exact copy of ePHI, when needed, before movement of equipment.',
    ownerRole: 'SRE / IT Ops',
    evidenceRequired: ['Pre-Migration Encrypted Snapshot SOP'],
    crosswalk: { iso27001: ['A.8.13'], nist80053: ['CP-9'], soc2: ['A1.2'] }
  },

  // ── 3. TECHNICAL SAFEGUARDS (§ 164.312) ────────────────────────────────────
  {
    id: 'hipaa-164-312-a-2-i',
    citation: '45 CFR § 164.312(a)(2)(i)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Access Control',
    specTitle: 'Unique User Identification',
    specType: 'REQUIRED',
    description: 'Assign a unique name and/or number for identifying and tracking user identity across all ePHI systems.',
    ownerRole: 'IAM / Platform Core',
    evidenceRequired: ['Unique Principal Enforcement (No Shared Accounts)', 'OIDC/SCIM Identity Registry'],
    crosswalk: { iso27001: ['A.5.16', 'A.5.17'], nist80053: ['IA-2', 'AC-2'], soc2: ['CC6.1'] }
  },
  {
    id: 'hipaa-164-312-a-2-ii',
    citation: '45 CFR § 164.312(a)(2)(ii)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Access Control',
    specTitle: 'Emergency Access Procedure',
    specType: 'REQUIRED',
    description: 'Establish and implement procedures for obtaining necessary ePHI during an emergency.',
    ownerRole: 'SRE / Security Officer',
    evidenceRequired: ['Dual-Custody Break-Glass Runbook', 'Emergency Access Audit Logs'],
    crosswalk: { iso27001: ['A.5.15', 'A.5.29'], nist80053: ['AC-2', 'CP-2'], soc2: ['CC6.2'] }
  },
  {
    id: 'hipaa-164-312-a-2-iii',
    citation: '45 CFR § 164.312(a)(2)(iii)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Access Control',
    specTitle: 'Automatic Logoff',
    specType: 'ADDRESSABLE',
    description: 'Implement electronic procedures that terminate an electronic session after a predetermined time of inactivity.',
    ownerRole: 'Application Security',
    evidenceRequired: ['JWT Short Session TTL & Idle Timeout Config'],
    crosswalk: { iso27001: ['A.8.5', 'A.8.1'], nist80053: ['AC-11', 'AC-12'], soc2: ['CC6.1'] }
  },
  {
    id: 'hipaa-164-312-a-2-iv',
    citation: '45 CFR § 164.312(a)(2)(iv)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Access Control',
    specTitle: 'Encryption and Decryption (At Rest)',
    specType: 'ADDRESSABLE',
    description: 'Implement a mechanism to encrypt and decrypt electronic protected health information at rest.',
    ownerRole: 'Cloud Security / DB Owner',
    evidenceRequired: ['AES-256 Storage Encryption Proof', 'KMS / CMK Key Rotation Policy'],
    crosswalk: { iso27001: ['A.8.24'], nist80053: ['SC-28'], soc2: ['CC6.1', 'CC6.7'] }
  },
  {
    id: 'hipaa-164-312-b',
    citation: '45 CFR § 164.312(b)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Audit Controls',
    specTitle: 'Hardware, Software & Procedural Audit Mechanisms',
    specType: 'REQUIRED',
    description: 'Implement hardware, software, and/or procedural mechanisms that record and examine activity in information systems that contain or use ePHI.',
    ownerRole: 'Platform Engineering / SecOps',
    evidenceRequired: ['Tamper-Evident Append-Only Audit Ledger', 'SIEM Log Retention Verification'],
    crosswalk: { iso27001: ['A.8.15'], nist80053: ['AU-2', 'AU-3', 'AU-9'], soc2: ['CC7.2'] }
  },
  {
    id: 'hipaa-164-312-c-2',
    citation: '45 CFR § 164.312(c)(2)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Integrity',
    specTitle: 'Mechanism to Authenticate ePHI',
    specType: 'ADDRESSABLE',
    description: 'Implement electronic mechanisms to corroborate that ePHI has not been altered or destroyed in an unauthorized manner.',
    ownerRole: 'Platform Engineering',
    evidenceRequired: ['SHA-256 Digest & Hash-Chain Verification', 'WORM Storage Controls'],
    crosswalk: { iso27001: ['A.8.15', 'A.8.24'], nist80053: ['SI-7'], soc2: ['PI1.4'] }
  },
  {
    id: 'hipaa-164-312-d',
    citation: '45 CFR § 164.312(d)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Person or Entity Authentication',
    specTitle: 'Identity Verification Prior to Access',
    specType: 'REQUIRED',
    description: 'Implement procedures to verify that a person or entity seeking access to ePHI is the one claimed.',
    ownerRole: 'IAM Owner',
    evidenceRequired: ['MFA / OIDC Verification Logs', 'Service-to-Service Managed Identity Proof'],
    crosswalk: { iso27001: ['A.8.5'], nist80053: ['IA-2', 'IA-3'], soc2: ['CC6.1'] }
  },
  {
    id: 'hipaa-164-312-e-2-i',
    citation: '45 CFR § 164.312(e)(2)(i)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Transmission Security',
    specTitle: 'Integrity Controls (In Transit)',
    specType: 'ADDRESSABLE',
    description: 'Implement security measures to ensure that electronically transmitted ePHI is not improperly modified without detection until disposed of.',
    ownerRole: 'Network / API Security',
    evidenceRequired: ['TLS 1.2+/1.3 Cipher & HMAC Verification Proof'],
    crosswalk: { iso27001: ['A.8.24', 'A.8.20'], nist80053: ['SC-8'], soc2: ['CC6.7'] }
  },
  {
    id: 'hipaa-164-312-e-2-ii',
    citation: '45 CFR § 164.312(e)(2)(ii)',
    ruleCategory: 'TECHNICAL',
    standardTitle: 'Transmission Security',
    specTitle: 'Encryption (In Transit)',
    specType: 'ADDRESSABLE',
    description: 'Implement a mechanism to encrypt ePHI whenever deemed appropriate during electronic transmission over open networks.',
    ownerRole: 'Network / API Security',
    evidenceRequired: ['HTTPS / mTLS Enforcement & HSTS Headers'],
    crosswalk: { iso27001: ['A.8.24'], nist80053: ['SC-8(1)'], soc2: ['CC6.7'] }
  },

  // ── 4. ORGANIZATIONAL & DOCUMENTATION (§§ 164.314 & 164.316) ───────────────
  {
    id: 'hipaa-164-314-a-2-i',
    citation: '45 CFR § 164.314(a)(2)(i)',
    ruleCategory: 'ORGANIZATIONAL_DOCS',
    standardTitle: 'Business Associate Contracts',
    specTitle: 'Mandatory Security Safeguard & Subcontractor Flow-Down Clauses',
    specType: 'REQUIRED',
    description: 'BAAs must require Business Associates to implement Subpart C safeguards, report security incidents/breaches, and ensure subcontractors agree to equivalent restrictions.',
    ownerRole: 'General Counsel / TPRM',
    evidenceRequired: ['Approved HIPAA BAA Standard Template', 'Executed Subprocessor BAAs'],
    crosswalk: { iso27001: ['A.5.20', 'A.5.21'], nist80053: ['SA-9(2)'], soc2: ['CC9.2'] }
  },
  {
    id: 'hipaa-164-316-a',
    citation: '45 CFR § 164.316(a)',
    ruleCategory: 'ORGANIZATIONAL_DOCS',
    standardTitle: 'Policies and Procedures',
    specTitle: 'Written Security Policies & Procedures',
    specType: 'REQUIRED',
    description: 'Implement reasonable and appropriate policies and procedures to comply with the standards, implementation specifications, or other requirements of the Security Rule.',
    ownerRole: 'HIPAA Security Officer',
    evidenceRequired: ['Approved HIPAA Information Security Policy Pack'],
    crosswalk: { iso27001: ['A.5.1'], nist80053: ['PL-1'], soc2: ['CC2.2'] }
  },
  {
    id: 'hipaa-164-316-b-2-i',
    citation: '45 CFR § 164.316(b)(2)(i)',
    ruleCategory: 'ORGANIZATIONAL_DOCS',
    standardTitle: 'Documentation Retention & Review',
    specTitle: '6-Year Retention & Periodic Update',
    specType: 'REQUIRED',
    description: 'Retain written policies, procedures, required assessments, and action/activity records for 6 years from date of creation or last effective date; review periodically.',
    ownerRole: 'Compliance Governance / Records Officer',
    evidenceRequired: ['6-Year WORM Retention Policy Config', 'Annual Policy Review Log'],
    crosswalk: { iso27001: ['Clause 7.5', 'A.5.33'], nist80053: ['AU-11', 'SI-12'], soc2: ['CC2.1'] }
  },

  // ── 5. PRIVACY RULE CORE STANDARDS (45 CFR Part 164 Subpart E) ──────────────
  {
    id: 'hipaa-164-502-b',
    citation: '45 CFR § 164.502(b) & § 164.514(d)',
    ruleCategory: 'PRIVACY',
    standardTitle: 'Minimum Necessary Standard',
    specTitle: 'Role-Scoped Minimum PHI Access & Disclosure',
    specType: 'REQUIRED',
    description: 'Make reasonable efforts to limit PHI use, disclosure, and requests to the minimum necessary to accomplish the intended purpose.',
    ownerRole: 'HIPAA Privacy Officer',
    evidenceRequired: ['RBAC Least-Privilege Matrix', 'API Field Filtering / Screening Proof'],
    crosswalk: { iso27001: ['A.5.34', 'A.5.15'], nist80053: ['AC-6', 'AP-2'], soc2: ['P3.2'] }
  },
  {
    id: 'hipaa-164-508',
    citation: '45 CFR § 164.508',
    ruleCategory: 'PRIVACY',
    standardTitle: 'Valid Authorizations',
    specTitle: 'Written Authorization for Non-TPO Uses & AI Training Exclusion',
    specType: 'REQUIRED',
    description: 'Obtain valid signed authorization with core elements/statements before using or disclosing PHI beyond Treatment, Payment, or Health Care Operations (TPO).',
    ownerRole: 'HIPAA Privacy Officer / Legal',
    evidenceRequired: ['Valid Authorization Form & Revocation Workflow', 'AI Opt-Out / PHI Prompt Exclusion Proof'],
    crosswalk: { iso27001: ['A.5.34'], nist80053: ['IP-1'], soc2: ['P2.1'] }
  },
  {
    id: 'hipaa-164-514-b',
    citation: '45 CFR § 164.514(a)–(b)',
    ruleCategory: 'PRIVACY',
    standardTitle: 'De-Identification of PHI',
    specTitle: '18-Identifier Safe Harbor or Expert Determination',
    specType: 'REQUIRED',
    description: 'Ensure health information is de-identified via removal of all 18 Safe Harbor identifiers (with no actual knowledge of re-identification) or documented statistical Expert Determination.',
    ownerRole: 'Data Governance Lead / Privacy Officer',
    evidenceRequired: ['PHI Scrubber / Safe Harbor Test Evidence', 'Expert Determination Attestation (if used)'],
    crosswalk: { iso27001: ['A.8.11'], nist80053: ['SI-12', 'TR-1'], soc2: ['C1.1'] }
  },
  {
    id: 'hipaa-164-520',
    citation: '45 CFR § 164.520',
    ruleCategory: 'PRIVACY',
    standardTitle: 'Notice of Privacy Practices (NPP)',
    specTitle: 'Plain-Language Notice of PHI Uses & Individual Rights',
    specType: 'REQUIRED',
    description: 'Provide prominent, plain-language Notice of Privacy Practices detailing permitted uses/disclosures, individual rights, and Privacy Officer complaint contact.',
    ownerRole: 'HIPAA Privacy Officer',
    evidenceRequired: ['Published NPP Document & Acknowledgement Tracking'],
    crosswalk: { iso27001: ['A.5.34'], nist80053: ['TR-1'], soc2: ['P1.1'] }
  },
  {
    id: 'hipaa-164-524',
    citation: '45 CFR § 164.524',
    ruleCategory: 'PRIVACY',
    standardTitle: 'Individual Right of Access',
    specTitle: '30-Day Fulfilment of Designated Record Set Requests',
    specType: 'REQUIRED',
    description: 'Provide individuals timely access (within 30 calendar days) to inspect or obtain an electronic copy of PHI in a designated record set.',
    ownerRole: 'Privacy Operations',
    evidenceRequired: ['DSAR / Access Request SLA Tracker (<= 30 Days)'],
    crosswalk: { iso27001: ['A.5.34'], nist80053: ['IP-2'], soc2: ['P6.1'] }
  },
  {
    id: 'hipaa-164-528',
    citation: '45 CFR § 164.528',
    ruleCategory: 'PRIVACY',
    standardTitle: 'Accounting of Disclosures',
    specTitle: '6-Year Non-TPO Disclosure Audit Log',
    specType: 'REQUIRED',
    description: 'Maintain an accounting of non-routine disclosures of PHI for 6 years prior to request date.',
    ownerRole: 'HIPAA Privacy Officer',
    evidenceRequired: ['Disclosure Ledger Export', 'Retention Policy Evidence'],
    crosswalk: { iso27001: ['A.5.34', 'A.8.15'], nist80053: ['AR-8'], soc2: ['P6.4'] }
  },

  // ── 6. BREACH NOTIFICATION RULE (45 CFR Part 164 Subpart D) ─────────────────
  {
    id: 'hipaa-164-402',
    citation: '45 CFR § 164.402(2)',
    ruleCategory: 'BREACH',
    standardTitle: 'Presumption & 4-Factor Risk Assessment',
    specTitle: 'Low-Probability of Compromise Assessment',
    specType: 'REQUIRED',
    description: 'Impermissible use/disclosure of unsecured PHI is presumed a breach unless a documented 4-factor risk assessment demonstrates a low probability that PHI has been compromised.',
    ownerRole: 'HIPAA Privacy & Security Officers',
    evidenceRequired: ['4-Factor Breach Risk Assessment Record (per incident)'],
    crosswalk: { iso27001: ['A.5.25', 'A.5.26'], nist80053: ['IR-4', 'SE-2'], soc2: ['CC7.4'] }
  },
  {
    id: 'hipaa-164-404',
    citation: '45 CFR § 164.404',
    ruleCategory: 'BREACH',
    standardTitle: 'Notification to Individuals',
    specTitle: '60-Day Individual Written Notice SLA',
    specType: 'REQUIRED',
    description: 'Notify affected individuals of a breach of unsecured PHI without unreasonable delay and in no case later than 60 calendar days following discovery.',
    ownerRole: 'HIPAA Privacy Officer / Legal',
    evidenceRequired: ['Breach Notice Template & Dispatch SLA Timestamp Log'],
    crosswalk: { iso27001: ['A.5.26'], nist80053: ['IR-6'], soc2: ['P6.7'] }
  },
  {
    id: 'hipaa-164-406-408',
    citation: '45 CFR §§ 164.406 & 164.408',
    ruleCategory: 'BREACH',
    standardTitle: 'Notification to HHS Secretary & Media',
    specTitle: 'HHS OCR Portal (>= 500 in 60d / < 500 Annual) & Media Notice',
    specType: 'REQUIRED',
    description: 'Notify HHS OCR within 60 days (and prominent media if >= 500 residents of a State/jurisdiction affected); log < 500 breaches and submit annually within 60 days after year-end.',
    ownerRole: 'HIPAA Privacy Officer / General Counsel',
    evidenceRequired: ['HHS OCR Reporting Confirmation Receipt', 'Annual <500 Breach Ledger'],
    crosswalk: { iso27001: ['A.5.26', 'A.5.31'], nist80053: ['IR-6'], soc2: ['CC2.3'] }
  }
];
