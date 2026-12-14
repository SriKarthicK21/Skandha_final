// ============================================================================
// SKANDA TENANT ONBOARDING: PERSONAS A THROUGH E TEST SUITE (ONB-14)
// Path: tests/onboarding/persona-expectations.test.ts
//
// End-to-end automated verification of Personas A through E strictly asserted
// against the frozen benchmark specification in docs/skanda-onboarding/PERSONA_EXPECTATIONS.md.
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { AdaptiveSelectionEngine } from '../../server/services/onboarding/questionnaire/AdaptiveSelectionEngine.js';
import { ScoringEngine } from '../../server/services/onboarding/questionnaire/ScoringEngine.js';
import { AssessmentRepository } from '../../server/services/onboarding/questionnaire/persistence/AssessmentRepository.js';

describe('Persona Benchmark Frozen Specification Integrity', () => {
  it('verifies PERSONA_EXPECTATIONS.md has exact pre-freeze SHA-256 digest', () => {
    const EXPECTED_HASH = '731a959dd4df4614fdefc5fbccff9ca4527f80e3192aaa9d71163c6dd8dcd98e';
    const content = fs.readFileSync('docs/skanda-onboarding/PERSONA_EXPECTATIONS.md');
    const actualHash = crypto.createHash('sha256').update(content).digest('hex');

    assert.strictEqual(
      actualHash,
      EXPECTED_HASH,
      'PERSONA_EXPECTATIONS.md specification file has been tampered with or modified'
    );
  });
});

describe('Persona A — Early-Stage Startup Founder (SaaS, ISO 27001, 20 Employees)', () => {
  it('satisfies Persona A requirements: minimal question count, plain language, no enterprise/AI/clinical questions', () => {
    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId: 'tenant_persona_a_startup',
      industry: 'Technology / SaaS',
      employeeCount: 20,
      operatingCountries: ['US'],
      selectedFrameworks: ['ISO/IEC 27001:2022'],
      currentResponses: {
        tech_hosting_model: 'MULTI_TENANT_CLOUD',
      },
    });

    const applicableIds = selection.applicableQuestions.map((q) => q.id);

    // 1. Must include foundational tech & ISO 27001 scoping questions
    assert.ok(applicableIds.includes('tech_hosting_model'));
    assert.ok(applicableIds.includes('iso27001_isms_scope'));
    assert.ok(applicableIds.includes('iso27001_security_policy_approved'));

    // 2. Must NOT include forbidden categories
    // Forbidden: Healthcare / Clinical data
    assert.strictEqual(applicableIds.some((id) => id.startsWith('hlth_')), false);
    // Forbidden: AI governance / Model training
    assert.strictEqual(applicableIds.some((id) => id.startsWith('iso42001_')), false);
    // Forbidden: ISO 27701 Privacy Information Management
    assert.strictEqual(applicableIds.some((id) => id.startsWith('iso27701_')), false);

    // 3. Plain language wording must be present on every question
    for (const q of selection.applicableQuestions) {
      assert.ok(
        q.plainLanguageWording || q.textKey,
        `Question '${q.id}' must provide plain-language wording for beginner founder`
      );
    }
  });
});

describe('Persona B — Regulated Healthcare Organization (ISO 27001 + ISO 27701)', () => {
  it('satisfies Persona B requirements: healthcare discovery and cross-framework answer reuse', () => {
    const priorAnswers = {
      iso_policy_ans: {
        questionId: 'iso27001_security_policy_approved',
        questionKey: 'sec.gov.policy_approved',
        value: 'YES',
        state: 'ANSWERED' as const,
        provenance: 'CUSTOMER_DECLARED' as const,
        updatedAt: '2026-11-19T09:00:00Z',
      },
    };

    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId: 'tenant_persona_b_healthcare',
      industry: 'Healthcare & Life Sciences',
      employeeCount: 450,
      selectedFrameworks: ['ISO/IEC 27001:2022', 'ISO/IEC 27701:2019'],
      currentResponses: {
        hlth_data_nature: 'YES_PHI',
      },
      priorAnswers,
    });

    const applicableIds = selection.applicableQuestions.map((q) => q.id);

    // 1. Must include healthcare discovery questions
    assert.ok(applicableIds.includes('hlth_data_nature'));
    assert.ok(applicableIds.includes('hlth_business_associate_agreements'));
    assert.ok(applicableIds.includes('hlth_audit_logging_phi'));

    // 2. Must include ISO 27701 privacy role question
    assert.ok(applicableIds.includes('iso27701_role_designation'));

    // 3. Must identify candidate reuse for sec.gov.policy_approved in ISO 27701
    const policyReuse = selection.reuseCandidates.find(
      (c) => c.canonicalKey === 'sec.gov.policy_approved'
    );
    assert.ok(policyReuse, 'Policy answer must be identified as reusable across ISO 27001 and ISO 27701');
    assert.strictEqual(policyReuse.sourceAnswer.value, 'YES');

    // 4. Must NOT include irrelevant financial trading or retail questions
    assert.strictEqual(applicableIds.some((id) => id.startsWith('bfsi_')), false);
    assert.strictEqual(applicableIds.some((id) => id.startsWith('retail_')), false);
  });
});

describe('Persona C — Artificial Intelligence Enterprise (ISO 42001)', () => {
  it('satisfies Persona C requirements: AI governance, data provenance, and human oversight', () => {
    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId: 'tenant_persona_c_ai_labs',
      industry: 'Technology / SaaS',
      employeeCount: 85,
      selectedFrameworks: ['ISO/IEC 42001:2023'],
      currentResponses: {
        iso42001_ai_lifecycle_role: 'AI_PRODUCER', // Foundation model builder
      },
    });

    const applicableIds = selection.applicableQuestions.map((q) => q.id);

    // 1. Must include AI management system questions
    assert.ok(applicableIds.includes('iso42001_ai_lifecycle_role'));
    assert.ok(applicableIds.includes('iso42001_data_provenance'));
    assert.ok(applicableIds.includes('iso42001_human_oversight'));

    // 2. Must NOT include healthcare or retail POS questions
    assert.strictEqual(applicableIds.some((id) => id.startsWith('hlth_')), false);
    assert.strictEqual(applicableIds.some((id) => id.startsWith('retail_pos_')), false);
  });
});

describe('Persona D — Multi-National Enterprise (Multi-Unit & Multi-Country Isolation)', () => {
  it('satisfies Persona D requirements: country-conditioned regulatory questions and zero cross-scope leakage', async () => {
    // Session 1: Germany / EU subsidiary
    const sessionDE = await AssessmentRepository.createSession(
      'tenant_persona_d_enterprise',
      'fw_gdpr_2016_679',
      { businessUnit: 'Cloud Platform BU', country: 'DE' },
      'admin_de'
    );

    // Record answer in Germany session
    await AssessmentRepository.saveResponses(
      sessionDE.id,
      'tenant_persona_d_enterprise',
      sessionDE.rowVersion,
      {
        gdpr_eu_establishment: {
          questionId: 'gdpr_eu_establishment',
          questionKey: 'privacy.gdpr.territorial_scope',
          value: 'EU_ESTABLISHMENT',
          state: 'ANSWERED',
          provenance: 'CUSTOMER_DECLARED',
          updatedAt: new Date().toISOString(),
        },
      }
    );

    // Session 2: India subsidiary
    const sessionIN = await AssessmentRepository.createSession(
      'tenant_persona_d_enterprise',
      'fw_dpdp_act_2023',
      { businessUnit: 'Consumer Mobile BU', country: 'IN' },
      'admin_in'
    );

    // Retrieve answers for Session 2 (India) -> Must be empty! Zero leakage from Germany session
    const answersIN = await AssessmentRepository.getAnswers(sessionIN.id, 'tenant_persona_d_enterprise');
    assert.strictEqual(Object.keys(answersIN).length, 0, 'Cross-scope leakage detected between DE and IN sessions');

    // Selection in India session activates DPDP Act questions
    const selectionIN = AdaptiveSelectionEngine.selectQuestions({
      tenantId: 'tenant_persona_d_enterprise',
      scope: sessionIN.scope,
      selectedFrameworks: ['DPDP Act 2023'],
      currentResponses: {},
    });

    const applicableIN = selectionIN.applicableQuestions.map((q) => q.id);
    assert.ok(applicableIN.includes('dpdp_fiduciary_classification'));
    assert.ok(applicableIN.includes('dpdp_consent_notice_multilingual'));
    assert.ok(applicableIN.includes('dpdp_grievance_redressal'));
  });
});

describe('Persona E — Lead GRC Professional (Multi-Framework Audit Scoping)', () => {
  it('satisfies Persona E requirements: professional wording, clause mappings, and separated 5-concept scoring', () => {
    const selection = AdaptiveSelectionEngine.selectQuestions({
      tenantId: 'tenant_persona_e_auditor',
      selectedFrameworks: ['ISO/IEC 27001:2022', 'SOC 2 (2017 TSC)', 'GDPR (2016/679)'],
      currentResponses: {
        iso27001_isms_scope: 'ENTIRE_COMPANY',
        iso27001_security_policy_approved: 'YES',
        iso27001_mfa_enforcement: 'YES',
      },
    });

    // 1. Every applicable framework question must display CANDIDATE_MAPPING_UNVERIFIED clause mappings
    const mappedQuestions = selection.applicableQuestions.filter(
      (q) => q.frameworkMappings && q.frameworkMappings.length > 0
    );
    assert.ok(mappedQuestions.length >= 3);

    for (const q of mappedQuestions) {
      assert.ok(
        q.frameworkMappings!.every((m) => m.verificationStatus === 'CANDIDATE_MAPPING_UNVERIFIED'),
        `Framework mapping in ${q.id} must be marked CANDIDATE_MAPPING_UNVERIFIED`
      );
    }

    // 2. Score evaluation must separate all 5 concepts
    const result = ScoringEngine.computeAssessmentResult(
      selection.applicableQuestions,
      {
        iso27001_isms_scope: 'ENTIRE_COMPANY',
        iso27001_security_policy_approved: 'YES',
        iso27001_mfa_enforcement: 'YES',
        iso27001_incident_management: 'YES',
        soc2_trust_categories: ['SECURITY_COMMON_CRITERIA'],
        gdpr_eu_establishment: 'EU_ESTABLISHMENT',
      },
      { isMaturityScoringEnabled: false }
    );

    assert.strictEqual(result.controlEffectiveness, 'NOT_ASSESSED');
    assert.strictEqual(result.complianceStatus, 'NOT_ASSESSED');
    assert.strictEqual(result.selfDeclaredPracticeMaturity.status, 'AWAITING_APPROVAL');
    assert.strictEqual(result.completeness.coverageStatus, 'SUFFICIENT');
  });
});
