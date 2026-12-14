import { AIRequest, RequestContext, SkandaAIError } from '../../gateway/types.js';
import { GeminiTransportParams } from './GeminiTransport.js';

export class GeminiRequestMapper {
  private static readonly MAX_REQUEST_CHAR_LIMIT = 500_000;

  /**
   * Maps an internal Skanda AIRequest to the provider transport parameters.
   */
  public static mapRequest(req: AIRequest, ctx: RequestContext): GeminiTransportParams {
    if (!req.modelId) {
      throw new SkandaAIError('Missing required modelId in AIRequest', 'INVALID_REQUEST', 400);
    }

    const contents: Array<{ role: string; parts: Array<{ text: string }> }> = [];

    // 1. Process messages array if present
    if (req.messages && req.messages.length > 0) {
      for (const msg of req.messages) {
        if (!msg.text || typeof msg.text !== 'string') continue;
        contents.push({
          role: msg.role === 'model' ? 'model' : 'user',
          parts: [{ text: msg.text }],
        });
      }
    } else if (req.prompt) {
      // 2. Wrap single prompt with delimiters if provided
      let promptText = req.prompt;
      if (req.delimiters) {
        promptText = `${req.delimiters.startTag}\n${promptText}\n${req.delimiters.endTag}`;
      }
      contents.push({
        role: 'user',
        parts: [{ text: promptText }],
      });
    } else {
      throw new SkandaAIError(
        'AIRequest must contain either a prompt or non-empty messages array',
        'INVALID_REQUEST',
        400
      );
    }

    // Total size check
    let totalChars = 0;
    for (const c of contents) {
      for (const p of c.parts) {
        totalChars += p.text.length;
      }
    }
    if (req.systemInstruction) {
      totalChars += req.systemInstruction.length;
    }

    if (totalChars > this.MAX_REQUEST_CHAR_LIMIT) {
      throw new SkandaAIError(
        `Request payload size (${totalChars} chars) exceeds hard limit of ${this.MAX_REQUEST_CHAR_LIMIT}`,
        'INVALID_REQUEST',
        400
      );
    }

    // Generation configuration: low temperature for deterministic factual GRC flows
    const config: Record<string, any> = {
      systemInstruction: req.systemInstruction || undefined,
      temperature: typeof req.temperature === 'number' ? req.temperature : 0.2,
      maxOutputTokens: req.maxTokens || undefined,
    };

    if (req.schema) {
      config.responseMimeType = 'application/json';
      config.responseSchema = this.mapSchema(req.schema);
    }

    const params: GeminiTransportParams = {
      model: req.modelId,
      contents,
      config,
      timeoutMs: req.timeoutMs,
      abortSignal: req.abortSignal,
    };

    return params;
  }

  /**
   * Validates JSON schema constraints. Drops unsupported or illegal constructs.
   */
  private static mapSchema(schema: Record<string, any>): Record<string, any> {
    if (!schema || typeof schema !== 'object') {
      throw new SkandaAIError('Structured output schema must be a valid JSON Schema object', 'INVALID_REQUEST', 400);
    }

    // Deep copy and validate
    const mapped = JSON.parse(JSON.stringify(schema));
    if (mapped.$schema) delete mapped.$schema; // unsupported keyword
    return mapped;
  }

  /**
   * Assert that canary tokens (tenant ID, user ID, internal secrets) are never present in the payload.
   */
  public static assertNoCanaryLeakage(params: GeminiTransportParams, canaryTokens: string[]): void {
    const serialized = JSON.stringify(params);
    for (const token of canaryTokens) {
      if (token && token.trim().length >= 4 && serialized.includes(token)) {
        throw new SkandaAIError(
          `Canary leakage detected: outbound payload contains restricted identifier`,
          'DATA_CLASSIFICATION_BLOCKED',
          403
        );
      }
    }
  }
}
