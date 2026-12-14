// ============================================================================
// SKANDA TENANT ONBOARDING: INDUSTRY QUESTION PACK - BFSI (ONB-6)
// Path: server/services/onboarding/questionnaire/packs/industry/bfsiPack.ts
//
// Industry discovery questions for Banking, Financial Services & Insurance.
// Status: DRAFT | Review: UNREVIEWED | Author: AI_AUTHORED
// Regimes to review: PCI-DSS, GLBA, SOX 404, DORA, MAS TRM, RBI Cybersecurity.
// ============================================================================

import type { QuestionPack } from '../../types.js';

export const BFSI_PACK: QuestionPack = {
  packId: 'ind_bfsi',
  version: '1.0.0',
  title: 'Banking, Financial Services & Insurance Discovery Pack',
  description: 'Organizational discovery questions for fintech, financial institutions, and insurance entities.',
  industry: 'Banking, Financial Services & Insurance',
  status: 'DRAFT',
  reviewStatus: 'UNREVIEWED',
  authorType: 'AI_AUTHORED',
  stages: [2, 3],
  questions: [
    {
      id: 'bfsi_financial_activities',
      questionKey: 'fin.activities.scope',
      stage: 2,
      section: 'financial_scope',
      textKey: 'bfsi_financial_activities',
      plainLanguageWording: 'Which financial or payment activities does your organization conduct?',
      professionalWording: 'Select all regulated financial operations, payment processing, or custody activities performed.',
      whyAmIBeingAsked: 'Identifies potential financial supervisory frameworks and regimes to review.',
      answerType: 'MULTI_CHOICE',
      required: true,
      options: [
        { value: 'PAYMENT_PROCESSING', labelKey: 'payments', labelPlain: 'Payment Gateway / Credit Card Processing (PCI-DSS review)' },
        { value: 'DEPOSIT_TAKING', labelKey: 'banking', labelPlain: 'Core Banking / Deposit Taking (Banking charter review)' },
        { value: 'LENDING_CREDIT', labelKey: 'lending', labelPlain: 'Lending, Credit Facilities, Consumer Finance' },
        { value: 'WEALTH_MANAGEMENT', labelKey: 'wealth', labelPlain: 'Wealth Management, Investment Advisory, Brokerage' },
        { value: 'INSURANCE_UNDERWRITING', labelKey: 'insurance', labelPlain: 'Insurance Carrier / Policy Underwriting' },
        { value: 'NONE_ABOVE', labelKey: 'none', labelPlain: 'None of the above financial activities' },
      ],
      scoring: { weight: 2, practiceCategory: 'GOVERNANCE' },
    },
    {
      id: 'bfsi_cardholder_environment',
      questionKey: 'sec.pci.cde_isolation',
      stage: 3,
      section: 'payment_security',
      textKey: 'bfsi_cardholder_environment',
      plainLanguageWording: 'Is the cardholder data environment (CDE) isolated from other corporate networks?',
      professionalWording: 'Is strict network segmentation and firewall isolation enforced between the Cardholder Data Environment (CDE) and corporate networks?',
      whyAmIBeingAsked: 'Verifies network segmentation controls relevant to PCI-DSS scope reduction.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, fully segmented with audited firewall rules', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Partially segmented, some shared services exist', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No segmentation in place', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      condition: {
        questionId: 'bfsi_financial_activities',
        operator: 'CONTAINS',
        value: 'PAYMENT_PROCESSING',
      },
      scoring: { weight: 3, practiceCategory: 'NETWORK_SECURITY', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
    {
      id: 'bfsi_fraud_monitoring',
      questionKey: 'sec.fraud.real_time_monitoring',
      stage: 3,
      section: 'financial_controls',
      textKey: 'bfsi_fraud_monitoring',
      plainLanguageWording: 'Do you have automated systems in place to detect suspicious financial transactions or fraudulent logins?',
      professionalWording: 'Are automated real-time transaction monitoring and anomaly detection controls deployed for customer transactions?',
      whyAmIBeingAsked: 'Evaluates anti-fraud and anti-money laundering (AML) technological controls.',
      answerType: 'TRI_STATE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes', labelPlain: 'Yes, automated rule and anomaly detection engines active', maturityLevel: 4 },
        { value: 'PARTIALLY', labelKey: 'partially', labelPlain: 'Manual periodic transaction reviews only', maturityLevel: 2 },
        { value: 'NO', labelKey: 'no', labelPlain: 'No monitoring system currently deployed', maturityLevel: 0 },
        { value: 'NOT_SURE', labelKey: 'not_sure', labelPlain: 'Not sure' },
        { value: 'NOT_APPLICABLE', labelKey: 'not_applicable', labelPlain: 'Not applicable' },
      ],
      scoring: { weight: 2, practiceCategory: 'TRANSACTION_MONITORING', maturityMapping: { YES: 4, PARTIALLY: 2, NO: 0 } },
    },
  ],
};
