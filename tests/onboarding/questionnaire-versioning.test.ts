// ============================================================================
// SKANDA TENANT ONBOARDING: QUESTIONNAIRE VERSIONING & CARRY-FORWARD TEST (ONB-5)
// Path: tests/onboarding/questionnaire-versioning.test.ts
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  VersioningEngine,
  VersionImmutabilityError,
} from '../../server/services/onboarding/questionnaire/VersioningEngine.js';
import type {
  QuestionPack,
  QuestionDefinition,
  StoredAnswer,
} from '../../server/services/onboarding/questionnaire/types.js';

describe('VersioningEngine — Canonical Content Hashing & Immutability', () => {
  const samplePack: QuestionPack = {
    packId: 'pack_sec_baseline',
    version: '1.0.0',
    status: 'APPROVED',
    stages: [2, 3],
    questions: [
      {
        id: 'q_mfa',
        questionKey: 'sec.auth.mfa',
        stage: 2,
        section: 'auth',
        textKey: 'mfa_enabled',
        plainLanguageWording: 'Do you require multi-factor authentication?',
        professionalWording: 'Is multi-factor authentication enforced for all accounts?',
        answerType: 'SINGLE_CHOICE',
        required: true,
        options: [
          { value: 'ALL', labelKey: 'all', maturityLevel: 3 },
          { value: 'NONE', labelKey: 'none', maturityLevel: 0 },
        ],
      },
    ],
  };

  it('produces byte-identical SHA-256 content hashes across repeated calls', () => {
    const hash1 = VersioningEngine.computeContentHash(samplePack);
    const hash2 = VersioningEngine.computeContentHash(samplePack);
    assert.strictEqual(hash1, hash2);
    assert.strictEqual(hash1.length, 64);
  });

  it('detects changes in question text or options and produces distinct hash', () => {
    const modifiedPack: QuestionPack = {
      ...samplePack,
      questions: [
        {
          ...samplePack.questions[0],
          plainLanguageWording: 'Do you require 2-step verification?',
        },
      ],
    };
    const hashOriginal = VersioningEngine.computeContentHash(samplePack);
    const hashModified = VersioningEngine.computeContentHash(modifiedPack);
    assert.notStrictEqual(hashOriginal, hashModified);
  });

  it('enforces immutability: refuses writes on PUBLISHED or DEPRECATED states', () => {
    // Should pass for DRAFT or APPROVED
    assert.doesNotThrow(() => VersioningEngine.assertMutable('DRAFT'));
    assert.doesNotThrow(() => VersioningEngine.assertMutable('APPROVED'));

    // Should throw VersionImmutabilityError for PUBLISHED, DEPRECATED, ARCHIVED
    assert.throws(
      () => VersioningEngine.assertMutable('PUBLISHED'),
      (err: any) => err instanceof VersionImmutabilityError
    );
    assert.throws(
      () => VersioningEngine.assertMutable('DEPRECATED'),
      (err: any) => err instanceof VersionImmutabilityError
    );
  });

  it('publishes version with segregation of duties and records immutable publication digest', () => {
    const pubRes = VersioningEngine.publishVersion(
      samplePack,
      'APPROVED',
      'usr_publisher',
      'usr_author',
      'usr_reviewer',
      false
    );

    assert.strictEqual(pubRes.publishedPack.status, 'PUBLISHED');
    assert.strictEqual(pubRes.publicationRecord.publishedBy, 'usr_publisher');
    assert.strictEqual(pubRes.publicationRecord.approvedBy, 'usr_reviewer');
    assert.strictEqual(pubRes.publicationRecord.contentHash, pubRes.publishedPack.contentHash);
    assert.ok(pubRes.publishedPack.publishedAt);
  });
});

describe('VersioningEngine — Answer Carry-Forward Across Versions', () => {
  const v1Questions: QuestionDefinition[] = [
    {
      id: 'q_mfa_v1',
      questionKey: 'sec.auth.mfa',
      stage: 2,
      section: 'auth',
      textKey: 'mfa',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes' },
        { value: 'NO', labelKey: 'no' },
      ],
    },
    {
      id: 'q_cloud_provider_v1',
      questionKey: 'infra.cloud.provider',
      stage: 2,
      section: 'infra',
      textKey: 'cloud',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'AWS', labelKey: 'aws' },
        { value: 'GCP', labelKey: 'gcp' },
      ],
    },
    {
      id: 'q_deprecated_tool',
      questionKey: 'tools.legacy.tracker',
      stage: 2,
      section: 'tools',
      textKey: 'legacy_tool',
      answerType: 'TEXT',
      required: false,
    },
  ];

  const v2Questions: QuestionDefinition[] = [
    // 1. Same semantics
    {
      id: 'q_mfa_v2',
      questionKey: 'sec.auth.mfa',
      stage: 2,
      section: 'auth',
      textKey: 'mfa',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'YES', labelKey: 'yes' },
        { value: 'NO', labelKey: 'no' },
      ],
    },
    // 2. Options evolved (added Azure)
    {
      id: 'q_cloud_provider_v2',
      questionKey: 'infra.cloud.provider',
      stage: 2,
      section: 'infra',
      textKey: 'cloud',
      answerType: 'SINGLE_CHOICE',
      required: true,
      options: [
        { value: 'AWS', labelKey: 'aws' },
        { value: 'GCP', labelKey: 'gcp' },
        { value: 'AZURE', labelKey: 'azure' },
      ],
    },
    // q_deprecated_tool was removed in v2!
  ];

  const sourceAnswers: Record<string, StoredAnswer> = {
    q_mfa_v1: {
      questionId: 'q_mfa_v1',
      questionKey: 'sec.auth.mfa',
      value: 'YES',
      state: 'ANSWERED',
      provenance: 'CUSTOMER_DECLARED',
      updatedAt: '2026-11-19T09:00:00Z',
    },
    q_cloud_provider_v1: {
      questionId: 'q_cloud_provider_v1',
      questionKey: 'infra.cloud.provider',
      value: 'AWS',
      state: 'ANSWERED',
      provenance: 'CUSTOMER_DECLARED',
      updatedAt: '2026-11-19T09:05:00Z',
    },
    q_deprecated_tool: {
      questionId: 'q_deprecated_tool',
      questionKey: 'tools.legacy.tracker',
      value: 'Excel 2013',
      state: 'ANSWERED',
      provenance: 'CUSTOMER_DECLARED',
      updatedAt: '2026-11-19T09:10:00Z',
    },
  };

  it('correctly maps answers: CARRIED, CARRIED_NEEDS_CONFIRMATION, and DROPPED_WITH_REASON', () => {
    const summary = VersioningEngine.carryForwardResponses(
      v1Questions,
      v2Questions,
      sourceAnswers,
      '1.0.0',
      '2.0.0',
      '2026-11-19T10:00:00Z'
    );

    assert.strictEqual(summary.carriedCount, 1);
    assert.strictEqual(summary.needsConfirmationCount, 1);
    assert.strictEqual(summary.droppedCount, 1);

    const mfaRes = summary.results.find((r) => r.canonicalKey === 'sec.auth.mfa');
    assert.ok(mfaRes);
    assert.strictEqual(mfaRes.outcome, 'CARRIED');
    assert.strictEqual(mfaRes.targetQuestionId, 'q_mfa_v2');
    assert.strictEqual(mfaRes.carriedAnswer?.value, 'YES');

    const cloudRes = summary.results.find((r) => r.canonicalKey === 'infra.cloud.provider');
    assert.ok(cloudRes);
    assert.strictEqual(cloudRes.outcome, 'CARRIED_NEEDS_CONFIRMATION');
    assert.strictEqual(cloudRes.carriedAnswer?.provenance, 'REUSED_FROM_PRIOR_ANSWER');

    const droppedRes = summary.results.find((r) => r.canonicalKey === 'tools.legacy.tracker');
    assert.ok(droppedRes);
    assert.strictEqual(droppedRes.outcome, 'DROPPED_WITH_REASON');
  });
});
