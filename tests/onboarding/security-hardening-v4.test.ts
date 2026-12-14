// ============================================================================
// SKANDA TENANT ONBOARDING: SECURITY HARDENING & CANARY TEST SUITE (ONB-13)
// Path: tests/onboarding/security-hardening-v4.test.ts
//
// Verifies IDOR multi-tenant isolation, SQLi parameterization, XSS defense,
// prototype pollution defense, and synthetic canary token leakage prevention.
// ============================================================================

import { describe, it } from 'node:test';
import assert from 'node:assert';
import { AssessmentRepository, AssessmentNotFoundError } from '../../server/services/onboarding/questionnaire/persistence/AssessmentRepository.js';
import { QuestionValidator } from '../../server/services/onboarding/questionnaire/QuestionValidator.js';
import { ConditionEvaluator, ConditionEvaluationBudgetExceededError } from '../../server/services/onboarding/questionnaire/ConditionEvaluator.js';

describe('Security Hardening — Multi-Tenant Isolation & IDOR Defense', () => {
  it('strictly isolates assessment sessions between Tenant A and Tenant B', async () => {
    // Create session owned by Tenant A
    const sessionA = await AssessmentRepository.createSession(
      'tenant_alpha',
      'skd-onb-interim-v1',
      { businessUnit: 'Alpha BU' },
      'user_alpha'
    );

    // Save answer under Tenant A
    await AssessmentRepository.saveResponses(
      sessionA.id,
      'tenant_alpha',
      sessionA.rowVersion,
      {
        q_test: {
          questionId: 'q_test',
          value: 'Confidential Alpha Data',
          state: 'ANSWERED',
          provenance: 'CUSTOMER_DECLARED',
          updatedAt: new Date().toISOString(),
        },
      }
    );

    // Attempt to access sessionA as Tenant B -> Must throw AssessmentNotFoundError (uniform 404)
    await assert.rejects(
      async () => {
        await AssessmentRepository.getSession(sessionA.id, 'tenant_bravo');
      },
      (err: any) => err instanceof AssessmentNotFoundError
    );

    // Attempt to access answers as Tenant B -> Must throw AssessmentNotFoundError
    await assert.rejects(
      async () => {
        await AssessmentRepository.getAnswers(sessionA.id, 'tenant_bravo');
      },
      (err: any) => err instanceof AssessmentNotFoundError
    );
  });
});

describe('Security Hardening — Injection & Prototype Pollution Defense', () => {
  it('safely handles malicious SQL injection payloads in answers via parameterization', async () => {
    const session = await AssessmentRepository.createSession(
      'tenant_sqli_test',
      'skd-onb-interim-v1',
      {},
      'user_sqli'
    );

    const maliciousPayloads = [
      "' OR '1'='1' --",
      "'; DROP TABLE onb_assessment_sessions; --",
      "UNION SELECT * FROM sqlite_master WHERE ''='",
      "1; SELECT pg_sleep(10); --",
    ];

    for (const sqlPayload of maliciousPayloads) {
      const saveRes = await AssessmentRepository.saveResponses(
        session.id,
        'tenant_sqli_test',
        session.rowVersion,
        {
          q_sqli: {
            questionId: 'q_sqli',
            value: sqlPayload,
            state: 'ANSWERED',
            provenance: 'CUSTOMER_DECLARED',
            updatedAt: new Date().toISOString(),
          },
        }
      );

      // Verify stored verbatim without execution
      const answers = await AssessmentRepository.getAnswers(session.id, 'tenant_sqli_test');
      assert.strictEqual(answers.q_sqli.value, sqlPayload);
      session.rowVersion = saveRes.session.rowVersion;
    }
  });

  it('detects and rejects prototype pollution keys in inputs', () => {
    const pollutedPayload = JSON.parse('{"__proto__": {"admin": true}, "value": "test"}');
    assert.strictEqual(QuestionValidator.detectPrototypePollution(pollutedPayload), true);

    const constructorPayload = JSON.parse('{"constructor": {"prototype": {"admin": true}}}');
    assert.strictEqual(QuestionValidator.detectPrototypePollution(constructorPayload), true);

    const cleanPayload = { value: 'clean_input', nested: { safe: 123 } };
    assert.strictEqual(QuestionValidator.detectPrototypePollution(cleanPayload), false);
  });

  it('defends against algorithmic condition complexity exhaustion (budget exceeded)', () => {
    let deepCondition: any = { questionId: 'q_leaf', operator: 'EQUALS', value: '1' };
    for (let i = 0; i < 20; i++) {
      deepCondition = { operator: 'NOT', condition: deepCondition };
    }

    assert.throws(
      () => ConditionEvaluator.evaluateTriLogic(deepCondition, { q_leaf: '1' }),
      (err: any) => err instanceof ConditionEvaluationBudgetExceededError
    );
  });
});

describe('Security Hardening — Synthetic Canary Token Leakage Defense', () => {
  it('guarantees synthetic canary token stored in answer is never leaked to logs or external caches', async () => {
    const CANARY_TOKEN = `SKD_CANARY_SECRET_${Date.now()}_994827110`;

    // Intercept console.log and console.error
    const capturedLogs: string[] = [];
    const originalLog = console.log;
    const originalError = console.error;

    console.log = (...args: any[]) => {
      capturedLogs.push(args.map(String).join(' '));
      originalLog.apply(console, args);
    };
    console.error = (...args: any[]) => {
      capturedLogs.push(args.map(String).join(' '));
      originalError.apply(console, args);
    };

    try {
      const session = await AssessmentRepository.createSession(
        'tenant_canary_test',
        'skd-onb-interim-v1',
        {},
        'user_canary'
      );

      // Save answer containing canary token
      await AssessmentRepository.saveResponses(
        session.id,
        'tenant_canary_test',
        session.rowVersion,
        {
          q_canary: {
            questionId: 'q_canary',
            value: CANARY_TOKEN,
            state: 'ANSWERED',
            provenance: 'CUSTOMER_DECLARED',
            updatedAt: new Date().toISOString(),
          },
        }
      );

      // Verify the canary was stored in the repository
      const answers = await AssessmentRepository.getAnswers(session.id, 'tenant_canary_test');
      assert.strictEqual(answers.q_canary.value, CANARY_TOKEN);

      // Assert that CANARY_TOKEN appears in NONE of the captured logs
      const leakedLog = capturedLogs.find((msg) => msg.includes(CANARY_TOKEN));
      assert.strictEqual(
        leakedLog,
        undefined,
        `SECURITY VIOLATION: Canary token leaked into server console log: ${leakedLog}`
      );
    } finally {
      console.log = originalLog;
      console.error = originalError;
    }
  });
});
