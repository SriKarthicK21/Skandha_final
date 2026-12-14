import { AIRequest, AIResponse, RequestContext, ProviderHealthReport, ProviderStatus } from '../gateway/types.js';

export interface AIProvider {
  readonly providerId: string;
  readonly status: ProviderStatus;

  /**
   * Generates completion for an AI request within the verified server-side RequestContext.
   */
  generate(req: AIRequest, ctx: RequestContext): Promise<AIResponse>;

  /**
   * Performs non-intrusive health inspection without transmitting customer content.
   */
  checkHealth(): Promise<ProviderHealthReport>;
}
