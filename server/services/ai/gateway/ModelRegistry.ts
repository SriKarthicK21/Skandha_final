import { ModelEntry, ModelPricing, ModelCapability, TokenUsage, SkandaAIError } from './types.js';

export class ModelRegistry {
  private static instance: ModelRegistry;
  private models: Map<string, ModelEntry> = new Map();

  private constructor() {
    this.registerDefaultModels();
  }

  public static getInstance(): ModelRegistry {
    if (!ModelRegistry.instance) {
      ModelRegistry.instance = new ModelRegistry();
    }
    return ModelRegistry.instance;
  }

  private registerDefaultModels(): void {
    // 1. Synthetic Fake Provider Model (For Test & Synthetic Evaluation Only)
    this.registerModel({
      providerId: 'fake',
      modelId: 'fake-deterministic-model',
      displayName: 'Skanda Synthetic Deterministic Model (Test Only)',
      supportedOperations: ['chat', 'structured_output', 'streaming', 'embeddings'],
      contextWindowLimit: 128000,
      maxOutputTokens: 8192,
      status: 'AVAILABLE',
      approvedClassifications: ['PUBLIC', 'INTERNAL', 'CONFIDENTIAL', 'RESTRICTED'],
      tenantEligibility: 'ALL',
      pricing: {
        version: 'v1.0.0-synthetic',
        effectiveDate: '2026-11-18',
        currency: 'USD',
        source: 'Synthetic Test Registry',
        retrievalDate: '2026-11-18',
        reviewer: 'QA Automation Lead',
        inputCostPerMillionTokens: 0.0,
        outputCostPerMillionTokens: 0.0,
      },
      isVerified: true,
    });

    // 2. Gemini 3.1 Pro Preview (Complex Reasoning & Auditor Personas)
    // Mode P default: PENDING_APPROVAL
    this.registerModel({
      providerId: 'google-gemini',
      modelId: 'gemini-3.1-pro-preview',
      displayName: 'Google Gemini 3.1 Pro Preview',
      supportedOperations: ['chat', 'structured_output', 'streaming'],
      contextWindowLimit: 1048576, // 1M tokens
      maxOutputTokens: 8192,
      status: 'PENDING_APPROVAL',
      approvedClassifications: ['PUBLIC', 'INTERNAL'],
      tenantEligibility: 'ALL',
      pricing: {
        version: 'v2026.11-official',
        effectiveDate: '2026-11-18',
        currency: 'USD',
        source: 'Google Gemini Developer API Official Documentation',
        retrievalDate: '2026-11-18',
        reviewer: 'Chief AI Architect',
        inputCostPerMillionTokens: 1.25,
        outputCostPerMillionTokens: 5.00,
        cachedInputCostPerMillionTokens: 0.3125,
        tierThresholdTokens: 128000,
      },
      isVerified: true,
    });

    // 3. Gemini 3.8 Flash (General GRC Analytics & Synthesis)
    this.registerModel({
      providerId: 'google-gemini',
      modelId: 'gemini-3.8-flash',
      displayName: 'Google Gemini 3.8 Flash',
      supportedOperations: ['chat', 'structured_output', 'streaming'],
      contextWindowLimit: 1048576,
      maxOutputTokens: 8192,
      status: 'PENDING_APPROVAL',
      approvedClassifications: ['PUBLIC', 'INTERNAL'],
      tenantEligibility: 'ALL',
      pricing: {
        version: 'v2026.11-official',
        effectiveDate: '2026-11-18',
        currency: 'USD',
        source: 'Google Gemini Developer API Official Documentation',
        retrievalDate: '2026-11-18',
        reviewer: 'Chief AI Architect',
        inputCostPerMillionTokens: 0.15,
        outputCostPerMillionTokens: 0.60,
        cachedInputCostPerMillionTokens: 0.0375,
        tierThresholdTokens: 128000,
      },
      isVerified: true,
    });

    // 4. Gemini 3.1 Flash Lite (Fast Procedural Lookups)
    this.registerModel({
      providerId: 'google-gemini',
      modelId: 'gemini-3.1-flash-lite',
      displayName: 'Google Gemini 3.1 Flash Lite',
      supportedOperations: ['chat', 'structured_output', 'streaming'],
      contextWindowLimit: 1048576,
      maxOutputTokens: 8192,
      status: 'PENDING_APPROVAL',
      approvedClassifications: ['PUBLIC', 'INTERNAL'],
      tenantEligibility: 'ALL',
      pricing: {
        version: 'v2026.11-official',
        effectiveDate: '2026-11-18',
        currency: 'USD',
        source: 'Google Gemini Developer API Official Documentation',
        retrievalDate: '2026-11-18',
        reviewer: 'Chief AI Architect',
        inputCostPerMillionTokens: 0.075,
        outputCostPerMillionTokens: 0.30,
        cachedInputCostPerMillionTokens: 0.01875,
      },
      isVerified: true,
    });

    // 5. Gemini 3.5 Transcribe (Audio Transcription)
    this.registerModel({
      providerId: 'google-gemini',
      modelId: 'gemini-3.5-transcribe',
      displayName: 'Google Gemini 3.5 Transcribe',
      supportedOperations: ['audio_transcription'],
      contextWindowLimit: 128000,
      maxOutputTokens: 4096,
      status: 'PENDING_APPROVAL',
      approvedClassifications: ['PUBLIC', 'INTERNAL'],
      tenantEligibility: 'ALL',
      pricing: null, // Pricing unrepresented in official token tables (billed per audio minute)
      isVerified: false,
    });

    // 6. Gemini Text Embedding
    this.registerModel({
      providerId: 'google-gemini',
      modelId: 'text-embedding-004',
      displayName: 'Google Text Embedding 004',
      supportedOperations: ['embeddings'],
      contextWindowLimit: 2048,
      maxOutputTokens: 768,
      status: 'PENDING_APPROVAL',
      approvedClassifications: ['PUBLIC', 'INTERNAL'],
      tenantEligibility: 'ALL',
      pricing: {
        version: 'v2026.11-official',
        effectiveDate: '2026-11-18',
        currency: 'USD',
        source: 'Google Gemini Developer API Official Documentation',
        retrievalDate: '2026-11-18',
        reviewer: 'Chief AI Architect',
        inputCostPerMillionTokens: 0.025,
        outputCostPerMillionTokens: 0.0,
      },
      isVerified: true,
    });
  }

  public registerModel(entry: ModelEntry): void {
    // Startup validation checks
    if (!entry.modelId || !entry.providerId || !entry.displayName) {
      throw new SkandaAIError(
        `Model registration failed: missing required identifiers for ${entry.modelId || 'unnamed'}`,
        'INVALID_REQUEST'
      );
    }
    if (entry.contextWindowLimit <= 0 || entry.maxOutputTokens <= 0) {
      throw new SkandaAIError(
        `Model registration failed: context limits must be strictly positive for ${entry.modelId}`,
        'INVALID_REQUEST'
      );
    }
    if (!Array.isArray(entry.supportedOperations) || entry.supportedOperations.length === 0) {
      throw new SkandaAIError(
        `Model registration failed: supportedOperations must not be empty for ${entry.modelId}`,
        'INVALID_REQUEST'
      );
    }

    this.models.set(entry.modelId, entry);
  }

  public getModel(modelId: string): ModelEntry | null {
    return this.models.get(modelId) || null;
  }

  public getAllModels(): ModelEntry[] {
    return Array.from(this.models.values());
  }

  public checkCapability(modelId: string, capability: ModelCapability): boolean {
    const model = this.getModel(modelId);
    if (!model) return false;
    return model.supportedOperations.includes(capability);
  }

  public calculateEstimatedCost(modelId: string, usage: TokenUsage): number | null {
    if (usage.isUnavailable) return null;

    const model = this.getModel(modelId);
    if (!model || !model.pricing) return null; // estimate unavailable, never guess

    const pricing = model.pricing;
    const inputCost = (usage.inputTokens / 1_000_000) * pricing.inputCostPerMillionTokens;
    const outputCost = (usage.outputTokens / 1_000_000) * pricing.outputCostPerMillionTokens;
    const cachedCost = usage.cachedTokens && pricing.cachedInputCostPerMillionTokens
      ? (usage.cachedTokens / 1_000_000) * pricing.cachedInputCostPerMillionTokens
      : 0;

    const total = inputCost + outputCost + cachedCost;
    return Math.round(total * 1_000_000) / 1_000_000;
  }
}
