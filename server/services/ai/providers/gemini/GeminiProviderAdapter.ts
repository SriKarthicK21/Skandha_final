import { AIProvider } from '../AIProvider.js';
import {
  AIRequest,
  AIResponse,
  RequestContext,
  ProviderHealthReport,
  ProviderStatus,
  SkandaAIError,
} from '../../gateway/types.js';
import { ISecretProvider } from '../../secrets/SecretProvider.js';
import { IGeminiTransport, DefaultGeminiTransport } from './GeminiTransport.js';
import { GeminiRequestMapper } from './GeminiRequestMapper.js';
import { GeminiResponseMapper } from './GeminiResponseMapper.js';
import { GeminiErrorMapper } from './GeminiErrorMapper.js';
import { ModelRegistry } from '../../gateway/ModelRegistry.js';

export interface GeminiAdapterConfig {
  mode: 'Mode P' | 'Mode A';
  approvalRecord?: {
    approvedBy: string;
    approvedAt: string;
    permittedClassifications: string[];
  };
  secretProvider: ISecretProvider;
  transport?: IGeminiTransport;
}

export class GeminiProviderAdapter implements AIProvider {
  public readonly providerId: string = 'google-gemini';
  private mode: 'Mode P' | 'Mode A';
  private approvalRecord?: GeminiAdapterConfig['approvalRecord'];
  private secretProvider: ISecretProvider;
  private transport?: IGeminiTransport;
  private modelRegistry: ModelRegistry;

  constructor(config: GeminiAdapterConfig) {
    this.mode = config.mode;
    this.approvalRecord = config.approvalRecord;
    this.secretProvider = config.secretProvider;
    this.transport = config.transport;
    this.modelRegistry = ModelRegistry.getInstance();
  }

  public get status(): ProviderStatus {
    if (this.mode === 'Mode P') {
      return 'PENDING_APPROVAL';
    }
    return 'HEALTHY';
  }

  public getMode(): 'Mode P' | 'Mode A' {
    return this.mode;
  }

  public setMode(mode: 'Mode P' | 'Mode A'): void {
    this.mode = mode;
  }

  public setTransport(transport: IGeminiTransport): void {
    this.transport = transport;
  }

  public async generate(req: AIRequest, ctx: RequestContext): Promise<AIResponse> {
    const startTime = Date.now();

    // 1. Enforce Mode P Gate: No live calls when SI-D01 is pending approval
    if (this.mode === 'Mode P') {
      // If a mock transport was explicitly injected for offline tests, we allow execution against the mock.
      // If no mock transport is injected, fail closed immediately with 503.
      if (!this.transport) {
        throw new SkandaAIError(
          'GeminiProviderAdapter operates in Mode P (Gate SI-D01 Pending Approval). Live external calls are strictly prohibited.',
          'MODEL_UNAVAILABLE',
          503,
          false,
          req.correlationId
        );
      }
    }

    // 2. Validate Model in Registry
    const model = this.modelRegistry.getModel(req.modelId);
    if (!model) {
      throw new SkandaAIError(`Unknown model ${req.modelId}`, 'MODEL_UNAVAILABLE', 404, false, req.correlationId);
    }

    if (this.mode === 'Mode P' && !this.transport) {
      if (model.status === 'PENDING_APPROVAL') {
        throw new SkandaAIError(
          `Model ${req.modelId} is PENDING_APPROVAL. Gate SI-D01 required for activation.`,
          'MODEL_UNAVAILABLE',
          503,
          false,
          req.correlationId
        );
      }
    }

    // 3. Obtain secret if real transport is needed
    if (!this.transport) {
      const secret = await this.secretProvider.getSecret('GEMINI_API_KEY', 'GeminiProviderAdapter');
      if (!secret) {
        throw new SkandaAIError(
          'GEMINI_API_KEY secret is unavailable or not configured',
          'INVALID_KEY',
          503,
          false,
          req.correlationId
        );
      }
      this.transport = new DefaultGeminiTransport(secret);
    }

    // 4. Map request & assert no canary leaks
    const transportParams = GeminiRequestMapper.mapRequest(req, ctx);
    GeminiRequestMapper.assertNoCanaryLeakage(transportParams, [
      ctx.tenantId,
      ctx.userId,
    ]);

    // 5. Execute with retries & deadlines
    const deadline = Date.now() + (req.timeoutMs || 15_000);
    const transportRes = await GeminiErrorMapper.executeWithRetries(
      async () => {
        return await this.transport!.generateContent(transportParams);
      },
      {
        maxAttempts: 3,
        deadlineTimestamp: deadline,
        correlationId: req.correlationId,
      }
    );

    const durationMs = Date.now() - startTime;

    // 6. Map response
    const normalizedRes = GeminiResponseMapper.mapResponse(transportRes, req, durationMs);

    // 7. Calculate estimated cost from model registry
    normalizedRes.costEstimateUsd = this.modelRegistry.calculateEstimatedCost(req.modelId, normalizedRes.usage);

    return normalizedRes;
  }

  public async checkHealth(): Promise<ProviderHealthReport> {
    const checkedAt = new Date().toISOString();

    // In Mode P, health inspection makes ZERO outbound calls
    if (this.mode === 'Mode P') {
      const hasKey = await this.secretProvider.hasSecret('GEMINI_API_KEY');
      return {
        providerId: this.providerId,
        status: 'PENDING_APPROVAL',
        checkedAt,
        mode: 'Mode P',
        details: `Gemini Provider operates in Mode P (SI-D01 Pending Approval). Secret configured: ${hasKey}. Zero outbound calls made.`,
      };
    }

    // Mode A health check
    const hasKey = await this.secretProvider.hasSecret('GEMINI_API_KEY');
    if (!hasKey) {
      return {
        providerId: this.providerId,
        status: 'UNAVAILABLE',
        checkedAt,
        mode: 'Mode A',
        details: 'GEMINI_API_KEY is not configured or missing from secret store.',
      };
    }

    return {
      providerId: this.providerId,
      status: GeminiErrorMapper.isCircuitBreakerOpen() ? 'DEGRADED' : 'HEALTHY',
      checkedAt,
      mode: 'Mode A',
      details: 'Gemini provider active under authorized Mode A profile.',
    };
  }
}
