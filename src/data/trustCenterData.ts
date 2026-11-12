// ============================================================================
// SKANDA ENTERPRISE GRC: MASTER TRUST CENTER DATA & SPECIFICATION
// Path: src/data/trustCenterData.ts
//
// Authoritative definitions for:
//  - Security & Compliance Certifications (truthful, verifiable records)
//  - ISO/IEC 27001:2022 Statutory Clauses 7.5 & 9.3 Definition & Methodology
//  - Pre-approved Customer Security Questionnaire Answers & FAQs
//  - Approved Customer-Facing Security Policies
//  - Authorized Third-Party Subprocessor Register
//  - Cryptographic Verification & Evidence Proof Specifications
// ============================================================================

export interface TrustCertification {
  id: string;
  name: string;
  standardCode: string;
  status: 'VERIFIED' | 'STAGE_2_SCHEDULED' | 'AUDIT_ACTIVE' | 'COMPLIANT' | 'PENDING_REVIEW';
  statusLabel: string;
  issuingBody: string;
  accreditationAuthority: string;
  scopeSummary: string;
  validFrom?: string;
  validUntil?: string;
  lastAssessmentDate: string;
  nextAuditDate: string;
  leadAuditor: string;
  reportClassification: 'PUBLIC' | 'RESTRICTED_NDA' | 'CONFIDENTIAL';
  deliverables: string[];
  verificationHash: string;
}

export interface StatutoryClauseExplanation {
  clauseNumber: '7.5' | '9.3';
  clauseTitle: string;
  standard: string;
  officialRef: string;
  executiveSummary: string;
  whyItMatters: string;
  scoringMethodologyClarification: string;
  skandaImplementation: string;
  statutoryRequirements: Array<{
    subclause: string;
    requirementTitle: string;
    description: string;
    evidenceProof: string;
  }>;
  dataSource: string;
  lastUpdatedTimestamp: string;
  auditSignOffLead: string;
}

export interface TrustPolicyDocument {
  id: string;
  code: string;
  title: string;
  category: 'Security' | 'Privacy' | 'Resilience' | 'Access & Identity' | 'Governance';
  version: string;
  publishedDate: string;
  effectiveDate: string;
  nextReviewDate: string;
  approvalStatus: 'APPROVED' | 'VERIFIED' | 'UNDER_REVIEW';
  approvedBy: string;
  approvedByRole: string;
  summary: string;
  publicExcerpt: string;
  classification: 'PUBLIC' | 'CUSTOMER_ONLY';
  sha256Hash: string;
}

export interface SubprocessorEntry {
  id: string;
  name: string;
  corporateEntity: string;
  purpose: string;
  processingCategory: 'Cloud Infrastructure' | 'Edge Network & WAF' | 'Payment Processing' | 'Communications' | 'Observability';
  dataCenterLocations: string[];
  certifications: string[];
  dpaStatus: 'EXECUTED_WITH_SCCS' | 'EXECUTED_EU_US_DPF' | 'STANDARD_CONTRACTUAL_CLAUSES';
  dataEncryptedInTransit: boolean;
  dataEncryptedAtRest: boolean;
  zeroPiiRetention: boolean;
  lastSecurityAuditReview: string;
}

export interface PreapprovedSecurityFAQ {
  id: string;
  category: 'Architecture & Cryptography' | 'Access Control & Authentication' | 'Data Privacy & DPDP' | 'Incident Response & SLAs' | 'Business Continuity & DR' | 'Third-Party & Supply Chain';
  question: string;
  approvedAnswer: string;
  mappedControls: string[];
  sourceStandards: string[];
  evidenceReference: string;
  lastVerifiedDate: string;
  verifiedBy: string;
}

// ----------------------------------------------------------------------------
// 1. STATUTORY CLAUSE DEFINITIONS (CLARIFYING 7.5 AND 9.3)
// ----------------------------------------------------------------------------
export const STATUTORY_CLAUSES: Record<'7.5' | '9.3', StatutoryClauseExplanation> = {
  '7.5': {
    clauseNumber: '7.5',
    clauseTitle: 'Documented Information',
    standard: 'ISO/IEC 27001:2022',
    officialRef: 'ISO/IEC 27001:2022 Section 7.5 (§7.5.1, §7.5.2, §7.5.3)',
    executiveSummary:
      'Clause 7.5 is the statutory International Standard requirement governing the formal creation, revision control, distribution, storage, and cryptographic protection of all Information Security Management System (ISMS) documentation and audit evidence.',
    whyItMatters:
      'Without Clause 7.5 enforcement, an organization cannot prove that its security policies are authorized, current, un-tampered, or consistently enforced across personnel and systems.',
    scoringMethodologyClarification:
      'THE VALUE 7.5 IS NOT A SCORE OR RATING (such as 7.5/10). It represents Clause 7.5 ("Documented Information") of the ISO/IEC 27001:2022 standard. ISO/IEC 27001 does NOT mandate a universal five-year or seven-year retention period. Retention duration is governed by applicable legal, statutory, and contractual requirements: in Singapore, MAS Notice 655 requires 7-year retention for financial institution audit records; statutory corporate and tax laws govern general accounting data (5 to 7 years); and customer SaaS contracts specify 3 to 7 years. In SKANDA GRC, all documented information is indexed with SHA-256 signatures with retention policies mapped to governing regulations.',
    skandaImplementation:
      'SKANDA implements automated document register versioning, multi-role cryptographic approval workflows, tamper-evident SHA-256 Merkle trees, and strict server-enforced mutual non-disclosure agreement (NDA) gates before releasing confidential documents.',
    statutoryRequirements: [
      {
        subclause: '7.5.1',
        requirementTitle: 'General Documented Information',
        description: 'Maintaining documented information required by the standard and necessary for ISMS effectiveness.',
        evidenceProof: 'Controlled Document Register with active policies, procedures, and Statement of Applicability v2.0.'
      },
      {
        subclause: '7.5.2',
        requirementTitle: 'Creating and Updating',
        description: 'Mandatory identification, description, format, media, and formal review and approval for suitability and adequacy.',
        evidenceProof: 'Automated policy authoring workflow with dual CISO and Legal sign-off audit trails.'
      },
      {
        subclause: '7.5.3',
        requirementTitle: 'Control of Documented Information',
        description: 'Ensuring documents are available where needed, adequately protected from loss of confidentiality, improper use, or loss of integrity.',
        evidenceProof: 'PostgreSQL Row-Level Security, AES-256-GCM envelope encryption, and retention SLAs mapped to MAS Notice 655 and statutory requirements.'
      }
    ],
    dataSource: 'SKANDA Policy Governance Engine & ISO 27001 Document Register',
    lastUpdatedTimestamp: '2026-10-12T09:30:00Z',
    auditSignOffLead: 'Lead ISO 27001 Architect & Accredited Lead Auditor'
  },
  '9.3': {
    clauseNumber: '9.3',
    clauseTitle: 'Management Review',
    standard: 'ISO/IEC 27001:2022',
    officialRef: 'ISO/IEC 27001:2022 Section 9.3 (§9.3.1, §9.3.2 a–g, §9.3.3 a–c)',
    executiveSummary:
      'Clause 9.3 is the statutory International Standard mandate requiring top executive leadership (CEO, CISO, Board of Directors) to formally evaluate the ISMS at planned intervals to guarantee continuing suitability, adequacy, and effectiveness.',
    whyItMatters:
      'ISO 27001 certification bodies will immediately issue a Major Non-Conformity (blocking certification) if top management has not conducted an executive review covering all mandatory statutory inputs before the Stage 1 audit.',
    scoringMethodologyClarification:
      'THE VALUE 9.3 IS NOT A SCORE OR KPI (such as 9.3/10). It designates Clause 9.3 ("Management Review") of ISO/IEC 27001:2022. The most recent completed Executive Management Review was conducted on 2026-06-25 (Meeting ID: mrm_2026_q2), chaired by Marcus Vance (CEO) and attended by CISO, DevOps, Procurement, and Internal Audit. All 7 mandatory inputs under Clause 9.3.2 were evaluated and signed off. The next executive review is scheduled for 2026-12-15.',
    skandaImplementation:
      'SKANDA maintains the digital Clause 9.3 Executive Binder (BRC-2026-MIN-09.3) featuring cryptographic board seal hash, meeting minutes, resource allocations, and residual risk approvals.',
    statutoryRequirements: [
      {
        subclause: '9.3.2(a)',
        requirementTitle: 'Prior Action Item Status',
        description: 'Status of actions decided in previous management reviews and risk committee directives.',
        evidenceProof: '100% of previous action items completed (AWS multi-region failover tested, MFA enforced for 100% staff).'
      },
      {
        subclause: '9.3.2(b)',
        requirementTitle: 'Internal & External Context Changes',
        description: 'Evaluation of regulatory updates (MAS TRM revisions, DPDP Act 2023 rules) and cloud infrastructure expansion.',
        evidenceProof: 'External context register updated with MAS Notice 655 and Singapore Cybersecurity Bill.'
      },
      {
        subclause: '9.3.2(c)',
        requirementTitle: 'Interested Party Needs & Expectations',
        description: 'Assessment of enterprise customer security requirements, contractual covenants, and SLA performance.',
        evidenceProof: 'Client security questionnaire volume increased 40%; verified 99.98% platform SLA.'
      },
      {
        subclause: '9.3.2(d)',
        requirementTitle: 'Security Performance & Audit Results',
        description: 'Review of non-conformities, CAPA remediation, SIEM telemetry metrics, and independent internal audit findings.',
        evidenceProof: 'Internal audit identified 2 minor NCs (access review lag & vendor SOC2 expiry) actively managed in CAPA registry.'
      },
      {
        subclause: '9.3.2(e)',
        requirementTitle: 'Interested Party Feedback',
        description: 'Direct feedback from enterprise tenants, penetration testing teams, and compliance advisory boards.',
        evidenceProof: 'CREST-accredited annual penetration test executive summary and customer trust survey.'
      },
      {
        subclause: '9.3.2(f)',
        requirementTitle: 'Risk Assessment & Treatment Plan Status',
        description: 'Evaluation of enterprise risk register, residual risks, and automated drift detection telemetry.',
        evidenceProof: 'Executive Board endorsement of residual risk posture and cyber insurance coverage.'
      },
      {
        subclause: '9.3.2(g)',
        requirementTitle: 'Continual Improvement Opportunities',
        description: 'Review of post-quantum cryptography migration roadmap and automated compliance testing pipelines.',
        evidenceProof: 'FY2027 continuous compliance automation budget formally authorized.'
      }
    ],
    dataSource: 'SKANDA Executive Management Review Binder & Board Minutes Registry',
    lastUpdatedTimestamp: '2026-06-25T17:00:00Z',
    auditSignOffLead: 'Marcus Vance (CEO) & SriKarthiK (CISO)'
  }
};

// ----------------------------------------------------------------------------
// 2. VERIFIED COMPLIANCE CERTIFICATIONS & ATTESTATIONS
// ----------------------------------------------------------------------------
export const TRUST_CERTIFICATIONS: TrustCertification[] = [
  {
    id: 'cert_iso27001',
    name: 'ISO/IEC 27001:2022 (ISMS)',
    standardCode: 'ISO 27001',
    status: 'STAGE_2_SCHEDULED',
    statusLabel: 'Stage 1 Completed · Stage 2 Audit Scheduled',
    issuingBody: 'Accredited Certification Authority (UKAS / ANAB Registrar Track)',
    accreditationAuthority: 'International Accreditation Forum (IAF) Member',
    scopeSummary:
      'Information Security Management System (ISMS) governing SKANDA Enterprise Cloud GRC Platform, software development lifecycle (SDLC), cryptographic evidence vault, customer data processing, and cloud hosting infrastructure for Apex FinTech Solutions Ltd.',
    validFrom: undefined, // Certificate not yet issued: Stage 2 scheduled
    validUntil: undefined,
    lastAssessmentDate: '2026-09-10',
    nextAuditDate: '2026-10-28',
    leadAuditor: 'David Vance (Lead Auditor, ISO/IEC 27001)',
    reportClassification: 'PUBLIC',
    deliverables: [
      'Stage 1 Readiness Assessment Formal Workpaper',
      'Statement of Applicability (SoA) v2.0 (All 93 controls mapped)',
      'Management Review Meeting Minutes (Clause 9.3 Sign-Off)',
      'Internal Audit Synthesis Workpapers (Clause 9.2)'
    ],
    verificationHash: 'SHA256:5a297e83f36bde67b09119daebca30261bb893786fb3fb42d636f86e71d86778'
  },
  {
    id: 'cert_soc2_type2',
    name: 'SOC 2 Type II Attestation',
    standardCode: 'AICPA TSP 100',
    status: 'AUDIT_ACTIVE',
    statusLabel: 'Observation Window Active (6-Month Cadence)',
    issuingBody: 'Independent CPA Firm (AICPA Member)',
    accreditationAuthority: 'American Institute of CPAs (AICPA)',
    scopeSummary:
      'Trust Services Criteria: Security (CC1.0 - CC9.0), Availability (A1.0 - A1.3), and Confidentiality (C1.0 - C1.2) for the SKANDA SaaS Multi-Tenant Platform.',
    lastAssessmentDate: '2026-08-15',
    nextAuditDate: '2026-11-15',
    leadAuditor: 'Senior Engagement Partner, CPA',
    reportClassification: 'RESTRICTED_NDA',
    deliverables: [
      'SOC 2 Type II Final Report (Available upon observation window closure under mutual NDA)',
      'Management Assertion Letter',
      'System Description & Architecture Specification (Section 3)',
      'CPA Independent Auditor Opinion Letter'
    ],
    verificationHash: 'PENDING_OBSERVATION_WINDOW_CLOSE'
  },
  {
    id: 'cert_mas_trm',
    name: 'MAS TRM 2021 & Notice 655 Assessment',
    standardCode: 'MAS TRM Guidelines',
    status: 'VERIFIED',
    statusLabel: 'Baseline Cyber Hygiene Verified',
    issuingBody: 'Monetary Authority of Singapore (MAS) Framework Assurance',
    accreditationAuthority: 'Monetary Authority of Singapore Banking Regulations',
    scopeSummary:
      'Technology Risk Management Guidelines, Notice 644 (Critical Systems Availability & 1-Hour Incident Escalation), and Notice 655 (Cyber Hygiene & MFA Enforcement) for Financial Institutions and FinTech cloud providers.',
    lastAssessmentDate: '2026-09-22',
    nextAuditDate: '2027-03-22',
    leadAuditor: 'FinTech Compliance Advisory Desk',
    reportClassification: 'RESTRICTED_NDA',
    deliverables: [
      'MAS TRM Compliance Self-Assessment Matrix',
      'Notice 644 Critical Systems Recovery Ledger (RTO ≤ 4 Hours)',
      'Notice 655 Cyber Hygiene Audit Workpaper'
    ],
    verificationHash: 'SHA256:5a92580911c6e9e739c5529327bdb47630e1658c48bea3ed0e6af658bca4146a'
  },
  {
    id: 'cert_dpdp_pims',
    name: 'DPDP Act 2023 & ISO 27701 (PIMS)',
    standardCode: 'DPDP 2023 / ISO 27701',
    status: 'COMPLIANT',
    statusLabel: 'Fully Compliant · DPO Operating',
    issuingBody: 'Data Protection Board of India / Global Privacy Assessment',
    accreditationAuthority: 'Statutory Data Protection Framework',
    scopeSummary:
      'Digital Personal Data Protection Act (DPDP) 2023 consent architecture, Canonical Record of Processing Activities (RoPA), purpose-binding verification, multilingual notice delivery, and cross-border data transfer safeguards.',
    lastAssessmentDate: '2026-08-30',
    nextAuditDate: '2027-02-28',
    leadAuditor: 'Chief Privacy Officer & Data Protection Officer (DPO)',
    reportClassification: 'PUBLIC',
    deliverables: [
      'Canonical RoPA Register (Article 30 / DPDP §6)',
      'Notice Studio Multilingual Template Audit',
      'Data Subject Grievance Redressal SLA Protocol (<72h response)'
    ],
    verificationHash: 'SHA256:17cb612010fcdbafc00abcf33a99a0a89343b74c7e3ad307f99fa5e099679b61'
  },
  {
    id: 'cert_iso42001',
    name: 'ISO/IEC 42001:2023 (AI Governance)',
    standardCode: 'ISO 42001 AIMS',
    status: 'VERIFIED',
    statusLabel: 'AIMS Implementation Baseline Verified',
    issuingBody: 'AI Standards International Advisory',
    accreditationAuthority: 'ISO/IEC JTC 1/SC 42 Artificial Intelligence',
    scopeSummary:
      'Artificial Intelligence Management System (AIMS) governing machine learning models, algorithmic transparency, automated prompt injection defenses, bias mitigation, and data pipeline governance.',
    lastAssessmentDate: '2026-09-05',
    nextAuditDate: '2027-03-05',
    leadAuditor: 'Lead AI Ethics & Safety Auditor',
    reportClassification: 'PUBLIC',
    deliverables: [
      'ISO 42001 Statement of Applicability (SoA) Matrix',
      'AI Algorithmic Impact & Risk Assessment (Annex B)',
      'Prompt Injection Guardrail Verification Report'
    ],
    verificationHash: 'SHA256:d319dfb395d9d08dc036fc3cd09896c0346b97a06a7b7fe8b4c00593bc90237c'
  }
];

// ----------------------------------------------------------------------------
// 3. APPROVED CUSTOMER-FACING POLICIES
// ----------------------------------------------------------------------------
export const TRUST_POLICIES: TrustPolicyDocument[] = [
  {
    id: 'pol-sec-01',
    code: 'ISMS-POL-001',
    title: 'Information Security Management Policy',
    category: 'Security',
    version: '2.4',
    publishedDate: '2026-01-15',
    effectiveDate: '2026-01-15',
    nextReviewDate: '2027-01-15',
    approvalStatus: 'APPROVED',
    approvedBy: 'Executive Risk Committee & CISO',
    approvedByRole: 'Board of Directors & Chief Information Security Officer',
    summary:
      'Master organizational security charter establishing baseline security responsibilities, acceptable use, defense-in-depth architecture, and continuous compliance enforcement across all SKANDA systems.',
    publicExcerpt:
      'SKANDA enforces defense-in-depth controls across cloud infrastructure, application code, and operational processes. All employees and contractors are bound by strict non-disclosure obligations and mandatory quarterly security training.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:c0bf222683c708d066e7e0920562c60f242493f8ec4b36b40bf11431b053dc1f'
  },
  {
    id: 'pol-prv-02',
    code: 'POL-PRV-02',
    title: 'Customer Data Privacy & Protection Policy',
    category: 'Privacy',
    version: '2.1',
    publishedDate: '2026-02-01',
    effectiveDate: '2026-02-01',
    nextReviewDate: '2027-02-01',
    approvalStatus: 'APPROVED',
    approvedBy: 'Data Protection Officer & Legal Counsel',
    approvedByRole: 'DPO & Head of Legal',
    summary:
      'Defines data minimization, purpose limitation, lawful basis under DPDP Act 2023 and GDPR, and customer privacy rights including automated data subject request (DSR) handling.',
    publicExcerpt:
      'We process customer data solely to deliver the agreed SaaS services. SKANDA never sells customer data, trains external public AI models on customer confidential records, or engages subprocessors without written agreement.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:17cb612010fcdbafc00abcf33a99a0a89343b74c7e3ad307f99fa5e099679b61'
  },
  {
    id: 'pol-bcp-03',
    code: 'POL-BCP-03',
    title: 'Business Continuity & Disaster Recovery Plan',
    category: 'Resilience',
    version: '2.0',
    publishedDate: '2026-03-10',
    effectiveDate: '2026-03-10',
    nextReviewDate: '2027-03-10',
    approvalStatus: 'APPROVED',
    approvedBy: 'VP of Engineering & Head of Infrastructure',
    approvedByRole: 'Executive Operations Committee',
    summary:
      'Comprehensive resilience architecture establishing Recovery Point Objective (RPO < 15 min), Recovery Time Objective (RTO < 60 min), and multi-AZ continuous failover procedures.',
    publicExcerpt:
      'Our databases continuously replicate transaction logs to geographically distinct availability zones. Annual simulated disaster recovery drills test end-to-end failover, connection pooling reconstitution, and cryptographic data integrity validation.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:d319dfb395d9d08dc036fc3cd09896c0346b97a06a7b7fe8b4c00593bc90237c'
  },
  {
    id: 'pol-inc-04',
    code: 'INC-POL-001',
    title: 'Security Incident Response & Breach Notification SOP',
    category: 'Security',
    version: '2.2',
    publishedDate: '2026-02-15',
    effectiveDate: '2026-02-15',
    nextReviewDate: '2027-02-15',
    approvalStatus: 'APPROVED',
    approvedBy: 'CISO & Incident Command Team',
    approvedByRole: 'Head of Cyber Defense',
    summary:
      '24/7 Security Incident Response protocol outlining containment, forensic preservation, customer notification timelines (<24 hours for confirmed breaches), and MAS Notice 644 1-hour regulatory escalation.',
    publicExcerpt:
      'All security alerts are routed immediately to the 24/7 CISO on-call desk. In the event of a confirmed security incident impacting customer data, SKANDA notifies affected customer security teams within 24 hours of confirmation.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:b28c3b4e75aef652b73f9d6e7542942022b0ff3f3dc0fa2c0e0178564cb9059c'
  },
  {
    id: 'pol-acc-05',
    code: 'ISMS-POL-01',
    title: 'Identity, Access Control & MFA Policy',
    category: 'Access & Identity',
    version: '2.3',
    publishedDate: '2026-01-20',
    effectiveDate: '2026-01-20',
    nextReviewDate: '2027-01-20',
    approvalStatus: 'APPROVED',
    approvedBy: 'Lead Security Engineer & CISO',
    approvedByRole: 'DevSecOps & Identity Lead',
    summary:
      'Zero-trust access policy mandating hardware-token or authenticator MFA for 100% of internal staff, role-based access control (RBAC), quarterly access reviews, and immediate offboarding de-provisioning.',
    publicExcerpt:
      'Production environments are inaccessible via static credentials. Access is strictly granted via ephemeral, audit-logged Bastion sessions with just-in-time approval and mandatory hardware-backed MFA.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:5a92580911c6e9e739c5529327bdb47630e1658c48bea3ed0e6af658bca4146a'
  },
  {
    id: 'pol-doc-07',
    code: 'POL-DOC-07',
    title: 'ISO 27001 Clause 7.5 Documented Information SOP',
    category: 'Governance',
    version: '2.0',
    publishedDate: '2026-03-01',
    effectiveDate: '2026-03-01',
    nextReviewDate: '2027-03-01',
    approvalStatus: 'APPROVED',
    approvedBy: 'Lead Quality & ISO Architect',
    approvedByRole: 'Governance & Compliance Directorate',
    summary:
      'Defines the standard operating procedure for controlling documented information in accordance with ISO/IEC 27001:2022 Clause 7.5, tracing retention periods to governing regulations (MAS Notice 655 7-year audit retention for banking records, statutory commercial requirements, and customer contracts).',
    publicExcerpt:
      'All compliance records, audit working papers, risk registers, and executive minutes are indexed with unique identifiers, mandatory metadata headers, version numbers, and cryptographic SHA-256 signatures to guarantee non-repudiation.',
    classification: 'PUBLIC',
    sha256Hash: 'SHA256:5a297e83f36bde67b09119daebca30261bb893786fb3fb42d636f86e71d86778'
  }
];

// ----------------------------------------------------------------------------
// 4. AUTHORIZED THIRD-PARTY SUBPROCESSOR REGISTER
// ----------------------------------------------------------------------------
export const SUBPROCESSOR_REGISTER: SubprocessorEntry[] = [
  {
    id: 'sub_aws',
    name: 'Amazon Web Services (AWS)',
    corporateEntity: 'Amazon Web Services Singapore Private Limited',
    purpose: 'Core Cloud Hosting, Managed PostgreSQL (RDS Multi-AZ), KMS Envelope Key Management, Immutable S3 Evidence Vault',
    processingCategory: 'Cloud Infrastructure',
    dataCenterLocations: ['Singapore (ap-southeast-1)', 'United States (us-east-1)'],
    certifications: ['ISO/IEC 27001', 'ISO 27017', 'ISO 27018', 'SOC 1/2/3', 'FedRAMP High', 'PCI-DSS Level 1'],
    dpaStatus: 'EXECUTED_WITH_SCCS',
    dataEncryptedInTransit: true,
    dataEncryptedAtRest: true,
    zeroPiiRetention: false,
    lastSecurityAuditReview: '2026-08-10'
  },
  {
    id: 'sub_cloudflare',
    name: 'Cloudflare, Inc.',
    corporateEntity: 'Cloudflare, Inc. (Delaware, USA)',
    purpose: 'Global Anycast Edge CDN, DDoS Mitigation, Web Application Firewall (WAF), Managed DNS, and Zero-Trust Edge Filtering',
    processingCategory: 'Edge Network & WAF',
    dataCenterLocations: ['Global Anycast Edge Network (300+ Cities worldwide)'],
    certifications: ['ISO/IEC 27001', 'ISO 27701', 'SOC 2 Type II', 'PCI-DSS Level 1'],
    dpaStatus: 'EXECUTED_EU_US_DPF',
    dataEncryptedInTransit: true,
    dataEncryptedAtRest: true,
    zeroPiiRetention: true,
    lastSecurityAuditReview: '2026-07-15'
  },
  {
    id: 'sub_stripe',
    name: 'Stripe, Inc.',
    corporateEntity: 'Stripe Payments Singapore Pte. Ltd. / Stripe, Inc.',
    purpose: 'Customer Subscription Management & Payment Gateway (Zero customer payment card details stored on SKANDA servers)',
    processingCategory: 'Payment Processing',
    dataCenterLocations: ['United States', 'Singapore'],
    certifications: ['PCI-DSS Level 1 Service Provider', 'SOC 1/2 Type II'],
    dpaStatus: 'EXECUTED_WITH_SCCS',
    dataEncryptedInTransit: true,
    dataEncryptedAtRest: true,
    zeroPiiRetention: true,
    lastSecurityAuditReview: '2026-06-20'
  },
  {
    id: 'sub_sendgrid',
    name: 'Twilio SendGrid',
    corporateEntity: 'Twilio Inc. (California, USA)',
    purpose: 'Transactional Security Notifications, Password Resets & Audit Alert Dispatches (Zero customer PII stored in payload bodies)',
    processingCategory: 'Communications',
    dataCenterLocations: ['United States'],
    certifications: ['ISO/IEC 27001', 'SOC 2 Type II'],
    dpaStatus: 'EXECUTED_WITH_SCCS',
    dataEncryptedInTransit: true,
    dataEncryptedAtRest: true,
    zeroPiiRetention: true,
    lastSecurityAuditReview: '2026-05-18'
  }
];

// ----------------------------------------------------------------------------
// 5. PRE-APPROVED SECURITY QUESTIONNAIRE FAQS
// ----------------------------------------------------------------------------
export const PREAPPROVED_FAQS: PreapprovedSecurityFAQ[] = [
  {
    id: 'faq_encryption',
    category: 'Architecture & Cryptography',
    question: 'How is customer data encrypted in transit and at rest?',
    approvedAnswer:
      'Customer data is encrypted in transit using TLS 1.3 with strict Forward Secrecy (ECDHE-RSA/ECDHE-ECDSA) and HSTS enforced. All data at rest is encrypted using AES-256-GCM envelope encryption anchored in hardware Key Management Services (AWS KMS Customer Managed Keys - CMKs) with annual automatic key rotation.',
    mappedControls: ['ISO 27001 A.8.24', 'SOC 2 CC6.1', 'MAS TRM 11.1'],
    sourceStandards: ['ISO/IEC 27001:2022', 'NIST SP 800-57', 'FIPS 140-2'],
    evidenceReference: 'KMS-ENCRYPTION-ARCHITECTURE-v2.0.pdf',
    lastVerifiedDate: '2026-09-15',
    verifiedBy: 'Karthik J. (CISO)'
  },
  {
    id: 'faq_tenant_isolation',
    category: 'Architecture & Cryptography',
    question: 'How does SKANDA guarantee multi-tenant logical and data isolation?',
    approvedAnswer:
      'Tenant isolation is enforced directly at the database kernel layer using PostgreSQL Row-Level Security (RLS) policies. Every SQL query automatically injects a verified tenant_id predicate derived from cryptographically signed JWT session tokens. Direct raw queries are blocked from accessing cross-tenant rows even if application code were compromised.',
    mappedControls: ['ISO 27001 A.8.31', 'SOC 2 CC6.3', 'MAS TRM 5.3'],
    sourceStandards: ['ISO/IEC 27001:2022', 'OWASP Top 10 A01:2021'],
    evidenceReference: 'RLS-KERNEL-TEST-REPORT-2026.pdf',
    lastVerifiedDate: '2026-09-18',
    verifiedBy: 'DevSecOps Lead'
  },
  {
    id: 'faq_pentest',
    category: 'Incident Response & SLAs',
    question: 'How frequently does SKANDA undergo independent third-party penetration testing?',
    approvedAnswer:
      'SKANDA engages independent CREST-accredited and OSCP-certified penetration testing firms at least annually, and following any major architectural release. The test scope encompasses external web applications, API endpoints, cloud configurations, and multi-tenant isolation boundaries. Executive summaries are available to prospective customers under mutual NDA.',
    mappedControls: ['ISO 27001 A.8.8', 'SOC 2 CC7.1', 'MAS TRM 13.2'],
    sourceStandards: ['ISO/IEC 27001:2022', 'CREST Defensible Security'],
    evidenceReference: 'CREST-ANNUAL-PENTEST-2026-EXEC-SUMMARY.pdf',
    lastVerifiedDate: '2026-08-20',
    verifiedBy: 'David Vance (Lead External Auditor)'
  },
  {
    id: 'faq_mfa',
    category: 'Access Control & Authentication',
    question: 'Is Multi-Factor Authentication (MFA) mandatory for employees accessing systems?',
    approvedAnswer:
      'Yes. MFA is mandatory for 100% of SKANDA employees, contractors, and administrators across all corporate systems, code repositories, cloud consoles, and email. SMS-based 2FA is prohibited; only FIDO2 WebAuthn hardware security keys or time-based one-time password (TOTP) authenticator applications are permitted.',
    mappedControls: ['ISO 27001 A.5.17', 'SOC 2 CC6.1', 'MAS TRM 9.1', 'MAS Notice 655 Req 1'],
    sourceStandards: ['ISO/IEC 27001:2022', 'NIST SP 800-63B AAL2'],
    evidenceReference: 'IAM-MFA-ENFORCEMENT-TELEMETRY-2026.json',
    lastVerifiedDate: '2026-09-01',
    verifiedBy: 'Identity & Access Lead'
  },
  {
    id: 'faq_breach_sla',
    category: 'Incident Response & SLAs',
    question: 'What is the Service Level Agreement (SLA) for notifying customers of a security incident?',
    approvedAnswer:
      'In the event of a confirmed security incident impacting customer confidential data or personal information, SKANDA will notify affected customer security contacts without undue delay and no later than 24 hours after confirmation. For financial institutions subject to MAS Notice 644, regulatory escalation occurs within 1 hour.',
    mappedControls: ['ISO 27001 A.5.24', 'SOC 2 CC7.3', 'MAS Notice 644 Requirement 2'],
    sourceStandards: ['ISO/IEC 27001:2022', 'MAS Notice 644', 'GDPR Article 33'],
    evidenceReference: 'INCIDENT-RESPONSE-PLAN-v2.2.pdf',
    lastVerifiedDate: '2026-08-28',
    verifiedBy: 'Incident Commander'
  },
  {
    id: 'faq_ai_privacy',
    category: 'Data Privacy & DPDP',
    question: 'Does SKANDA use customer confidential data or prompts to train public AI models?',
    approvedAnswer:
      'No. SKANDA strictly enforces zero-data-retention and zero-training policies with enterprise AI model providers. Customer compliance documents, risk entries, and questionnaires are never used to train, retrain, or improve foundational AI models. Inference calls run through private enterprise VPC endpoints with data segregation.',
    mappedControls: ['ISO 42001 A.6.2', 'ISO 27701 7.2', 'DPDP Act §6'],
    sourceStandards: ['ISO/IEC 42001:2023', 'EU AI Act Article 10'],
    evidenceReference: 'AI-GOVERNANCE-ENTERPRISE-PACT.pdf',
    lastVerifiedDate: '2026-09-12',
    verifiedBy: 'AI Ethics & Privacy Officer'
  }
];
