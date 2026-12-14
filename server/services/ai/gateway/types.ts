/**
 * Skanda AI Gateway Core Types
 * Single Provider Abstraction, Immutable Context, and Standard Normalization Contracts
 */

export type DataClassification = 'PUBLIC' | 'INTERNAL' | 'CONFIDENTIAL' | 'RESTRICTED';

export interface RequestContext {
  readonly tenantId: string;
  readonly userId: string;
  readonly role: string;
  readonly permissions: readonly string[];
  readonly correlationId: string;
  readonly dataClassification?: DataClassification;
}

export type CompletionStatus =
  | 'COMPLETE'
  | 'TRUNCATED'
  | 'BLOCKED_BY_PROVIDER'
  | 'EMPTY'
  | 'MALFORMED'
  | 'FAILED';

export type ProviderSafetyStatus = 'SAFE' | 'BLOCKED_BY_SAFETY' | 'UNSPECIFIED';

export interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cachedTokens?: number;
  isEstimated: boolean;
  isUnavailable?: boolean;
}

export interface AIMessage {
  role: 'user' | 'model' | 'system';
  text: string;
}

export interface AIRequest {
  correlationId: string;
  modelId: string;
  prompt?: string;
  messages?: AIMessage[];
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
  schema?: Record<string, any>;
  timeoutMs?: number;
  abortSignal?: AbortSignal;
  delimiters?: { startTag: string; endTag: string };
}

export interface AIResponse {
  content: string;
  providerId: string;
  modelId: string;
  completionStatus: CompletionStatus;
  finishReason: string;
  usage: TokenUsage;
  durationMs: number;
  correlationId: string;
  safetyStatus: ProviderSafetyStatus;
  costEstimateUsd: number | null;
  simulated?: boolean;
  structuredOutput?: any;
}

export type ModelCapability =
  | 'chat'
  | 'structured_output'
  | 'streaming'
  | 'embeddings'
  | 'audio_transcription';

export type ModelStatus = 'AVAILABLE' | 'PENDING_APPROVAL' | 'DEPRECATED' | 'DISABLED';

export interface ModelPricing {
  version: string;
  effectiveDate: string;
  currency: 'USD';
  source: string;
  retrievalDate: string;
  reviewer: string;
  inputCostPerMillionTokens: number;
  outputCostPerMillionTokens: number;
  cachedInputCostPerMillionTokens?: number;
  tierThresholdTokens?: number;
}

export interface ModelEntry {
  providerId: string;
  modelId: string;
  displayName: string;
  supportedOperations: ModelCapability[];
  contextWindowLimit: number;
  maxOutputTokens: number;
  status: ModelStatus;
  approvedClassifications: DataClassification[];
  tenantEligibility: 'ALL' | string[];
  pricing: ModelPricing | null;
  isVerified: boolean;
}

export type ProviderStatus = 'HEALTHY' | 'DEGRADED' | 'UNAVAILABLE' | 'DISABLED' | 'PENDING_APPROVAL';

export interface ProviderHealthReport {
  providerId: string;
  status: ProviderStatus;
  checkedAt: string;
  mode: 'Mode P' | 'Mode A';
  details: string;
  metrics?: {
    errorRate: number;
    timeoutRate: number;
    rollingLatencyMs: number;
  };
}

/**
 * Standard Skanda AI Error Codes
 */
export type SkandaAIErrorCode =
  | 'AUTH_FAILED'
  | 'INVALID_KEY'
  | 'PERMISSION_DENIED'
  | 'MODEL_UNAVAILABLE'
  | 'MODEL_CAPABILITY_UNSUPPORTED'
  | 'RATE_LIMIT_EXCEEDED'
  | 'PROVIDER_QUOTA_EXHAUSTED'
  | 'QUOTA_EXCEEDED'
  | 'TIMEOUT'
  | 'NETWORK_FAILURE'
  | 'INVALID_REQUEST'
  | 'SAFETY_REFUSAL'
  | 'DATA_CLASSIFICATION_BLOCKED'
  | 'SENSITIVE_DATA_DETECTED'
  | 'AUDIT_WRITE_FAILED'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR';

export class SkandaAIError extends Error {
  public readonly code: SkandaAIErrorCode;
  public readonly isRetryable: boolean;
  public readonly httpStatus: number;
  public readonly correlationId?: string;
  public readonly retryAfterSeconds?: number;

  constructor(
    message: string,
    code: SkandaAIErrorCode,
    httpStatus: number = 500,
    isRetryable: boolean = false,
    correlationId?: string,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'SkandaAIError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.isRetryable = isRetryable;
    this.correlationId = correlationId;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
