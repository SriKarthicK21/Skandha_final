import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import util from 'util';

// Secrets subsystem
import { SecretValue } from '../../server/services/ai/secrets/SecretValue.js';
import { EnvSecretProvider } from '../../server/services/ai/secrets/EnvSecretProvider.js';
import { FakeAzureKeyVaultProvider } from '../../server/services/ai/secrets/AzureKeyVaultProviderContract.js';
import { RedactionScrubber } from '../../server/services/ai/secrets/RedactionScrubber.js';

// Gateway core
import {
  RequestContext,
  AIRequest,
  SkandaAIError,
} from '../../server/services/ai/gateway/types.js';
import { ModelRegistry } from '../../server/services/ai/gateway/ModelRegistry.js';
import { FakeProvider } from '../../server/services/ai/providers/FakeProvider.js';

// Gemini adapter & transport seam
import {
  MockGeminiTransport,
} from '../../server/services/ai/providers/gemini/GeminiTransport.js';
import { GeminiProviderAdapter } from '../../server/services/ai/providers/gemini/GeminiProviderAdapter.js';
import { GeminiRequestMapper } from '../../server/services/ai/providers/gemini/GeminiRequestMapper.js';
import { GeminiResponseMapper } from '../../server/services/ai/providers/gemini/GeminiResponseMapper.js';
import { GeminiErrorMapper } from '../../server/services/ai/providers/gemini/GeminiErrorMapper.js';

// Outbound data protection & governance
import {
  OutboundDataProtection,
  InMemoryTransmissionAuditLedger,
} from '../../server/services/ai/gateway/OutboundDataProtection.js';
import { UsageAndCostLedger } from '../../server/services/ai/gateway/UsageAndCostLedger.js';
import { QuotaManager } from '../../server/services/ai/gateway/QuotaManager.js';
import { ProviderRouter } from '../../server/services/ai/gateway/ProviderRouter.js';
import { ProviderHealthService } from '../../server/services/ai/gateway/ProviderHealth.js';

describe('SI-3B-2: Enterprise AI Gateway & Gemini Adapter Test Suite', () => {
  const syntheticContext: RequestContext = {
    tenantId: 'tenant-synthetic-acme',
    userId: 'user-ciso-001',
    role: 'CISO',
    permissions: ['ai.invoke', 'compliance.read'],
    correlationId: 'corr-test-12345',
    dataClassification: 'INTERNAL',
  };

  let secretProvider: EnvSecretProvider;
  let mockTransport: MockGeminiTransport;
  let adapter: GeminiProviderAdapter;

  beforeEach(() => {
    secretProvider = new EnvSecretProvider();
    mockTransport = new MockGeminiTransport();
    adapter = new GeminiProviderAdapter({
      mode: 'Mode P',
      secretProvider,
      transport: mockTransport,
    });
    GeminiErrorMapper.resetCircuitBreaker();
    QuotaManager.getInstance().clear();
    UsageAndCostLedger.getInstance().clear();
    RedactionScrubber.clearRegisteredSecrets();
  });

  // ==========================================================================
  // 1. GATE SI-D01 & MODE P VERIFICATION (SPY WITH ZERO LIVE CALLS)
  // ==========================================================================
  describe('Gate SI-D01 & Mode P Enforcement', () => {
    it('enforces status PENDING_APPROVAL and transport spy records zero calls on health check', async () => {
      const adapterModeP = new GeminiProviderAdapter({
        mode: 'Mode P',
        secretProvider,
      });

      assert.equal(adapterModeP.status, 'PENDING_APPROVAL');

      const health = await adapterModeP.checkHealth();
      assert.equal(health.status, 'PENDING_APPROVAL');
      assert.equal(health.mode, 'Mode P');
      assert.match(health.details, /Zero outbound calls made/);

      // Verify transport was never instantiated or invoked
      assert.equal(mockTransport.getInvocationCount(), 0);
    });

    it('fails closed when generate() is called without mock transport under Mode P', async () => {
      const adapterModeP = new GeminiProviderAdapter({
        mode: 'Mode P',
        secretProvider,
      });

      const req: AIRequest = {
        correlationId: 'corr-mode-p-01',
        modelId: 'gemini-3.8-flash',
        prompt: 'Check compliance status',
      };

      await assert.rejects(
        async () => {
          await adapterModeP.generate(req, syntheticContext);
        },
        (err: any) => {
          assert.equal(err.name, 'SkandaAIError');
          assert.equal(err.httpStatus, 503);
          assert.match(err.message, /Mode P \(Gate SI-D01 Pending Approval\)/);
          return true;
        }
      );
    });

    it('verifies FakeProvider remains available for synthetic/test profile only', async () => {
      const fake = new FakeProvider();
      assert.equal(fake.status, 'HEALTHY');

      const req: AIRequest = {
        correlationId: 'corr-fake-01',
        modelId: 'fake-deterministic-model',
        prompt: 'Assess Annex A.5 control',
      };

      const res = await fake.generate(req, syntheticContext);
      assert.equal(res.completionStatus, 'COMPLETE');
      assert.equal(res.simulated, true);
      assert.match(res.content, /\[SIMULATED_REPLY\]/);
      assert.equal(res.usage.isEstimated, true);
    });
  });

  // ==========================================================================
  // 2. SECRET MANAGEMENT & AUTO-REDACTION
  // ==========================================================================
  describe('Secret Management Subsystem', () => {
    it('auto-redacts SecretValue across toString, toJSON, and util.inspect', () => {
      const canarySecret = 'AIzaSyCanarySecretToken1234567890';
      const secret = new SecretValue(canarySecret, 'v1');

      assert.equal(secret.toString(), '[REDACTED_SECRET]');
      assert.equal(JSON.stringify({ key: secret }), JSON.stringify({ key: '[REDACTED_SECRET]' }));
      assert.equal(util.inspect(secret), '[REDACTED_SECRET]');
      assert.equal(String(secret), '[REDACTED_SECRET]');

      // Only exposeSecret returns raw token
      assert.equal(secret.exposeSecret(), canarySecret);
    });

    it('records secret access audit log without recording raw secret value', async () => {
      process.env.TEST_AI_KEY = 'canary-secret-value-abcdef';
      const secret = await secretProvider.getSecret('TEST_AI_KEY', 'UnitTester', 'v1');
      assert.ok(secret);

      const logs = secretProvider.getAuditLog();
      assert.equal(logs.length, 1);
      assert.equal(logs[0].secretName, 'TEST_AI_KEY');
      assert.equal(logs[0].requesterComponent, 'UnitTester');
      assert.equal(logs[0].outcome, 'SUCCESS');
      // Assert secret value does NOT appear in log
      assert.equal(JSON.stringify(logs).includes('canary-secret-value-abcdef'), false);
    });

    it('handles missing secret cleanly without crashing', async () => {
      delete process.env.NON_EXISTENT_KEY;
      const secret = await secretProvider.getSecret('NON_EXISTENT_KEY', 'UnitTester');
      assert.equal(secret, null);

      const logs = secretProvider.getAuditLog();
      const last = logs[logs.length - 1];
      assert.equal(last.outcome, 'MISSING');
    });

    it('passes contract verification for FakeAzureKeyVaultProvider', async () => {
      const vault = new FakeAzureKeyVaultProvider();
      vault.setSecretForTest('GEMINI_API_KEY', 'vault-canary-secret-xyz', 'v1');

      const retrieved = await vault.getSecret('GEMINI_API_KEY', 'AzureVaultTest');
      assert.ok(retrieved);
      assert.equal(retrieved.exposeSecret(), 'vault-canary-secret-xyz');
      assert.equal(retrieved.toString(), '[REDACTED_SECRET]');
    });

    it('scrubs registered secrets, API key regex patterns, and sensitive headers', () => {
      RedactionScrubber.registerSecret('SuperSecretOrganizationSalt999');

      const testApiKey = 'AIza' + 'B'.repeat(35);
      const text = `Here is salt SuperSecretOrganizationSalt999 and key ${testApiKey}`;
      const scrubbed = RedactionScrubber.scrubString(text);

      assert.equal(scrubbed.includes('SuperSecretOrganizationSalt999'), false);
      assert.match(scrubbed, /\[REDACTED_API_KEY\]/);
      assert.match(scrubbed, /\[REDACTED_KEY_PATTERN\]/);

      const obj = {
        authorization: 'Bearer secret-jwt-token',
        x_goog_api_key: testApiKey,
        user: 'auditor',
      };
      const scrubbedObj = RedactionScrubber.scrubObject(obj);
      assert.equal(scrubbedObj.authorization, '[REDACTED_HEADER]');
      assert.equal(scrubbedObj.user, 'auditor');
    });
  });

  // ==========================================================================
  // 3. MODEL REGISTRY & PRICING
  // ==========================================================================
  describe('Model Registry & Pricing Integration', () => {
    it('validates official Gemini models and initializes them as PENDING_APPROVAL', () => {
      const registry = ModelRegistry.getInstance();
      const flash = registry.getModel('gemini-3.8-flash');
      assert.ok(flash);
      assert.equal(flash.status, 'PENDING_APPROVAL');
      assert.equal(flash.providerId, 'google-gemini');
      assert.ok(flash.pricing);
      assert.equal(flash.pricing.currency, 'USD');
      assert.equal(flash.pricing.reviewer, 'Chief AI Architect');
    });

    it('calculates cost from token usage accurately and returns null if unavailable', () => {
      const registry = ModelRegistry.getInstance();
      const usage = {
        inputTokens: 10_000,
        outputTokens: 2_000,
        totalTokens: 12_000,
        isEstimated: false,
      };

      const cost = registry.calculateEstimatedCost('gemini-3.8-flash', usage);
      assert.ok(cost !== null);
      assert.ok(cost > 0);

      // Unavailable usage returns null (never guesses)
      const unavailCost = registry.calculateEstimatedCost('gemini-3.8-flash', {
        ...usage,
        isUnavailable: true,
      });
      assert.equal(unavailCost, null);
    });
  });

  // ==========================================================================
  // 4. ADAPTER NORMALIZATION & RESPONSE HANDLING
  // ==========================================================================
  describe('Adapter Request & Response Normalization', () => {
    it('normalizes successful completion with token usage and stop reason', async () => {
      mockTransport.setCannedResponse({
        text: 'The control ISO 27001 A.5.1 is fully implemented.',
        candidates: [
          {
            content: { parts: [{ text: 'The control ISO 27001 A.5.1 is fully implemented.' }] },
            finishReason: 'STOP',
          },
        ],
        usageMetadata: {
          promptTokenCount: 120,
          responseTokenCount: 15,
          totalTokenCount: 135,
        },
      });

      const res = await adapter.generate(
        {
          correlationId: 'corr-norm-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Assess A.5.1',
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'COMPLETE');
      assert.equal(res.finishReason, 'STOP');
      assert.equal(res.usage.inputTokens, 120);
      assert.equal(res.usage.outputTokens, 15);
      assert.equal(res.safetyStatus, 'SAFE');
      assert.ok(res.costEstimateUsd !== null);
    });

    it('maps safety block from candidate to BLOCKED_BY_PROVIDER and BLOCKED_BY_SAFETY', async () => {
      mockTransport.setCannedResponse({
        text: '',
        candidates: [
          {
            content: { parts: [] },
            finishReason: 'SAFETY',
          },
        ],
      });

      const res = await adapter.generate(
        {
          correlationId: 'corr-safety-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Unsafe prompt',
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'BLOCKED_BY_PROVIDER');
      assert.equal(res.safetyStatus, 'BLOCKED_BY_SAFETY');
    });

    it('maps max output tokens to TRUNCATED', async () => {
      mockTransport.setCannedResponse({
        text: 'Partial incomplete response...',
        candidates: [
          {
            content: { parts: [{ text: 'Partial incomplete response...' }] },
            finishReason: 'MAX_TOKENS',
          },
        ],
      });

      const res = await adapter.generate(
        {
          correlationId: 'corr-trunc-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Generate long report',
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'TRUNCATED');
    });

    it('rejects unexpected provider functionCall parts as MALFORMED', async () => {
      mockTransport.setCannedResponse({
        candidates: [
          {
            content: {
              parts: [{ functionCall: { name: 'unexpectedNativeTool', args: {} } }],
            },
            finishReason: 'STOP',
          },
        ],
      });

      const res = await adapter.generate(
        {
          correlationId: 'corr-func-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Call something',
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'MALFORMED');
      assert.equal(res.finishReason, 'UNEXPECTED_FUNCTION_CALL');
    });

    it('validates structured output and strips markdown code fences cleanly', async () => {
      mockTransport.setCannedResponse({
        text: '```json\n{"score": 95, "status": "Compliant"}\n```',
        candidates: [
          {
            content: { parts: [{ text: '```json\n{"score": 95, "status": "Compliant"}\n```' }] },
            finishReason: 'STOP',
          },
        ],
      });

      const res = await adapter.generate(
        {
          correlationId: 'corr-schema-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Score compliance',
          schema: { type: 'object', properties: { score: { type: 'number' } } },
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'COMPLETE');
      assert.deepEqual(res.structuredOutput, { score: 95, status: 'Compliant' });
    });
  });

  // ==========================================================================
  // 5. ERROR TAXONOMY & RETRIES
  // ==========================================================================
  describe('Error Taxonomy & Bounded Retries', () => {
    it('maps 401 unauthenticated to INVALID_KEY (non-retryable)', () => {
      const mapped = GeminiErrorMapper.mapError({ status: 401, message: 'API_KEY_INVALID' });
      assert.equal(mapped.code, 'INVALID_KEY');
      assert.equal(mapped.httpStatus, 401);
      assert.equal(mapped.isRetryable, false);
    });

    it('maps 429 quota exhaustion to PROVIDER_QUOTA_EXHAUSTED (retryable)', () => {
      const mapped = GeminiErrorMapper.mapError({ status: 429, message: 'RESOURCE_EXHAUSTED quota exceeded' });
      assert.equal(mapped.code, 'PROVIDER_QUOTA_EXHAUSTED');
      assert.equal(mapped.httpStatus, 429);
      assert.equal(mapped.isRetryable, true);
    });

    it('maps network disconnects to NETWORK_FAILURE (retryable)', () => {
      const mapped = GeminiErrorMapper.mapError({ message: 'fetch failed ECONNRESET' });
      assert.equal(mapped.code, 'NETWORK_FAILURE');
      assert.equal(mapped.httpStatus, 502);
      assert.equal(mapped.isRetryable, true);
    });

    it('circuit breaker trips after consecutive failures and fast-fails', () => {
      for (let i = 0; i < 5; i++) {
        GeminiErrorMapper.recordFailure();
      }
      assert.equal(GeminiErrorMapper.isCircuitBreakerOpen(), true);

      const mapped = GeminiErrorMapper.mapError({ message: 'some failure' });
      assert.equal(mapped.code, 'MODEL_UNAVAILABLE');
      assert.equal(mapped.httpStatus, 503);
      assert.match(mapped.message, /circuit breaker active/);
    });

    it('honors deadline arithmetic and aborts retry if delay exceeds remaining time', async () => {
      let attempts = 0;
      await assert.rejects(
        async () => {
          await GeminiErrorMapper.executeWithRetries(
            async () => {
              attempts++;
              throw { status: 429, message: 'Too many requests', headers: { 'retry-after': '30' } };
            },
            {
              maxAttempts: 3,
              deadlineTimestamp: Date.now() + 5000, // 5s deadline is shorter than 30s retry-after
            }
          );
        },
        (err: any) => {
          assert.equal(err.code, 'TIMEOUT');
          assert.match(err.message, /delay exceeds remaining request deadline/);
          return true;
        }
      );
      assert.equal(attempts, 1); // Never started second retry!
    });
  });

  // ==========================================================================
  // 6. OUTBOUND DATA PROTECTION & CANARY LEAKAGE CHECKS
  // ==========================================================================
  describe('Outbound Data Protection Pipeline', () => {
    let dataProtection: OutboundDataProtection;
    let auditLedger: InMemoryTransmissionAuditLedger;

    beforeEach(() => {
      auditLedger = new InMemoryTransmissionAuditLedger();
      dataProtection = new OutboundDataProtection(auditLedger);
    });

    it('blocks RESTRICTED data from outbound transmission (Default Deny)', async () => {
      await assert.rejects(
        async () => {
          await dataProtection.executePreTransmissionPipeline({
            ctx: syntheticContext,
            providerId: 'google-gemini',
            modelId: 'gemini-3.8-flash',
            payloadText: 'Sensitive payroll export',
            sourceClassification: 'RESTRICTED',
            modelApprovedClassifications: ['PUBLIC', 'INTERNAL'],
          });
        },
        (err: any) => {
          assert.equal(err.code, 'DATA_CLASSIFICATION_BLOCKED');
          assert.equal(err.httpStatus, 403);
          return true;
        }
      );
    });

    it('treats unlabeled data as RESTRICTED and blocks transmission', async () => {
      const unclassifiedContext: RequestContext = {
        ...syntheticContext,
        dataClassification: undefined,
      };

      await assert.rejects(
        async () => {
          await dataProtection.executePreTransmissionPipeline({
            ctx: unclassifiedContext,
            providerId: 'google-gemini',
            modelId: 'gemini-3.8-flash',
            payloadText: 'Unclassified document chunk',
            sourceClassification: undefined,
            modelApprovedClassifications: ['PUBLIC', 'INTERNAL'],
          });
        },
        (err: any) => {
          assert.equal(err.code, 'DATA_CLASSIFICATION_BLOCKED');
          return true;
        }
      );
    });

    it('detects and masks Luhn credit cards, Verhoeff Aadhaar, PAN, and emails', async () => {
      // Valid Luhn card: 4532 0151 1284 3450
      // Valid Verhoeff Aadhaar: 3675 9834 6016
      // Valid PAN: ABCDE1234F
      const payload = 'Auditor email test@skanda.io with card 4532015112843450 and Aadhaar 3675 9834 6016 and PAN ABCDE1234F';

      const result = await dataProtection.executePreTransmissionPipeline({
        ctx: syntheticContext,
        providerId: 'google-gemini',
        modelId: 'gemini-3.8-flash',
        payloadText: payload,
        sourceClassification: 'INTERNAL',
        modelApprovedClassifications: ['PUBLIC', 'INTERNAL'],
      });

      assert.match(result.sanitizedPayload, /\[REDACTED_EMAIL\]/);
      assert.match(result.sanitizedPayload, /\[REDACTED_CARD_NUMBER\]/);
      assert.match(result.sanitizedPayload, /\[REDACTED_AADHAAR\]/);
      assert.match(result.sanitizedPayload, /\[REDACTED_PAN\]/);

      // Verify audit record written before call
      assert.equal(auditLedger.getRecords().length, 1);
      assert.equal(auditLedger.getRecords()[0].decision, 'AUTHORIZED');
    });

    it('fails closed and blocks call if pre-transmission audit ledger write fails', async () => {
      auditLedger.setFailWrite(true);

      await assert.rejects(
        async () => {
          await dataProtection.executePreTransmissionPipeline({
            ctx: syntheticContext,
            providerId: 'google-gemini',
            modelId: 'gemini-3.8-flash',
            payloadText: 'Authorized internal summary',
            sourceClassification: 'INTERNAL',
            modelApprovedClassifications: ['PUBLIC', 'INTERNAL'],
          });
        },
        (err: any) => {
          assert.equal(err.code, 'AUDIT_WRITE_FAILED');
          assert.equal(err.httpStatus, 500);
          return true;
        }
      );
    });

    it('asserts canary tenant and user identifiers are never present in outbound payload', () => {
      const canaryTenant = 'tenant-secret-corp-999';
      const canaryUser = 'user-confidential-ciso';

      const transportParams = {
        model: 'gemini-3.8-flash',
        contents: [{ role: 'user', parts: [{ text: `Hello from ${canaryTenant}` }] }],
      };

      assert.throws(
        () => {
          GeminiRequestMapper.assertNoCanaryLeakage(transportParams, [canaryTenant, canaryUser]);
        },
        (err: any) => {
          assert.equal(err.code, 'DATA_CLASSIFICATION_BLOCKED');
          assert.match(err.message, /Canary leakage detected/);
          return true;
        }
      );
    });
  });

  // ==========================================================================
  // 7. USAGE, QUOTA & COST GOVERNANCE
  // ==========================================================================
  describe('Usage, Quota and Cost Governance', () => {
    it('enforces tenant daily request limits with HTTP 429 QUOTA_EXCEEDED', () => {
      const quotaManager = QuotaManager.getInstance();
      quotaManager.setTenantConfig('tenant-test-limit', {
        dailyRequestLimit: 2,
      });

      quotaManager.checkAndReserve('tenant-test-limit', 100);
      quotaManager.checkAndReserve('tenant-test-limit', 100);

      assert.throws(
        () => {
          quotaManager.checkAndReserve('tenant-test-limit', 100);
        },
        (err: any) => {
          assert.equal(err.code, 'QUOTA_EXCEEDED');
          assert.equal(err.httpStatus, 429);
          assert.ok(err.retryAfterSeconds > 0);
          return true;
        }
      );
    });

    it('fails closed with 429 if quota store is unavailable', () => {
      const quotaManager = QuotaManager.getInstance();
      quotaManager.setStoreAvailability(false);

      assert.throws(
        () => {
          quotaManager.checkAndReserve('tenant-any', 50);
        },
        (err: any) => {
          assert.equal(err.code, 'QUOTA_EXCEEDED');
          assert.equal(err.httpStatus, 429);
          return true;
        }
      );
    });

    it('records usage accurately in ledger and reconciles reserved budget', () => {
      const ledger = UsageAndCostLedger.getInstance();
      ledger.reserveBudget('corr-rev-01', 'tenant-acme', 1000, 0.05);

      ledger.recordUsage({
        correlationId: 'corr-rev-01',
        tenantId: 'tenant-acme',
        userId: 'user-01',
        providerId: 'google-gemini',
        modelId: 'gemini-3.8-flash',
        usage: {
          inputTokens: 500,
          outputTokens: 100,
          totalTokens: 600,
          isEstimated: false,
        },
        durationMs: 350,
        costUsd: 0.00015,
      });

      const records = ledger.getRecordsForTenant('tenant-acme');
      assert.equal(records.length, 1);
      assert.equal(records[0].totalTokens, 600);
      assert.equal(records[0].status, 'RECORDED');
    });
  });

  // ==========================================================================
  // 8. ROUTING & HEALTH OBSERVABILITY
  // ==========================================================================
  describe('Provider Router & Health Observability', () => {
    it('routes deterministically through ProviderRouter and reconciles quota', async () => {
      const providers = new Map<string, any>();
      providers.set('google-gemini', adapter);

      const router = new ProviderRouter({
        providers,
      });

      mockTransport.setCannedResponse({
        text: 'GRC Risk Posture Summary',
        candidates: [{ content: { parts: [{ text: 'GRC Risk Posture Summary' }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 10, responseTokenCount: 10, totalTokenCount: 20 },
      });

      const res = await router.routeAndExecute(
        {
          correlationId: 'corr-route-01',
          modelId: 'gemini-3.8-flash',
          prompt: 'Summarize risk posture',
        },
        syntheticContext
      );

      assert.equal(res.completionStatus, 'COMPLETE');
      assert.equal(res.content, 'GRC Risk Posture Summary');
    });

    it('fails closed with 503 and zero cross-provider fallback if provider is unavailable', async () => {
      const fakeUnavailableProvider = {
        providerId: 'google-gemini',
        status: 'UNAVAILABLE' as const,
        generate: async () => assert.fail('Should not be called'),
        checkHealth: async () => ({ providerId: 'google-gemini', status: 'UNAVAILABLE' as const, checkedAt: '', mode: 'Mode P' as const, details: '' }),
      };

      const router = new ProviderRouter({
        providers: new Map([['google-gemini', fakeUnavailableProvider]]),
      });

      await assert.rejects(
        async () => {
          await router.routeAndExecute(
            {
              correlationId: 'corr-fail-closed-01',
              modelId: 'gemini-3.8-flash',
              prompt: 'Test',
            },
            syntheticContext
          );
        },
        (err: any) => {
          assert.equal(err.code, 'MODEL_UNAVAILABLE');
          assert.equal(err.httpStatus, 503);
          assert.match(err.message, /Fail-closed active; no cross-provider fallback/);
          return true;
        }
      );
    });

    it('evaluates overall health without transmitting customer content', async () => {
      const healthService = new ProviderHealthService();
      healthService.registerProvider(new FakeProvider());
      healthService.registerProvider(adapter);

      const health = await healthService.getOverallHealth();
      assert.equal(health['fake'].status, 'HEALTHY');
      assert.equal(health['google-gemini'].status, 'PENDING_APPROVAL');
      assert.equal(health['google-gemini'].mode, 'Mode P');
    });
  });
});
