import { AIProvider } from './AIProvider.js';
import {
  AIRequest,
  AIResponse,
  RequestContext,
  ProviderHealthReport,
  ProviderStatus,
  SkandaAIError
} from '../gateway/types.js';

export class FakeProvider implements AIProvider {
  public readonly providerId: string = 'fake';
  public readonly status: ProviderStatus = 'HEALTHY';

  // Configurable failure hooks for test assertions
  private shouldFailWithCode: string | null = null;
  private shouldTimeout: boolean = false;
  private customResponseText: string | null = null;

  public setFailure(code: string | null): void {
    this.shouldFailWithCode = code;
  }

  public setTimeout(timeout: boolean): void {
    this.shouldTimeout = timeout;
  }

  public setCustomResponse(text: string | null): void {
    this.customResponseText = text;
  }

  public async generate(req: AIRequest, ctx: RequestContext): Promise<AIResponse> {
    const startTime = Date.now();

    if (this.shouldTimeout) {
      throw new SkandaAIError('FakeProvider timeout simulation', 'TIMEOUT', 504, true, req.correlationId);
    }

    if (this.shouldFailWithCode) {
      const code = this.shouldFailWithCode;
      this.shouldFailWithCode = null; // one-shot
      throw new SkandaAIError(`FakeProvider simulated failure: ${code}`, code as any, 500, false, req.correlationId);
    }

    // Check cancellation
    if (req.abortSignal?.aborted) {
      throw new SkandaAIError('Request aborted by caller', 'TIMEOUT', 504, false, req.correlationId);
    }

    const inputLength = (req.prompt || req.messages?.map(m => m.text).join(' ') || '').length;
    const inputTokens = Math.max(1, Math.ceil(inputLength / 4));

    let content = this.customResponseText || `[SIMULATED_REPLY] Synthetic GRC response for tenant ${ctx.tenantId}: ${req.prompt || 'Synthesized answer.'}`;
    let structuredOutput: any = undefined;

    if (req.schema) {
      // Generate synthetic structured output matching schema keys
      structuredOutput = {
        simulated: true,
        tenantId: ctx.tenantId,
        correlationId: req.correlationId,
        data: 'Synthetic validated schema response'
      };
      content = JSON.stringify(structuredOutput);
    }

    const outputTokens = Math.max(1, Math.ceil(content.length / 4));
    const durationMs = Date.now() - startTime;

    return {
      content,
      providerId: this.providerId,
      modelId: req.modelId || 'fake-deterministic-model',
      completionStatus: 'COMPLETE',
      finishReason: 'STOP',
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        isEstimated: true
      },
      durationMs,
      correlationId: req.correlationId,
      safetyStatus: 'SAFE',
      costEstimateUsd: 0.0,
      simulated: true,
      structuredOutput
    };
  }

  public async checkHealth(): Promise<ProviderHealthReport> {
    return {
      providerId: this.providerId,
      status: this.status,
      checkedAt: new Date().toISOString(),
      mode: 'Mode P',
      details: 'FakeProvider active for synthetic/test profile only. Zero external network calls.'
    };
  }
}
