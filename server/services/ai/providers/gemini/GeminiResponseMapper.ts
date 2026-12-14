import {
  AIRequest,
  AIResponse,
  CompletionStatus,
  ProviderSafetyStatus,
  TokenUsage,
  SkandaAIError,
} from '../../gateway/types.js';
import { GeminiTransportResponse } from './GeminiTransport.js';

export class GeminiResponseMapper {
  /**
   * Normalizes a provider transport response into the standard Skanda AIResponse.
   */
  public static mapResponse(
    transportRes: GeminiTransportResponse,
    req: AIRequest,
    durationMs: number
  ): AIResponse {
    // 1. Check prompt-level block
    if (transportRes.promptFeedback?.blockReason) {
      return {
        content: '',
        providerId: 'google-gemini',
        modelId: req.modelId,
        completionStatus: 'BLOCKED_BY_PROVIDER',
        finishReason: transportRes.promptFeedback.blockReason,
        usage: this.extractUsage(transportRes.usageMetadata),
        durationMs,
        correlationId: req.correlationId,
        safetyStatus: 'BLOCKED_BY_SAFETY',
        costEstimateUsd: null,
      };
    }

    const candidate = transportRes.candidates?.[0];

    // 2. Check empty candidates
    if (!candidate) {
      return {
        content: '',
        providerId: 'google-gemini',
        modelId: req.modelId,
        completionStatus: 'EMPTY',
        finishReason: 'NO_CANDIDATES',
        usage: this.extractUsage(transportRes.usageMetadata),
        durationMs,
        correlationId: req.correlationId,
        safetyStatus: 'UNSPECIFIED',
        costEstimateUsd: null,
      };
    }

    // 3. Check unexpected provider-native tool/function call part
    const parts = candidate.content?.parts || [];
    for (const part of parts) {
      if (part.functionCall) {
        // Native function calls are strictly disabled; receiving one is a malformed response
        return {
          content: '',
          providerId: 'google-gemini',
          modelId: req.modelId,
          completionStatus: 'MALFORMED',
          finishReason: 'UNEXPECTED_FUNCTION_CALL',
          usage: this.extractUsage(transportRes.usageMetadata),
          durationMs,
          correlationId: req.correlationId,
          safetyStatus: 'UNSPECIFIED',
          costEstimateUsd: null,
        };
      }
    }

    // 4. Map finish reason to CompletionStatus
    const finishReason = candidate.finishReason || 'STOP';
    let completionStatus: CompletionStatus = 'COMPLETE';
    let safetyStatus: ProviderSafetyStatus = 'SAFE';

    if (finishReason === 'SAFETY' || finishReason === 'BLOCKLIST' || finishReason === 'PROHIBITED_CONTENT' || finishReason === 'SPII') {
      completionStatus = 'BLOCKED_BY_PROVIDER';
      safetyStatus = 'BLOCKED_BY_SAFETY';
    } else if (finishReason === 'MAX_TOKENS') {
      completionStatus = 'TRUNCATED';
    } else if (finishReason === 'STOP') {
      completionStatus = 'COMPLETE';
    } else {
      completionStatus = 'FAILED';
    }

    const textContent = (parts.map(p => p.text || '').join('') || transportRes.text || '').trim();

    if (completionStatus === 'COMPLETE' && textContent.length === 0) {
      completionStatus = 'EMPTY';
    }

    // 5. Handle structured output validation
    let structuredOutput: any = undefined;
    if (req.schema && completionStatus === 'COMPLETE') {
      try {
        // Strip markdown code fences if model returned ```json ... ```
        const cleanJson = textContent.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
        structuredOutput = JSON.parse(cleanJson);
      } catch (jsonErr) {
        completionStatus = 'MALFORMED';
      }
    }

    const usage = this.extractUsage(transportRes.usageMetadata);

    return {
      content: textContent,
      providerId: 'google-gemini',
      modelId: req.modelId,
      completionStatus,
      finishReason,
      usage,
      durationMs,
      correlationId: req.correlationId,
      safetyStatus,
      costEstimateUsd: null, // Cost ledger attaches pricing estimate subsequently
      structuredOutput,
    };
  }

  /**
   * Extracts token usage. If provider omitted usageMetadata, marks it as unavailable
   * rather than fabricating numbers.
   */
  private static extractUsage(metadata?: GeminiTransportResponse['usageMetadata']): TokenUsage {
    if (!metadata) {
      return {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
        isEstimated: true,
        isUnavailable: true,
      };
    }

    const inputTokens = metadata.promptTokenCount ?? 0;
    const outputTokens = metadata.responseTokenCount ?? metadata.candidatesTokenCount ?? 0;
    const totalTokens = metadata.totalTokenCount ?? (inputTokens + outputTokens);
    const cachedTokens = metadata.cachedContentTokenCount ?? 0;

    return {
      inputTokens,
      outputTokens,
      totalTokens,
      cachedTokens: cachedTokens > 0 ? cachedTokens : undefined,
      isEstimated: false,
      isUnavailable: false,
    };
  }
}
