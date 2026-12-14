// ============================================================================
// SKANDA TENANT ONBOARDING: PROFILE & PRACTICE SUMMARY TESTS (ONB-3)
// Path: tests/onboarding/profile-and-summary.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ProfileValidator } from '../../server/services/onboarding/profileValidation.js';
import { PracticeSummaryEngine, PRACTICE_SUMMARY_DISCLAIMER } from '../../server/services/onboarding/PracticeSummaryEngine.js';

describe('ProfileValidator & Normalization (Stage 2)', () => {
  it('[TEST 01] successfully normalizes and validates a complete organization profile', () => {
    const res = ProfileValidator.validate({
      legalName: '  Acme International Corp. \u0000 ', // control char + untrimmed
      displayName: 'Acme Corp',
      websiteUrl: 'https://acme.example.com/',
      industrySector: 'TECHNOLOGY_SAAS',
      countryOfIncorporation: 'us',
      countriesOfOperation: ['us', 'de', 'sg'],
      employeeCount: 45,
      organizationType: 'PRIVATE_COMPANY',
      primaryBusinessActivities: ['Cloud Infrastructure', 'Cybersecurity'],
      businessDescription: 'Leading enterprise cloud services provider.',
    });

    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.data?.legalName, 'Acme International Corp.');
    assert.strictEqual(res.data?.countryOfIncorporation, 'US');
    assert.deepStrictEqual(res.data?.countriesOfOperation, ['US', 'DE', 'SG']);
    assert.strictEqual(res.data?.derivedSizeBand, 'SMALL'); // 11-50 employees
    assert.strictEqual(res.data?.operatesInternationally, true);
    assert.strictEqual(res.data?.websiteUrl, 'https://acme.example.com');
  });

  it('[TEST 02] derives size bands accurately according to banding rules', () => {
    assert.strictEqual(ProfileValidator.deriveSizeBand(5), 'MICRO');
    assert.strictEqual(ProfileValidator.deriveSizeBand(25), 'SMALL');
    assert.strictEqual(ProfileValidator.deriveSizeBand(150), 'MEDIUM');
    assert.strictEqual(ProfileValidator.deriveSizeBand(600), 'MID_MARKET');
    assert.strictEqual(ProfileValidator.deriveSizeBand(5000), 'ENTERPRISE');
  });

  it('[TEST 03] rejects non-http/https protocols to prevent SSRF and injection', () => {
    const resFtp = ProfileValidator.validate({
      legalName: 'Test Inc',
      industrySector: 'FINANCIAL_SERVICES',
      countryOfIncorporation: 'US',
      employeeCount: 10,
      websiteUrl: 'ftp://ftp.example.com',
    });
    assert.strictEqual(resFtp.valid, false);
    assert.match(resFtp.errors.websiteUrl, /http or https/);

    const resFile = ProfileValidator.validate({
      legalName: 'Test Inc',
      industrySector: 'FINANCIAL_SERVICES',
      countryOfIncorporation: 'US',
      employeeCount: 10,
      websiteUrl: 'file:///etc/passwd',
    });
    assert.strictEqual(resFile.valid, false);
  });

  it('[TEST 04] rejects duplicate entries within submission (countries & activities)', () => {
    const res = ProfileValidator.validate({
      legalName: 'Duplicate Corp',
      industrySector: 'TECHNOLOGY_SAAS',
      countryOfIncorporation: 'US',
      countriesOfOperation: ['US', 'GB', 'US'], // Duplicate US
      employeeCount: 20,
    });

    assert.strictEqual(res.valid, false);
    assert.match(res.errors.countriesOfOperation, /Duplicate operating country/);
  });

  it('[TEST 05] requires otherText when industry is OTHER', () => {
    const res = ProfileValidator.validate({
      legalName: 'Other Corp',
      industrySector: 'OTHER',
      countryOfIncorporation: 'US',
      employeeCount: 15,
    });

    assert.strictEqual(res.valid, false);
    assert.match(res.errors.industryOtherText, /specify your industry/);
  });
});

describe('PracticeSummaryEngine (Stage 5 / DEC-02)', () => {
  it('[TEST 06] computes qualitative distribution and disclaimer with zero numeric score', () => {
    const responses = {
      sec_q1_documented_policies: 'YES',
      sec_q2_awareness_training: 'YES',
      sec_q3_asset_inventory: 'PARTIALLY',
      sec_q4_risk_assessments: 'NO',
      sec_q5_vulnerability_assessments: 'NOT_SURE',
      sec_q6_incident_response: 'NOT_APPLICABLE',
      sec_q7_supplier_review: 'PARTIALLY',
      sec_q8_internal_audits: 'NO',
    };

    const summary = PracticeSummaryEngine.generateSummary(responses);

    assert.strictEqual(summary.disclaimer, PRACTICE_SUMMARY_DISCLAIMER);
    assert.strictEqual(summary.totalPracticesAssessed, 8);
    assert.strictEqual(summary.answerCounts.yes, 2);
    assert.strictEqual(summary.answerCounts.partially, 2);
    assert.strictEqual(summary.answerCounts.no, 2);
    assert.strictEqual(summary.answerCounts.notSure, 1);
    assert.strictEqual(summary.answerCounts.notApplicable, 1);
    assert.strictEqual(summary.scoringDisabled, true);

    // Gaps include only 'no' and 'partially' (2 + 2 = 4)
    // NOT_SURE (1) and NOT_APPLICABLE (1) are strictly excluded from gapCount
    assert.strictEqual(summary.gapCount, 4);
  });

  it('[TEST 07] excludes not_sure and not_applicable from gap counts', () => {
    const allNotSure = {
      sec_q1_documented_policies: 'NOT_SURE',
      sec_q2_awareness_training: 'NOT_SURE',
      sec_q3_asset_inventory: 'NOT_APPLICABLE',
    };

    const summary = PracticeSummaryEngine.generateSummary(allNotSure);
    // Only non-answered questions default to NOT_SURE, zero NO or PARTIALLY
    assert.strictEqual(summary.gapCount, 0);
    assert.strictEqual(summary.answerCounts.notSure, 7);
    assert.strictEqual(summary.answerCounts.notApplicable, 1);
  });
});
