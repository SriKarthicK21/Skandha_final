import {
  AIRequest,
  AIResponse,
  RequestContext,
  DataClassification,
  ModelCapability,
  SkandaAIError,
} from './types.js';
import { AIProvider } from '../providers/AIProvider.js';
import { ModelRegistry } from './ModelRegistry.js';
import { QuotaManager } from './QuotaManager.js';
import { UsageAndCostLedger } from './UsageAndCostLedger.js';
import { OutboundDataProtection } from './OutboundDataProtection.js';

export interface ProviderRouterConfig {
  providers: Map<string, AIProvider>;
  modelRegistry?: ModelRegistry;
  quotaManager?: QuotaManager;
  usageLedger?: UsageAndCostLedger;
  dataProtection?: OutboundDataProtection;
}

export class ProviderRouter {
  private providers: Map<string, AIProvider>;
  private modelRegistry: ModelRegistry;
  private quotaManager: QuotaManager;
  private usageLedger: UsageAndCostLedger;
  private dataProtection: OutboundDataProtection;

  constructor(config: ProviderRouterConfig) {
    this.providers = config.providers;
    this.modelRegistry = config.modelRegistry || ModelRegistry.getInstance();
    this.quotaManager = config.quotaManager || QuotaManager.getInstance();
    this.usageLedger = config.usageLedger || UsageAndCostLedger.getInstance();
    this.dataProtection = config.dataProtection || new OutboundDataProtection();
  }

  public registerProvider(provider: AIProvider): void {
    this.providers.set(provider.providerId, provider);
  }

  public getProvider(providerId: string): AIProvider | undefined {
    return this.providers.get(providerId);
  }

  /**
   * Deterministic Provider & Model Routing Engine
   * Validates eligibility, enforces data protection, reserves quota, invokes adapter,
   * reconciles usage, and audits transmission.
   */
  public async routeAndExecute(
    req: AIRequest,
    ctx: RequestContext,
    requiredCapability: ModelCapability = 'chat'
  ): Promise<AIResponse> {
    const startTime = Date.now();

    // 1. Resolve Model
    const model = this.modelRegistry.getModel(req.modelId);
    if (!model) {
      throw new SkandaAIError(`Model ${req.modelId} is not registered in ModelRegistry`, 'MODEL_UNAVAILABLE', 404);
    }

    // 2. Validate Capability
    if (!model.supportedOperations.includes(requiredCapability)) {
      throw new SkandaAIError(
        `Model ${req.modelId} does not support required capability '${requiredCapability}'`,
        'MODEL_CAPABILITY_UNSUPPORTED',
        400
      );
    }

    // 3. Resolve Provider
    const provider = this.providers.get(model.providerId);
    if (!provider) {
      throw new SkandaAIError(
        `Provider ${model.providerId} for model ${req.modelId} is not configured`,
        'MODEL_UNAVAILABLE',
        503
      );
    }

    // 4. Validate Provider Health
    if (provider.status === 'UNAVAILABLE' || provider.status === 'DISABLED') {
      // Fail closed: Never cross-route to another external provider
      throw new SkandaAIError(
        `Provider ${model.providerId} is currently ${provider.status}. Fail-closed active; no cross-provider fallback.`,
        'MODEL_UNAVAILABLE',
        503
      );
    }

    // 5. Outbound Data Protection & Sanitization
    const payloadText = req.prompt || req.messages?.map(m => m.text).join('\n') || '';
    const { sanitizedPayload } = await this.dataProtection.executePreTransmissionPipeline({
      ctx,
      providerId: model.providerId,
      modelId: req.modelId,
      payloadText,
      sourceClassification: ctx.dataClassification,
      modelApprovedClassifications: model.approvedClassifications,
    });

    // Update request with sanitized text if modified
    const sanitizedReq: AIRequest = {
      ...req,
      prompt: req.prompt ? sanitizedPayload : undefined,
    };

    // 6. Quota Check & Reservation
    const estimatedInputTokens = Math.max(1, Math.ceil(sanitizedPayload.length / 4));
    const estimatedOutputTokens = req.maxTokens || 1000;
    const estimatedTotalTokens = estimatedInputTokens + estimatedOutputTokens;

    this.quotaManager.checkAndReserve(ctx.tenantId, estimatedTotalTokens);
    this.usageLedger.reserveBudget(req.correlationId, ctx.tenantId, estimatedTotalTokens, 0);

    let response: AIResponse;
    try {
      // 7. Invoke Adapter
      response = await provider.generate(sanitizedReq, ctx);
    } catch (err: any) {
      // Reconcile quota reservation on error
      this.quotaManager.reconcile(ctx.tenantId, estimatedTotalTokens, 0);
      throw err;
    }

    // 8. Reconcile Quota with Actual Provider Usage
    const actualTokens = response.usage.totalTokens;
    this.quotaManager.reconcile(ctx.tenantId, estimatedTotalTokens, actualTokens);

    // 9. Record Usage & Estimated Cost in Ledger
    this.usageLedger.recordUsage({
      correlationId: req.correlationId,
      tenantId: ctx.tenantId,
      userId: ctx.userId,
      providerId: model.providerId,
      modelId: req.modelId,
      usage: response.usage,
      durationMs: Date.now() - startTime,
      costUsd: response.costEstimateUsd,
    });

    return response;
  }
}
