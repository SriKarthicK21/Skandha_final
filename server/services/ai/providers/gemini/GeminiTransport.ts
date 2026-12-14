import { GoogleGenAI, FinishReason, BlockedReason, ApiError } from '@google/genai';
import { SecretValue } from '../../secrets/SecretValue.js';

export interface GeminiTransportParams {
  model: string;
  contents: Array<{
    role: string;
    parts: Array<{ text: string }>;
  }>;
  config?: {
    systemInstruction?: string;
    temperature?: number;
    maxOutputTokens?: number;
    responseMimeType?: string;
    responseSchema?: Record<string, any>;
  };
  timeoutMs?: number;
  abortSignal?: AbortSignal;
}

export interface GeminiTransportCandidate {
  content?: {
    parts?: Array<{ text?: string; functionCall?: any }>;
  };
  finishReason?: string;
}

export interface GeminiTransportResponse {
  text?: string;
  candidates?: GeminiTransportCandidate[];
  usageMetadata?: {
    promptTokenCount?: number;
    responseTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
    cachedContentTokenCount?: number;
    thoughtsTokenCount?: number;
  };
  promptFeedback?: {
    blockReason?: string;
  };
}

export interface IGeminiTransport {
  generateContent(params: GeminiTransportParams): Promise<GeminiTransportResponse>;
  countTokens(params: { model: string; contents: any }): Promise<number>;
  getInvocationCount(): number;
}

/**
 * DefaultGeminiTransport
 * Production transport seam connecting directly to @google/genai SDK.
 * Native tools, search grounding, and code execution are strictly disabled.
 */
export class DefaultGeminiTransport implements IGeminiTransport {
  private client: GoogleGenAI;
  private invocationCount: number = 0;

  constructor(apiKey: SecretValue, endpointAllowlist?: string[]) {
    // Only authorized transport seam may call exposeSecret()
    const rawKey = apiKey.exposeSecret();

    this.client = new GoogleGenAI({
      apiKey: rawKey,
      httpOptions: {
        headers: {
          'User-Agent': 'skanda-enterprise-ai-gateway/v2',
        },
      },
    });
  }

  public async generateContent(params: GeminiTransportParams): Promise<GeminiTransportResponse> {
    this.invocationCount++;

    // Strict provider-native feature lockout: tools, function calling, code execution,
    // search grounding and URL context are explicitly excluded.
    const requestConfig: Record<string, any> = {
      systemInstruction: params.config?.systemInstruction,
      temperature: params.config?.temperature,
      maxOutputTokens: params.config?.maxOutputTokens,
    };

    if (params.config?.responseMimeType) {
      requestConfig.responseMimeType = params.config.responseMimeType;
    }
    if (params.config?.responseSchema) {
      requestConfig.responseSchema = params.config.responseSchema;
    }

    const response = await this.client.models.generateContent({
      model: params.model,
      contents: params.contents,
      config: requestConfig,
    });

    return {
      text: response.text,
      candidates: response.candidates as GeminiTransportCandidate[],
      usageMetadata: response.usageMetadata as any,
      promptFeedback: (response as any).promptFeedback,
    };
  }

  public async countTokens(params: { model: string; contents: any }): Promise<number> {
    this.invocationCount++;
    const res = await this.client.models.countTokens({
      model: params.model,
      contents: params.contents,
    });
    return res.totalTokens || 0;
  }

  public getInvocationCount(): number {
    return this.invocationCount;
  }
}

/**
 * MockGeminiTransport
 * Test spy and mock transport seam for 100% deterministic, offline verification.
 * Does not instantiate GoogleGenAI and makes zero network calls.
 */
export class MockGeminiTransport implements IGeminiTransport {
  private invocationCount: number = 0;
  private calls: GeminiTransportParams[] = [];
  private cannedResponse: GeminiTransportResponse | null = null;
  private cannedError: Error | null = null;

  public setCannedResponse(res: GeminiTransportResponse): void {
    this.cannedResponse = res;
    this.cannedError = null;
  }

  public setCannedError(err: Error): void {
    this.cannedError = err;
    this.cannedResponse = null;
  }

  public async generateContent(params: GeminiTransportParams): Promise<GeminiTransportResponse> {
    this.invocationCount++;
    this.calls.push(params);

    if (params.abortSignal?.aborted) {
      const abortErr = new Error('The operation was aborted');
      abortErr.name = 'AbortError';
      throw abortErr;
    }

    if (this.cannedError) {
      throw this.cannedError;
    }

    if (this.cannedResponse) {
      return this.cannedResponse;
    }

    // Default simulated SDK response shape
    return {
      text: `[SIMULATED_GEMINI_OUTPUT] Model: ${params.model}. Processed ${params.contents.length} messages.`,
      candidates: [
        {
          content: {
            parts: [{ text: `[SIMULATED_GEMINI_OUTPUT] Model: ${params.model}.` }],
          },
          finishReason: FinishReason.STOP,
        },
      ],
      usageMetadata: {
        promptTokenCount: 15,
        responseTokenCount: 10,
        totalTokenCount: 25,
      },
    };
  }

  public async countTokens(params: { model: string; contents: any }): Promise<number> {
    this.invocationCount++;
    return 25;
  }

  public getInvocationCount(): number {
    return this.invocationCount;
  }

  public getCalls(): GeminiTransportParams[] {
    return [...this.calls];
  }

  public reset(): void {
    this.invocationCount = 0;
    this.calls = [];
    this.cannedResponse = null;
    this.cannedError = null;
  }
}
