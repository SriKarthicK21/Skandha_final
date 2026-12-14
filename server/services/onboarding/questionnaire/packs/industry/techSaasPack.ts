// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - TECH / SAAS (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/techSaasPack.ts
//
// Industry discovery questions for Technology, Cloud, and Software-as-a-Service.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const TECH_SAAS_PACK: QuestionPack = {
  packId: 'ind_tech_saas',
  version: '1.0.0',
  title: 'Technology & Cloud SaaS Discovery Pack',
  description: 'Organizational discovery questions for technology providers and SaaS organizations.',
  industry: 'Technology / SaaS',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'tech_hosting_model',
      questionKey: 'infra.hosting.model',
      stage: 2,
      section: 'infrastructure',
      textKey: 'tech_hosting_model',
      plainLanguageWording: 'How is your technology application hosted and served to customers?',
      professionalWording: 'What is the primary architectural deployment and hosting model for customer-facing systems?',
      whyAmIBeingAsked: 'Identifies shared responsibility boundaries across cloud providers and physical infrastructure.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'MULTI_TENANT_CLOUD', labelKey: 'multi_tenant', labelPlain: 'Multi-tenant Public Cloud (AWS/GCP/Azure)', maturityLevel: 3 },
        { value: 'SINGLE_TENANT_CLOUD', labelKey: 'single_tenant', labelPlain: 'Dedicated Single-Tenant Cloud Instances', maturityLevel: 3 },
        { value: 'HYBRID', labelKey: 'hybrid', labelPlain: 'Hybrid Cloud and Private Data Center', maturityLevel: 2 },
        { value: 'ON_PREMISE', labelKey: 'on_prem', labelPlain: 'Customer Self-Hosted / On-Premise', maturityLevel: 2 },
      ],
      scoring: { weight: 1, practiceCategory: 'INFRASTRUCTURE' },
    },
    {
      id: 'tech_cloud_provider',
      questionKey: 'infra.cloud.primary_provider',
      stage: 2,
      section: 'infrastructure',
      textKey: 'tech_cloud_provider',
      plainLanguageWording: 'Which major cloud infrastructure providers do you utilize?',
      professionalWording: 'Select all hyperscale cloud service providers hosting production environments.',
      whyAmIBeingAsked: 'Guides security configuration checklists tailored to specific cloud APIs.',
      answerType: 'MULTI_CHOICE',
      required: true,
      options: [
        { value: 'AWS', labelKey: 'aws', labelPlain: 'Amazon Web Services (AWS)' },
        { value: 'GCP', labelKey: 'gcp', labelPlain: 'Google Cloud Platform (GCP)' },
        { value: 'AZURE', labelKey: 'azure', labelPlain: 'Microsoft Azure' },
        { value: 'OTHER_CLOUD', labelKey: 'other', labelPlain: 'Other Cloud / VPS Provider' },
      ],
      condition: {
        questionId: 'tech_hosting_model',
        operator: 'IN',
        value: ['MULTI_TENANT_CLOUD', 'SINGLE_TENANT_CLOUD', 'HYBRID'],
      },
      scoring: { weight: 1, practiceCategory: 'INFRASTRUCTURE' },
    },
    {
      id: 'tech_ci_cd_pipeline',
      questionKey: 'sec.sdlc.automated_pipeline',
      stage: 3,
      section: 'sdlc',
      textKey: 'tech_ci_cd_pipeline',
      plainLanguageWording: 'Do you use automated build and deployment pipelines (CI/CD) for software releases?',
      professionalWording: 'Are automated continuous integration and continuous deployment (CI/CD) pipelines enforced for production code?',
      whyAmIBeingAsked: 'Determines change management controls and deployment traceability.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, fully automated with branch protection', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Partially automated, some manual releases', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No, releases are performed manually', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 2, practiceCategory: 'SDLC', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'tech_secret_management',
      questionKey: 'sec.sdlc.secrets_manager',
      stage: 3,
      section: 'sdlc',
      textKey: 'tech_secret_management',
      plainLanguageWording: 'Where are application secrets, API keys, and database passwords stored?',
      professionalWording: 'What programmatic secrets management mechanism is utilized for application credentials?',
      whyAmIBeingAsked: 'Mitigates credential leakage risks in source code repositories.',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'DEDICATED_VAULT', labelKey: 'vault', labelPlain: 'Dedicated Secrets Vault (e.g. HashiCorp Vault, AWS Secrets Manager)', maturityLevel: 4 },
        { value: 'ENV_VARIABLES', labelKey: 'env', labelPlain: 'Server Environment Variables without centralized vault', maturityLevel: 2 },
        { value: 'CONFIG_FILES', labelKey: 'config', labelPlain: 'Configuration Files / Source Code (High Exposure)', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
      ],
      condition: {
        questionId: 'tech_ci_cd_pipeline',
        operator: 'IN',
        value: ['YES', 'PARTIALLY'],
      },
      scoring: { weight: 2, practiceCategory: 'SDLC', maturityMapping: { DEDICATED_VAULT: 4, ENV_VARIABLES: 2, CONFIG_FILES: 0 } },
    },
  ],
};
