// ============================================================================
// SKANDA TENANT ONBOARDING: ADAPTIVE QUESTION SELECTION TEST (ONB-8)
// Path: tests/onboarding/adaptive-selection.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  AdaptiveSelectionEngine,
  type SelectionInputProfile,
} from '../../server/services/onboarding/questionnaire/AdaptiveSelectionEngine.js';

describe('AdaptiveSelectionEngine — Determinism & Dynamic Selection', () => {
  const baseInput: SelectionInputProfile = {
    tenantId: 'tenant_acme_tech',
    industry: 'Technology / SaaS',
    selectedFrameworks: ['ISO/IEC 27001:2022'],
    currentResponses: {
      tech_hosting_model: 'MULTI_TENANT_CLOUD', // Should activate tech_cloud_provider
      tech_ci_cd_pipeline: 'YES', // Should activate tech_secret_management
    },
    priorAnswers: {
      prior_policy: {
        questionId: 'legacy_policy_q',
        questionKey: 'sec.gov.policy_approved',
        value: 'YES',
        state: 'ANSWERED',
        provenance: 'CUSTOMER_DECLARED',
        updatedAt: '2026-11-19T08:00:00Z',
      },
    },
  };

  it('guarantees pure determinism (byte-identical JSON serialization across runs)', () => {
    const res1 = AdaptiveSelectionEngine.selectQuestions(baseInput);
    const res2 = AdaptiveSelectionEngine.selectQuestions(baseInput);

    assert.strictEqual(JSON.stringify(res1), JSON.stringify(res2));
  });

  it('selects industry and framework questions accurately based on profile inputs', () => {
    const res = AdaptiveSelectionEngine.selectQuestions(baseInput);

    // Should include tech questions
    const hasTechHosting = res.applicableQuestions.some((q) => q.id === 'tech_hosting_model');
    const hasTechCloud = res.applicableQuestions.some((q) => q.id === 'tech_cloud_provider');
    const hasTechSecrets = res.applicableQuestions.some((q) => q.id === 'tech_secret_management');

    assert.strictEqual(hasTechHosting, true);
    assert.strictEqual(hasTechCloud, true);
    assert.strictEqual(hasTechSecrets, true);

    // Should include ISO 27001 questions
    const hasIsoScope = res.applicableQuestions.some((q) => q.id === 'iso27001_isms_scope');
    const hasIsoPolicy = res.applicableQuestions.some((q) => q.id === 'iso27001_security_policy_approved');

    assert.strictEqual(hasIsoScope, true);
    assert.strictEqual(hasIsoPolicy, true);
  });

  it('records human-readable skip reason when controlling condition evaluates to FALSE', () => {
    const inputWithOnPrem: SelectionInputProfile = {
      ...baseInput,
      currentResponses: {
        tech_hosting_model: 'ON_PREMISE', // Not in ['MULTI_TENANT_CLOUD', 'SINGLE_TENANT_CLOUD', 'HYBRID']
      },
    };

    const res = AdaptiveSelectionEngine.selectQuestions(inputWithOnPrem);

    const skippedCloud = res.skippedQuestions.find((q) => q.questionId === 'tech_cloud_provider');
    assert.ok(skippedCloud);
    assert.ok(skippedCloud.reason.includes('confirmed response'));
    assert.strictEqual(skippedCloud.ruleId, 'RULE-APP-SKIP');
  });

  it('identifies candidate reuse for questions sharing canonical keys with prior active answers', () => {
    const res = AdaptiveSelectionEngine.selectQuestions(baseInput);

    const reuseCandidate = res.reuseCandidates.find(
      (c) => c.canonicalKey === 'sec.gov.policy_approved'
    );
    assert.ok(reuseCandidate);
    assert.strictEqual(reuseCandidate.sourceAnswer.value, 'YES');
    assert.strictEqual(reuseCandidate.reviewRequired, true);
  });

  it('generates transparent selection trace linking decisions to rule IDs', () => {
    const res = AdaptiveSelectionEngine.selectQuestions(baseInput);

    assert.ok(res.selectionTrace.length > 5);
    const indTrace = res.selectionTrace.find((t) => t.ruleId === 'RULE-SEL-IND-01');
    assert.ok(indTrace);
    assert.strictEqual(indTrace.decision, 'INCLUDED');

    const fwTrace = res.selectionTrace.find((t) => t.ruleId === 'RULE-SEL-FW-01');
    assert.ok(fwTrace);
    assert.strictEqual(fwTrace.decision, 'INCLUDED');
  });
});
