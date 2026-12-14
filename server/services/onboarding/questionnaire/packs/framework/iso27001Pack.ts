// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - ISO/IEC 27001:2022 (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/iso27001Pack.ts
//
// Organizational context discovery for ISO/IEC 27001:2022 onboarding.
// Original context-gathering questions; clause references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const ISO27001_PACK: QuestionPack = {
  packId: 'fw_iso27001_2022',
  version: '1.0.0',
  title: 'ISO/IEC 27001:2022 Discovery Pack',
  description: 'Organizational context and scoping discovery for ISO/IEC 27001:2022 information security management.',
  framework: 'ISO/IEC 27001:2022',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'iso27001_isms_scope',
      questionKey: 'sec.isms.scope_definition',
      stage: 2,
      section: 'isms_scope',
      textKey: 'iso27001_isms_scope',
      plainLanguageWording: 'What parts of your business will be covered by your information security program?',
      professionalWording: 'What is the preliminary organizational and technical boundary for the Information Security Management System (ISMS)?',
      whyAmIBeingAsked: 'Establishes the scoping perimeter required for Clause 4.3.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'ENTIRE_COMPANY', labelKey: 'entire', labelPlain: 'Entire Organization (All business units, products, and locations)' },
        { value: 'SPECIFIC_PRODUCT', labelKey: 'product', labelPlain: 'Specific SaaS Product Line or Customer Service Enclave' },
        { value: 'SPECIFIC_BUSINESS_UNIT', labelKey: 'bu', labelPlain: 'Specific Business Unit or Subsidiary Company' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27001:2022', clauseOrControl: 'Clause 4.3', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'ISMS_GOVERNANCE' },
    },
    {
      id: 'iso27001_security_policy_approved',
      questionKey: 'sec.gov.policy_approved',
      stage: 3,
      section: 'leadership',
      textKey: 'iso27001_security_policy_approved',
      plainLanguageWording: 'Does your company have an information security policy approved by executive management?',
      professionalWording: 'Has an overarching Information Security Policy been formally approved by top management and communicated to personnel?',
      whyAmIBeingAsked: 'Discovers existing foundational policy documentation (Clause 5.2 / Control 5.1).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, formal policy approved and reviewed within the past 12 months', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Draft policy exists or approved more than 12 months ago', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No formalized information security policy currently exists', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27001:2022', clauseOrControl: 'Clause 5.2 / Control 5.1', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'LEADERSHIP', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'iso27001_mfa_enforcement',
      questionKey: 'sec.auth.mfa_enforced',
      stage: 5,
      section: 'access_control',
      textKey: 'iso27001_mfa_enforcement',
      plainLanguageWording: 'Is multi-factor authentication (MFA) required for email, cloud platforms, and internal tools?',
      professionalWording: 'Is multi-factor authentication (MFA) technically enforced for all personnel accessing cloud consoles, code repositories, and SaaS systems?',
      whyAmIBeingAsked: 'Assesses technical identity safeguards (Control 8.5 Secure Authentication).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, enforced for 100% of staff with FIDO2 hardware keys or authenticator apps', maturityLevel: 5 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Enforced for administrators, optional or SMS for regular employees', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Passwords only, MFA not systematically enforced', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27001:2022', clauseOrControl: 'Control 8.5', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'ACCESS_CONTROL', maturityMapping: { YES: 5, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'iso27001_incident_management',
      questionKey: 'sec.ops.incident_response_process',
      stage: 5,
      section: 'operations',
      textKey: 'iso27001_incident_management',
      plainLanguageWording: 'Do you have a written procedure for reporting and handling security breaches or outages?',
      professionalWording: 'Is a documented Information Security Incident Management procedure operational with designated escalation contacts?',
      whyAmIBeingAsked: 'Discovers operational incident readiness (Control 5.24 - 5.28).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, documented response plan tested via tabletop exercise', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Informal response process without written procedure', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No defined incident response process', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 27001:2022', clauseOrControl: 'Control 5.24', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'OPERATIONS', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
