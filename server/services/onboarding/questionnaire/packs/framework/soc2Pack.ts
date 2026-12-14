// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - SOC 2 (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/soc2Pack.ts
//
// Organizational context discovery for SOC 2 (AICPA Trust Services Criteria).
// SOC 2 is an attestation framework (attestation report), NOT a certification.
// Original context-gathering questions; TSC criteria references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const SOC2_PACK: QuestionPack = {
  packId: 'fw_soc2_tsc_2017',
  version: '1.0.0',
  title: 'SOC 2 Trust Services Criteria Discovery Pack',
  description: 'Organizational context discovery for SOC 2 Type I / Type II examination readiness (AICPA Trust Services Criteria attestation framework).',
  framework: 'SOC 2 (2017 TSC)',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'soc2_trust_categories',
      questionKey: 'soc2.scope.trust_categories',
      stage: 2,
      section: 'tsc_scope',
      textKey: 'soc2_trust_categories',
      plainLanguageWording: 'Which Trust Services Categories do you plan to include in your independent CPA attestation examination?',
      professionalWording: 'Which AICPA Trust Services Categories are designated within the proposed SOC 2 examination boundary?',
      whyAmIBeingAsked: 'Security is mandatory (Common Criteria); Availability, Confidentiality, Processing Integrity, and Privacy are optional scoping additions.',
      answerType: 'MULTI_CHOICE',
      required: true,
      options: [
        { value: 'SECURITY_COMMON_CRITERIA', labelKey: 'security', labelPlain: 'Security (Common Criteria CC1.1 - CC9.9) [Mandatory baseline]' },
        { value: 'AVAILABILITY', labelKey: 'avail', labelPlain: 'Availability (System uptime, replication, disaster recovery)' },
        { value: 'CONFIDENTIALITY', labelKey: 'conf', labelPlain: 'Confidentiality (Protected data classification, secure destruction)' },
        { value: 'PROCESSING_INTEGRITY', labelKey: 'pi', labelPlain: 'Processing Integrity (Complete, accurate, timely transactions)' },
        { value: 'PRIVACY', labelKey: 'priv', labelPlain: 'Privacy (Personal data collection, use, retention, disclosure)' },
      ],
      frameworkMappings: [
        { framework: 'SOC 2 (2017 TSC)', clauseOrControl: 'CC1.1 - CC9.9', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'SOC2_SCOPE' },
    },
    {
      id: 'soc2_shared_policy_approved',
      // Reuses canonical key!
      questionKey: 'sec.gov.policy_approved',
      stage: 3,
      section: 'control_environment',
      textKey: 'soc2_shared_policy_approved',
      plainLanguageWording: 'Do you have written organizational policies establishing executive governance and code of conduct?',
      professionalWording: 'Does executive management maintain approved policies demonstrating commitment to integrity and ethical values (COSO Principle 1)?',
      whyAmIBeingAsked: 'Evaluates foundational Control Environment criteria (Common Criteria CC1.1).',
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
        { framework: 'SOC 2 (2017 TSC)', clauseOrControl: 'CC1.1 / CC1.2', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'CONTROL_ENVIRONMENT', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'soc2_change_management',
      questionKey: 'sec.sdlc.change_authorization',
      stage: 5,
      section: 'system_operations',
      textKey: 'soc2_change_management',
      plainLanguageWording: 'Do all software code changes require peer review and automated testing before deploying to production?',
      professionalWording: 'Are formal change management controls enforced requiring documented peer review, approval, and automated testing prior to production release?',
      whyAmIBeingAsked: 'Verifies change control safeguards under Common Criteria CC8.1.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, GitHub/GitLab pull request approval required for all production merges', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Peer reviews conducted informally without branch protection enforcement', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Direct commits or unreviewed deployments allowed in production', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'SOC 2 (2017 TSC)', clauseOrControl: 'CC8.1', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'CHANGE_MANAGEMENT', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
