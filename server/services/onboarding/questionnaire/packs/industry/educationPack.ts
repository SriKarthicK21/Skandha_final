// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - EDUCATION (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/educationPack.ts
//
// Industry discovery questions for Education & EdTech organizations.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: FERPA, COPPA, Student Privacy Pledge.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const EDUCATION_PACK: QuestionPack = {
  packId: 'ind_education',
  version: '1.0.0',
  title: 'Education & Higher Ed Discovery Pack',
  description: 'Organizational discovery questions for universities, K-12 school districts, and EdTech platforms.',
  industry: 'Education & Higher Ed',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'edu_student_data_scope',
      questionKey: 'edu.student.age_scope',
      stage: 2,
      section: 'student_privacy',
      textKey: 'edu_student_data_scope',
      plainLanguageWording: 'Does your platform serve students under age 13 or maintain student educational records?',
      professionalWording: 'Does the application ecosystem process student education records or data concerning minors under statutory age thresholds?',
      whyAmIBeingAsked: 'Identifies student privacy frameworks to review (e.g. FERPA, COPPA).',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'K12_UNDER_13', labelKey: 'k12', labelPlain: 'K-12 Students under 13 (COPPA / Parental Consent review)' },
        { value: 'HIGHER_ED', labelKey: 'higher_ed', labelPlain: 'Higher Education / Adult Learners (FERPA review)' },
        { value: 'CORPORATE_TRAINING', labelKey: 'corp', labelPlain: 'Enterprise Corporate Training (General privacy)' },
      ],
      scoring: { weight: 2, practiceCategory: 'PRIVACY' },
    },
    {
      id: 'edu_parental_consent_mechanism',
      questionKey: 'sec.edu.verified_parental_consent',
      stage: 3,
      section: 'student_privacy',
      textKey: 'edu_parental_consent_mechanism',
      plainLanguageWording: 'Do you obtain verifiable parental or school authorization before collecting student data?',
      professionalWording: 'Is a verifiable parental consent (VPC) or school-authorized contract mechanism enforced prior to data collection from minors?',
      whyAmIBeingAsked: 'Verifies child privacy protection mechanisms.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, verifiable consent flows integrated', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'School contractual authorization without parent direct flow', maturityLevel: 3 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No verified consent mechanism in place', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'edu_student_data_scope',
        operator: 'EQUALS',
        value: 'K12_UNDER_13',
      },
      scoring: { weight: 3, practiceCategory: 'CONSENT_GOVERNANCE', maturityMapping: { YES: 4, PARTIALLY: 3, NO: 0 } },
    },
  ],
};
