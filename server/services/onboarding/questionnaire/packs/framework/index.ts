// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACKS REGISTRY (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/index.ts
//
// Registry of all 6 framework discovery packs with formal Coverage Matrices.
// All packs are executor-authored structured data: DRAFT, UNREVIEWED, AI_AUTHORED.
// ============================================================================

import type { QuestionPack } from '../../types.js';
import { ISO27001_PACK } from './iso27001Pack.js';
import { ISO27701_PACK } from './iso27701Pack.js';
import { ISO42001_PACK } from './iso42001Pack.js';
import { SOC2_PACK } from './soc2Pack.js';
import { GDPR_PACK } from './gdprPack.js';
import { DPDP_PACK } from './dpdpPack.js';

export interface FrameworkCoverageMatrix {
  frameworkId: string;
  frameworkName: string;
  targetedEdition: string;
  statedPurpose: string;
  areasTouched: string[];
  areasNotTouched: string[];
  isCompleteAssessment: false;
  claimsDisclaimer: string;
}

export const ALL_FRAMEWORK_PACKS: QuestionPack[] = [
  ISO27001_PACK,
  ISO27701_PACK,
  ISO42001_PACK,
  SOC2_PACK,
  GDPR_PACK,
  DPDP_PACK,
];

export const FRAMEWORK_PACKS_MAP: Record<string, QuestionPack> = {
  'ISO/IEC 27001:2022': ISO27001_PACK,
  'ISO/IEC 27701:2019': ISO27701_PACK,
  'ISO/IEC 42001:2023': ISO42001_PACK,
  'SOC 2 (2017 TSC)': SOC2_PACK,
  'GDPR (2016/679)': GDPR_PACK,
  'DPDP Act 2023': DPDP_PACK,
};

export const FRAMEWORK_COVERAGE_MATRICES: Record<string, FrameworkCoverageMatrix> = {
  'ISO/IEC 27001:2022': {
    frameworkId: 'fw_iso27001_2022',
    frameworkName: 'ISO/IEC 27001:2022',
    targetedEdition: 'ISO/IEC 27001:2022 (with AMD 1:2024 climate actions consideration)',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'Clause 4.3 (ISMS Scoping Boundary)',
      'Clause 5.2 (Information Security Policy)',
      'Annex A Control 8.5 (Secure Authentication & MFA)',
      'Annex A Control 5.24 (Incident Management Planning)',
    ],
    areasNotTouched: [
      'Comprehensive audit of all 93 Annex A controls',
      'Clause 9 (Internal audit performance evaluation)',
      'Clause 10 (Nonconformity and corrective action audit)',
      'Evidence verification and sampling',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'This discovery pack gathers preliminary organizational context only. It is not an ISO certification audit and makes zero claim of conformity.',
  },

  'ISO/IEC 27701:2019': {
    frameworkId: 'fw_iso27701_2019',
    frameworkName: 'ISO/IEC 27701:2019',
    targetedEdition: 'ISO/IEC 27701:2019 (PIMS extension to ISO/IEC 27001)',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'Clause 5.2 / 5.4 (PIMS Role: PII Controller vs Processor)',
      'Clause 5.2.2 (Information Security & Privacy Policy)',
      'Clause 7.3.2 / 8.2.2 (Data Subject Rights mechanisms)',
    ],
    areasNotTouched: [
      'Clause 7/8 full control inventory',
      'Cross-border transfer impact assessments (TIA)',
      'Third-party processor contractual auditing',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'This discovery pack identifies preliminary PIMS scope only. It does not certify privacy management conformity.',
  },

  'ISO/IEC 42001:2023': {
    frameworkId: 'fw_iso42001_2023',
    frameworkName: 'ISO/IEC 42001:2023',
    targetedEdition: 'ISO/IEC 42001:2023 (Artificial Intelligence Management System)',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'Clause 4.3 (AI Role Taxonomy: Producer, Integrator, User)',
      'Annex B Control B.7.2 (Training Data Provenance & Copyright)',
      'Annex B Control B.9.3 (Human Oversight & Safety Review)',
    ],
    areasNotTouched: [
      'Exhaustive algorithmic bias audits and red-teaming',
      'Model parameter validation and weight verification',
      'Formal AI Impact Assessment (AIIA) regulatory certification',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'Gathers preliminary AI governance posture. It does not certify AI systems or guarantee alignment with AI safety acts.',
  },

  'SOC 2 (2017 TSC)': {
    frameworkId: 'fw_soc2_tsc_2017',
    frameworkName: 'SOC 2 (2017 TSC)',
    targetedEdition: 'AICPA TSP Section 100 (2017 Trust Services Criteria with revised points of focus)',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'TSC Scoping (Security baseline + optional Availability, Confidentiality, PI, Privacy)',
      'CC1.1 / CC1.2 (COSO Principle 1: Management Tone & Governance Policy)',
      'CC8.1 (Change Management & Peer Review)',
    ],
    areasNotTouched: [
      'Operating effectiveness testing over minimum 6-month examination period',
      'CPA population sampling and evidence inspection',
      'Service Organization Control (SOC) examination report issuance',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'SOC 2 is an independent CPA attestation framework, not a certification. This pack provides readiness scoping only.',
  },

  'GDPR (2016/679)': {
    frameworkId: 'fw_gdpr_2016_679',
    frameworkName: 'GDPR (2016/679)',
    targetedEdition: 'Regulation (EU) 2016/679 of the European Parliament and of the Council',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'Article 3 (Territorial Scope & EU Establishment)',
      'Article 30 (Record of Processing Activities - RoPA)',
      'Chapter V Articles 44-49 (International Transfer Safeguards)',
    ],
    areasNotTouched: [
      'Full legal audit of all 99 Articles',
      'Formal Data Protection Impact Assessments (DPIA)',
      'Supervisory authority notification validation',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'This discovery pack identifies GDPR organizational context. It does not constitute legal advice or certify compliance.',
  },

  'DPDP Act 2023': {
    frameworkId: 'fw_dpdp_act_2023',
    frameworkName: 'DPDP Act 2023',
    targetedEdition: 'Digital Personal Data Protection Act, 2023 (Act No. 22 of 2023, India)',
    statedPurpose: 'Organizational context discovery for onboarding',
    areasTouched: [
      'Section 10 (Significant Data Fiduciary - SDF Classification Discovery)',
      'Section 5 & 6 (Multilingual Itemized Notice & Consent Discovery)',
      'Section 8(10) (Grievance Redressal Architecture)',
    ],
    areasNotTouched: [
      'Data Protection Board of India (DPBI) registration and inquiry protocols',
      'Children and person with disability consent verification auditing (Section 9)',
      'Exhaustive cross-border transfer restriction tracking under Central Government rules',
    ],
    isCompleteAssessment: false,
    claimsDisclaimer:
      'Identifies preliminary DPDP statutory context. It does not certify compliance with Indian data protection laws.',
  },
};

export function getFrameworkPackByName(name: string): QuestionPack | undefined {
  return FRAMEWORK_PACKS_MAP[name];
}

export function getFrameworkCoverageMatrix(name: string): FrameworkCoverageMatrix | undefined {
  return FRAMEWORK_COVERAGE_MATRICES[name];
}
