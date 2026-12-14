// ============================================================================
// SKANDA TENANT ONBOARDING: FRAMEWORK QUESTION PACK - ISO/IEC 42001:2023 (ONB-7)
// Path: server/services/onboarding/questionnaire/packs/framework/iso42001Pack.ts
//
// Organizational context discovery for ISO/IEC 42001:2023 (AIMS) onboarding.
// Original context-gathering questions; clause references by ID only.
// Mappings marked CANDIDATE_MAPPING_UNVERIFIED.
// Purpose: Organizational context discovery (NOT compliance assessment).
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const ISO42001_PACK: QuestionPack = {
  packId: 'fw_iso42001_2023',
  version: '1.0.0',
  title: 'ISO/IEC 42001:2023 (AIMS) Discovery Pack',
  description: 'Organizational context and scoping discovery for Artificial Intelligence Management Systems (ISO/IEC 42001:2023).',
  framework: 'ISO/IEC 42001:2023',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3, 5],
  questions: [
    {
      id: 'iso42001_ai_lifecycle_role',
      questionKey: 'ai.governance.role_type',
      stage: 2,
      section: 'aims_scope',
      textKey: 'iso42001_ai_lifecycle_role',
      plainLanguageWording: 'How does your company interact with Artificial Intelligence systems?',
      professionalWording: 'What is the preliminary organizational posture under ISO/IEC 42001 taxonomy (AI Producer, AI Integrator, or AI User)?',
      whyAmIBeingAsked: 'Calibrates scope across model training, API integration, and workplace AI usage (Clause 4.3).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'AI_PRODUCER', labelKey: 'producer', labelPlain: 'AI Producer / Foundation Model Builder (Training models from scratch or fine-tuning)' },
        { value: 'AI_INTEGRATOR', labelKey: 'integrator', labelPlain: 'AI Integrator (Embedding commercial LLM APIs into customer-facing applications)' },
        { value: 'AI_USER', labelKey: 'user', labelPlain: 'AI User (Deploying third-party generative AI tools internally for employees)' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 42001:2023', clauseOrControl: 'Clause 4.3', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 2, practiceCategory: 'AIMS_GOVERNANCE' },
    },
    {
      id: 'iso42001_data_provenance',
      questionKey: 'ai.data.provenance_and_rights',
      stage: 3,
      section: 'ai_data_governance',
      textKey: 'iso42001_data_provenance',
      plainLanguageWording: 'Do you track where AI training datasets come from and verify copyright and privacy rights?',
      professionalWording: 'Is a formal data provenance, licensing verification, and copyright screening process enforced for model training datasets?',
      whyAmIBeingAsked: 'Assesses data quality and intellectual property controls (Control B.7.2).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, documented data lineage, licenses, and PII scrubbing logs maintained', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Informal tracking without cryptographic provenance or automated screening', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Data origins and licensing rights are not systematically tracked', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'iso42001_ai_lifecycle_role',
        operator: 'IN',
        value: ['AI_PRODUCER', 'AI_INTEGRATOR'],
      },
      frameworkMappings: [
        { framework: 'ISO/IEC 42001:2023', clauseOrControl: 'Control B.7.2', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'AI_DATA_GOVERNANCE', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'iso42001_human_oversight',
      questionKey: 'ai.risk.human_oversight',
      stage: 5,
      section: 'ai_risk_controls',
      textKey: 'iso42001_human_oversight',
      plainLanguageWording: 'Are human reviewers in the loop for high-impact or automated AI decisions affecting customers?',
      professionalWording: 'Are human-in-the-loop (HITL) or human-on-the-loop safeguards enforced for consequential AI outputs?',
      whyAmIBeingAsked: 'Verifies human oversight mechanisms required by AI safety standards (Control B.9.3).',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, human review required before executing consequential actions', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Spot checks or post-execution monitoring only', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Fully autonomous decisions with no human intervention mechanism', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      frameworkMappings: [
        { framework: 'ISO/IEC 42001:2023', clauseOrControl: 'Control B.9.3', verificationStatus: 'CANDIDATE_MAPPING_UNVERIFIED' },
      ],
      scoring: { weight: 3, practiceCategory: 'AI_SAFETY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
