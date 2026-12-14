// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - PROFESSIONAL SERVICES (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/professionalServicesPack.ts
//
// Industry discovery questions for Legal, Accounting, Management Consulting, and HR.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const PROFESSIONAL_SERVICES_PACK: QuestionPack = {
  packId: 'ind_professional_services',
  version: '1.0.0',
  title: 'Professional Services Discovery Pack',
  description: 'Organizational discovery questions for law firms, CPA/accounting practices, consulting, and advisory firms.',
  industry: 'Professional Services',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'prof_client_confidentiality',
      questionKey: 'prof.client.confidentiality_model',
      stage: 2,
      section: 'client_confidentiality',
      textKey: 'prof_client_confidentiality',
      plainLanguageWording: 'How do you isolate client files, legal work product, or financial audit records between competing clients?',
      professionalWording: 'What technical and organizational mechanisms enforce ethical walls and confidentiality segregation across engagements?',
      whyAmIBeingAsked: 'Evaluates logical data segregation across client portfolios.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'ENCRYPTED_TENANT_ISOLATION', labelKey: 'encrypted', labelPlain: 'Dedicated client workspaces with individual encryption keys', maturityLevel: 4 },
        { value: 'ROLE_BASED_PERMISSIONS', labelKey: 'rbac', labelPlain: 'Folder-level RBAC within a shared document repository', maturityLevel: 2 },
        { value: 'SHARED_DRIVE', labelKey: 'shared', labelPlain: 'Shared file server / cloud storage with broad staff access', maturityLevel: 0 },
      ],
      scoring: { weight: 2, practiceCategory: 'DATA_ISOLATION', maturityMapping: { ENCRYPTED_TENANT_ISOLATION: 4, ROLE_BASED_PERMISSIONS: 2, SHARED_DRIVE: 0 } },
    },
    {
      id: 'prof_ndas_and_clearances',
      questionKey: 'sec.prof.staff_nda_clearance',
      stage: 3,
      section: 'personnel_security',
      textKey: 'prof_ndas_and_clearances',
      plainLanguageWording: 'Do all staff, contractors, and interns sign binding non-disclosure agreements (NDAs) prior to client work?',
      professionalWording: 'Are binding non-disclosure agreements (NDAs) and conflict-of-interest disclosures executed for all personnel prior to engagement access?',
      whyAmIBeingAsked: 'Verifies human resources and legal confidentiality safeguards.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, executed for 100% of personnel and refreshed annually', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Executed at onboarding only, no regular refresh', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'Informal or inconsistent NDA execution', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 2, practiceCategory: 'PERSONNEL_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
