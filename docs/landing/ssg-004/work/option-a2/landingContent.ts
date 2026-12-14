// ============================================================================
// SKANDA ENTERPRISE GRC PLATFORM
// PUBLIC LANDING PAGE CONTENT CONFIGURATION
// Path: src/components/landing/landingContent.ts
//
// Governed by SKANDA-LPT-001 (Claims Control & Section 1)
// Every statement is bound to a Claim ID in docs/landing-transformation/CLAIMS_REGISTER.md.
// All destinations conform to docs/landing-transformation/LINK_INVENTORY.md.
// No invented metrics, no customer logos, no superlatives, no certification claims.
// ============================================================================

import {
  ShieldCheck,
  Lock,
  Layers,
  Activity,
  FileCheck2,
  Cpu,
  CheckCircle2,
  Compass,
  ListOrdered,
  UploadCloud,
  FileSearch,
  Sparkles,
  Bot,
  Database,
  KeyRound,
  History,
  Scale,
  RefreshCw,
  GitBranch,
  FolderGit2
} from 'lucide-react';

export interface NavDropdownItem {
  label: string;
  description: string;
  href: string;
  claimId?: string;
}

export interface NavMenuItem {
  label: string;
  href: string;
  dropdownItems?: NavDropdownItem[];
}

export interface TrustItem {
  icon: any;
  title: string;
  description: string;
  claimId: string;
}

export interface CapabilityCard {
  icon: any;
  title: string;
  description: string;
  anchorHref: string;
  claimId: string;
}

export interface JourneyStep {
  stepNumber: number;
  title: string;
  description: string;
  icon: any;
}

export interface FrameworkItem {
  code: string;
  title: string;
  category: string;
  description: string;
  status: 'AVAILABLE' | 'IN_DEVELOPMENT' | 'ROADMAP';
  statusLabel: string;
  badgeColor: 'emerald' | 'amber' | 'slate';
}

export interface SecurityControlProof {
  icon: any;
  title: string;
  technicalMechanism: string;
  verifiedEvidence: string;
}

export const LANDING_CONTENT = {
  header: {
    logoLabel: 'SKANDA',
    logoTagline: 'Continuous GRC & Zero-Trust Architecture',
    navItems: [
      {
        label: 'Platform',
        href: '#capabilities',
        dropdownItems: [
          { label: 'Compliance Management', description: 'Structured control mapping and multi-framework readiness.', href: '#capabilities' },
          { label: 'Risk Management', description: 'Threat modeling, risk registers, and automated treatment.', href: '#capabilities' },
          { label: 'Policy Governance', description: 'Policy drafting, approval matrix, and version history.', href: '#capabilities' },
          { label: 'Audit & Assurance', description: 'Internal audit planning, sampling, and digital audit packs.', href: '#capabilities' },
          { label: 'Evidence Vault', description: 'Tamper-evident artifact storage with freshness monitoring.', href: '#capabilities' },
          { label: 'AI Governance', description: 'ISO/IEC 42001 assessment and safe model governance.', href: '#ai-governance' },
        ]
      },
      {
        label: 'Solutions',
        href: '#how-it-works',
        dropdownItems: [
          { label: 'New to Compliance', description: 'Guided 4-step roadmap for teams without GRC experience.', href: '#how-it-works' },
          { label: 'Continuous Compliance', description: 'Automated telemetry validation and configuration drift alerts.', href: '#continuous-compliance' },
          { label: 'Enterprise Security', description: 'Multi-tenant isolation, RBAC, and cryptographic audit chains.', href: '#enterprise-security' },
        ]
      },
      {
        label: 'Frameworks',
        href: '#frameworks'
      },
      {
        label: 'Security',
        href: '#enterprise-security'
      }
    ] as NavMenuItem[],
    ctaSignIn: { label: 'Sign in', href: '/signin' },
    ctaGetStarted: { label: 'Set up my organisation', href: '/app/onboarding_survey' },
  },

  hero: {
    eyebrow: 'Governance, Risk & Compliance',
    headline: 'Get compliant step by step — even if you have never done it before.',
    description: 'SKANDA guides your team from the first question to audit readiness, and keeps you compliant after that. Every step says what it is, why it matters and what to do next.',
    primaryCta: { label: 'Set up my organisation', href: '/app/onboarding_survey' },
    secondaryCta: { label: 'I already have an account', href: '/signin' },
    trustLabel: 'Deterministic enterprise governance • Multi-tenant isolated • Human-in-the-loop review',
  },

  trustStrip: [
    {
      icon: ShieldCheck,
      title: 'Enterprise RBAC',
      description: '7 canonical roles with strict privilege separation and zero escalation paths.',
      claimId: 'CLM-003'
    },
    {
      icon: Database,
      title: 'Tenant Isolation',
      description: 'Cryptographic tenant context binding across all database queries and storage keys.',
      claimId: 'CLM-004'
    },
    {
      icon: Activity,
      title: 'Continuous Assurance',
      description: 'Deterministic control evaluation and automated evidence freshness sweeps.',
      claimId: 'CLM-005'
    },
    {
      icon: Lock,
      title: 'Evidence Provenance',
      description: 'SHA-256 version digests and WORM-verified chain of custody on all records.',
      claimId: 'CLM-006'
    },
    {
      icon: Sparkles,
      title: 'AI Policy Synthesis',
      description: 'Draft generation bound to 12-dimension quality scoring and segregation of duties.',
      claimId: 'CLM-007'
    }
  ] as TrustItem[],

  capabilities: {
    headline: 'Everything you need to manage governance, risk and compliance.',
    subheadline: 'Integrated GRC workflows connecting organizational context, statutory obligations, and technical evidence.',
    cards: [
      {
        icon: Compass,
        title: 'Compliance Management',
        description: 'Structured workflows, control mapping, and readiness tracking across multiple industry standards.',
        anchorHref: '#frameworks',
        claimId: 'CLM-008'
      },
      {
        icon: Activity,
        title: 'Risk Management',
        description: 'Risk register, threat modeling, vulnerability tracking, and automated mitigation planning.',
        anchorHref: '#enterprise-security',
        claimId: 'CLM-009'
      },
      {
        icon: FileSearch,
        title: 'Audit Management',
        description: 'Internal audit programs, sampling methodology, auditor portals, and digital audit packs.',
        anchorHref: '#how-it-works',
        claimId: 'CLM-010'
      },
      {
        icon: FileCheck2,
        title: 'Policy & Document Management',
        description: 'Production-grade policy drafting, approval workflows with segregation of duties, and version history.',
        anchorHref: '#enterprise-security',
        claimId: 'CLM-011'
      },
      {
        icon: UploadCloud,
        title: 'Evidence Vault',
        description: 'Secure document storage, automated freshness checks, and tamper-evident audit trails.',
        anchorHref: '#enterprise-security',
        claimId: 'CLM-012'
      },
      {
        icon: Cpu,
        title: 'AI Governance & Security',
        description: 'Evaluate AI models against ISO/IEC 42001, manage AI risks, and govern safe organizational usage.',
        anchorHref: '#ai-governance',
        claimId: 'CLM-013'
      }
    ] as CapabilityCard[]
  },

  howItWorks: {
    headline: 'Your compliance journey, simplified.',
    subheadline: 'A structured, deterministic path designed to guide teams from initial baseline to audit readiness.',
    steps: [
      {
        stepNumber: 1,
        title: 'Understand Your Organisation',
        description: 'Answer tailored questions regarding your operational jurisdictions, technology stack, and business model. SKANDA maps your corporate profile to applicable standards.',
        icon: Compass
      },
      {
        stepNumber: 2,
        title: 'Build Your Compliance Roadmap',
        description: 'Receive an automated gap analysis identifying required controls, missing policies, and prioritized remediation actions ordered by compliance criticality.',
        icon: ListOrdered
      },
      {
        stepNumber: 3,
        title: 'Implement and Collect Evidence',
        description: 'Assign tasks to responsible teams, draft required governance procedures with AI assistance, and attach verifiable operational evidence directly to controls.',
        icon: UploadCloud
      },
      {
        stepNumber: 4,
        title: 'Validate and Maintain Compliance',
        description: 'Execute internal audits, conduct supervisor reviews, monitor continuous control freshness, and generate verified digital binders for third-party assessors.',
        icon: CheckCircle2
      }
    ] as JourneyStep[]
  },

  frameworks: {
    headline: 'One platform. Multiple compliance frameworks.',
    subheadline: 'Crosswalk controls once and satisfy multiple statutory standards simultaneously. Availability statuses reflect active repository implementation.',
    items: [
      {
        code: 'ISO-27001',
        title: 'ISO/IEC 27001:2022',
        category: 'Information Security Management',
        description: 'Comprehensive 93-control Annex A implementation with full Statement of Applicability (SoA) lifecycle.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'ISO-27701',
        title: 'ISO/IEC 27701:2019',
        category: 'Privacy Information Management',
        description: 'PIMS extension addressing controller and processor obligations aligned with global privacy standards.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'ISO-42001',
        title: 'ISO/IEC 42001:2023',
        category: 'Artificial Intelligence Management',
        description: 'Dedicated AI governance controls evaluating model transparency, algorithmic fairness, and data risk.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'SOC-2',
        title: 'SOC 2 (Type 1 & Type 2)',
        category: 'Trust Services Criteria',
        description: 'Trust criteria coverage across Security, Availability, Processing Integrity, Confidentiality, and Privacy.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'GDPR',
        title: 'General Data Protection Regulation',
        category: 'European Privacy Law',
        description: 'Articles 5–32 statutory obligations, data protection impact assessments (DPIA), and breach logging.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'DPDP-2023',
        title: 'DPDP Act 2023 (India)',
        category: 'Data Protection Law',
        description: 'Data Principal consent workflows, Data Fiduciary obligations, and statutory grievance mechanisms.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'MAS-TRM',
        title: 'MAS TRM Guidelines (Singapore)',
        category: 'Financial Technology Governance',
        description: 'Technology risk management notices, cyber hygiene standards, and critical infrastructure resilience.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'NIST-CSF',
        title: 'NIST Cybersecurity Framework 2.0',
        category: 'Cybersecurity Baseline',
        description: 'Structured mapping across Govern, Identify, Protect, Detect, Respond, and Recover functions.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'HIPAA',
        title: 'HIPAA Security & Privacy Rules',
        category: 'Healthcare Data Protection (US)',
        description: '45 CFR Parts 160 & 164 safeguards for electronic Protected Health Information (ePHI), Risk Analysis, BAA register, and 4-factor Breach SLA.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'PCI-DSS',
        title: 'PCI-DSS v4.0',
        category: 'Payment Card Security',
        description: 'Cardholder data environment (CDE) controls, Req 1–12 assessment, ASV/pentest tracking, and SAQ/RoC & TRA readiness.',
        status: 'AVAILABLE',
        statusLabel: 'Available',
        badgeColor: 'emerald'
      },
      {
        code: 'NIST-800-53',
        title: 'NIST SP 800-53 Rev. 5',
        category: 'Federal Information Security',
        description: 'Catalog mapping for federal and enterprise security control baselines (Low, Moderate, High).',
        status: 'IN_DEVELOPMENT',
        statusLabel: 'In development',
        badgeColor: 'amber'
      },
      {
        code: 'CIS-CONTROLS',
        title: 'CIS Critical Security Controls v8',
        category: 'Defensive Security Baselines',
        description: 'Implementation Groups 1, 2, and 3 prioritized actions for foundational cybersecurity hygiene.',
        status: 'IN_DEVELOPMENT',
        statusLabel: 'In development',
        badgeColor: 'amber'
      },
      {
        code: 'ISO-22301',
        title: 'ISO 22301:2019',
        category: 'Business Continuity Management',
        description: 'Business impact analysis (BIA), disaster recovery runbooks, and operational resilience testing.',
        status: 'ROADMAP',
        statusLabel: 'Roadmap – not yet available',
        badgeColor: 'slate'
      },
      {
        code: 'CSA-STAR',
        title: 'CSA Cloud Controls Matrix (CCM)',
        category: 'Cloud Security Assurance',
        description: 'Cloud service provider security capability evaluation and CAIQ questionnaire readiness.',
        status: 'ROADMAP',
        statusLabel: 'Roadmap – not yet available',
        badgeColor: 'slate'
      },
      {
        code: 'ISO/IEC 26585:2026',
        title: 'Information technology — Cybersecurity — Secure software development framework',
        category: 'Secure Software Development Governance',
        description: 'Publication status: Published — November 2026. International cybersecurity framework for governing and assuring secure software development practices across the software development lifecycle.',
        status: 'IN_DEVELOPMENT',
        statusLabel: 'Under Development',
        badgeColor: 'amber'
      }
    ] as FrameworkItem[]
  },

  aiGrc: {
    headline: 'Make compliance intelligent.',
    subheadline: 'Harness enterprise AI assistance to accelerate documentation, interpret regulatory clauses, and govern internal AI deployments without sacrificing human accountability.',
    blocks: [
      {
        title: 'SKANDA AI Copilot',
        badge: 'Production Available',
        badgeColor: 'emerald',
        description: 'Interactive compliance assistant designed to synthesize verified organizational facts and statutory clauses into production-grade policies and standard operating procedures.',
        capabilities: [
          'Generates complete 12-section ISO 27001 policies and structured 5-step SOPs.',
          'Statement-level source traceability tagging (Framework, Org Fact, or Assumption).',
          'Automated 12-dimension quality scoring evaluating clarity, enforceability, and RACI.',
          'Strict human-in-the-loop review: AI agents are programmatically blocked from approving or publishing policies.'
        ],
        claimId: 'CLM-014'
      },
      {
        title: 'SKANDA AI Guardian',
        badge: 'Roadmap / In Development',
        badgeColor: 'amber',
        description: 'Enterprise AI monitoring and governance framework protecting organizational data and ensuring compliant usage of frontier AI models across corporate endpoints.',
        capabilities: [
          'Enterprise telemetry schema v2 designed for real-time prompt data classification.',
          'Privacy-first architecture: individual surveillance and employee monitoring strictly locked.',
          'Zero-trust telemetry ingestion with tamper-evident HMAC signature verification.',
          'Automated detection of sensitive organizational IP and regulated data egress.'
        ],
        claimId: 'CLM-015'
      }
    ]
  },

  continuousCompliance: {
    headline: "Compliance doesn't stop after certification.",
    subheadline: 'Replace annual fire drills with automated, continuous assurance. Maintain an evergreen audit posture backed by persistent evidence telemetry.',
    features: [
      { title: 'Continuous Telemetry Ingestion', desc: 'Normalized canonical event stream from cloud, IdP, and MDM providers.' },
      { title: 'Deterministic Drift Detection', desc: 'Identifies unapproved configuration changes and flags control deficiencies.' },
      { title: 'Automated Freshness Sweeps', desc: 'Monitors evidence expiration dates and notifies control owners before validity lapses.' },
      { title: 'Tamper-Evident Ledger', desc: 'Immutable audit trail capturing all configuration changes, grants, and waivers.' },
      { title: 'Segregation of Duties Enforcement', desc: 'Prevents single-actor fraud by requiring independent author, reviewer, and approver.' },
      { title: 'Continuous Readiness KPIs', desc: 'Mathematically derived implementation scores based exclusively on verified records.' },
      { title: 'Auditor Digital Binders', desc: 'Export self-contained, cryptographically verifiable compliance evidence packages.' },
      { title: 'Zero Data Hallucination', desc: 'Unsupplied context items are strictly marked NEEDS_CLIENT_INPUT and blocked from publication.' }
    ]
  },

  enterpriseSecurity: {
    headline: 'Security and accountability built into the platform.',
    subheadline: 'Multi-tenant enterprise SaaS architecture engineered for zero-trust authorization, cryptographic integrity, and data sovereignty.',
    proofs: [
      {
        icon: KeyRound,
        title: 'Role-Based Access Control (RBAC)',
        technicalMechanism: '7 canonical platform roles with server-side permission gates enforcing least privilege.',
        verifiedEvidence: 'Verified by tests/rbac-authorization.test.ts (47/47 passing tests).'
      },
      {
        icon: Database,
        title: 'Strict Multi-Tenant Isolation',
        technicalMechanism: 'Verified JWT tenant context enforced at router level; cross-tenant object access returns 404/undefined.',
        verifiedEvidence: 'Verified by server/lib/tenantGuard.ts and automated multi-tenant suites.'
      },
      {
        icon: Scale,
        title: 'Segregation of Duties (SoD)',
        technicalMechanism: 'Document authors and automated AI agents are strictly blocked from approving governance policies.',
        verifiedEvidence: 'Enforced by PolicyGovernanceEngine.evaluateApprovalAuthorization().'
      },
      {
        icon: History,
        title: 'Cryptographic Version Integrity',
        technicalMechanism: 'SHA-256 version digests computed over document metadata, clauses, and author identities.',
        verifiedEvidence: 'Emitted by PolicyVersionIntegrityService on every draft version.'
      },
      {
        icon: Lock,
        title: 'Secure Evidence Chain of Custody',
        technicalMechanism: 'Magic-byte MIME verification, SHA-256 file hashing, and immutable WORM retention tracking.',
        verifiedEvidence: 'Verified by SecureEvidencePipelineService and SecureEvidenceService.'
      },
      {
        icon: ShieldCheck,
        title: 'Publication Quality Gating',
        technicalMechanism: 'Automated inspection blocks unapproved drafts or unresolved placeholders from entering publication.',
        verifiedEvidence: 'Enforced by PolicyGovernanceEngine.validatePublicationQualityGate().'
      }
    ] as SecurityControlProof[]
  },

  conversion: {
    headline: 'Your compliance journey starts here.',
    description: 'Transform continuous compliance from a chaotic spreadsheet sprint into an automated, trustworthy enterprise operating system.',
    primaryCta: { label: 'Set up your organisation', href: '/app/onboarding_survey' },
    secondaryCta: { label: 'Sign in to SKANDA', href: '/signin' }
  },

  footer: {
    brandStatement: 'SKANDA — Enterprise Governance, Risk and Compliance Platform.',
    disclaimer: 'SKANDA is a compliance management and readiness software platform, not an accredited certification body or legal counsel. Framework titles are nominative references. Platform readiness indicators evaluate internal control execution.',
    columns: [
      {
        title: 'Platform',
        links: [
          { label: 'Compliance Management', href: '#capabilities' },
          { label: 'Risk Intelligence', href: '#capabilities' },
          { label: 'Policy Governance', href: '#capabilities' },
          { label: 'Evidence Vault', href: '#capabilities' },
          { label: 'AI Governance', href: '#ai-governance' },
        ]
      },
      {
        title: 'Solutions',
        links: [
          { label: 'New to Compliance', href: '#how-it-works' },
          { label: 'Continuous Compliance', href: '#continuous-compliance' },
          { label: 'Enterprise Security', href: '#enterprise-security' },
          { label: 'Audit Readiness', href: '#how-it-works' },
        ]
      },
      {
        title: 'Frameworks',
        links: [
          { label: 'ISO/IEC 27001:2022', href: '#frameworks' },
          { label: 'SOC 2 Type 2', href: '#frameworks' },
          { label: 'ISO/IEC 42001 (AI)', href: '#frameworks' },
          { label: 'GDPR & DPDP Act', href: '#frameworks' },
          { label: 'MAS TRM Guidelines', href: '#frameworks' },
        ]
      },
      {
        title: 'Security & Trust',
        links: [
          { label: 'RBAC Authorization', href: '#enterprise-security' },
          { label: 'Tenant Isolation', href: '#enterprise-security' },
          { label: 'Segregation of Duties', href: '#enterprise-security' },
          { label: 'Evidence Integrity', href: '#enterprise-security' },
        ]
      }
    ],
    copyright: `© ${new Date().getFullYear()} SKANDA Technologies. All rights reserved.`
  }
} as const;
