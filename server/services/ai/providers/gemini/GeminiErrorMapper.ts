import { SkandaAIError, SkandaAIErrorCode } from '../../gateway/types.js';
import { RedactionScrubber } from '../../secrets/RedactionScrubber.js';

interface ErrorMappingEntry {
  code: SkandaAIErrorCode;
  httpStatus: number;
  isRetryable: boolean;
}

export class GeminiErrorMapper {
  private static readonly CIRCUIT_BREAKER_THRESHOLD = 5;
  private static readonly CIRCUIT_BREAKER_RESET_MS = 30_000;
  private static consecutiveFailures: number = 0;
  private static circuitBreakerTrippedUntil: number = 0;

  /**
   * Maps any error or rejection from the Gemini transport into a typed SkandaAIError.
   * Scrubs raw error payloads to prevent credential/payload leakage.
   */
  public static mapError(err: any, correlationId?: string): SkandaAIError {
    if (err instanceof SkandaAIError) {
      return err;
    }

    const scrubbedErr = RedactionScrubber.scrubObject(err);
    const message = RedactionScrubber.scrubString(scrubbedErr?.message || String(scrubbedErr || 'Unknown error'));
    const status = Number(scrubbedErr?.status || scrubbedErr?.code || scrubbedErr?.statusCode || 0);

    // 1. Check Circuit Breaker
    if (Date.now() < this.circuitBreakerTrippedUntil) {
      return new SkandaAIError(
        'Gemini provider circuit breaker active due to consecutive upstream failures',
        'MODEL_UNAVAILABLE',
        503,
        false,
        correlationId
      );
    }

    // 2. Check Abort / Timeout
    if (scrubbedErr?.name === 'AbortError' || message.toLowerCase().includes('timeout') || status === 504) {
      this.recordFailure();
      return new SkandaAIError('Gemini transport request timed out', 'TIMEOUT', 504, true, correlationId);
    }

    // 3. Status-based & string-based mapping table
    const mapped = this.resolveErrorMapping(status, message);

    if (mapped.isRetryable) {
      this.recordFailure();
    }

    return new SkandaAIError(
      message,
      mapped.code,
      mapped.httpStatus,
      mapped.isRetryable,
      correlationId,
      this.extractRetryAfter(scrubbedErr)
    );
  }

  private static resolveErrorMapping(status: number, message: string): ErrorMappingEntry {
    const msg = message.toLowerCase();

    // 401 / 403 Authentication & Authorization
    if (status === 401 || msg.includes('unauthenticated') || msg.includes('api_key_invalid')) {
      return { code: 'INVALID_KEY', httpStatus: 401, isRetryable: false };
    }
    if (status === 403 || msg.includes('permission_denied')) {
      return { code: 'PERMISSION_DENIED', httpStatus: 403, isRetryable: false };
    }

    // 404 Model Not Found
    if (status === 404 || msg.includes('not found') || msg.includes('is not supported')) {
      return { code: 'MODEL_UNAVAILABLE', httpStatus: 404, isRetryable: false };
    }

    // 429 Rate Limit vs Provider Quota
    if (status === 429 || msg.includes('resource_exhausted') || msg.includes('quota') || msg.includes('rate limit')) {
      if (msg.includes('quota')) {
        return { code: 'PROVIDER_QUOTA_EXHAUSTED', httpStatus: 429, isRetryable: true };
      }
      return { code: 'RATE_LIMIT_EXCEEDED', httpStatus: 429, isRetryable: true };
    }

    // 400 Bad Request / Schema Failure
    if (status === 400 || msg.includes('invalid argument') || msg.includes('bad request')) {
      return { code: 'INVALID_REQUEST', httpStatus: 400, isRetryable: false };
    }

    // Network Errors
    if (
      msg.includes('econnreset') ||
      msg.includes('enotfound') ||
      msg.includes('eai_again') ||
      msg.includes('fetch failed') ||
      msg.includes('network')
    ) {
      return { code: 'NETWORK_FAILURE', httpStatus: 502, isRetryable: true };
    }

    // 500 / 502 / 503 Server Errors
    if (status === 500 || status === 502 || status === 503 || msg.includes('internal error')) {
      return { code: 'SERVER_ERROR', httpStatus: 502, isRetryable: true };
    }

    // Default unknown
    return { code: 'UNKNOWN_ERROR', httpStatus: 500, isRetryable: false };
  }

  private static extractRetryAfter(err: any): number | undefined {
    const header = err?.response?.headers?.get?.('retry-after') || err?.headers?.['retry-after'];
    if (header) {
      const parsed = parseInt(header, 10);
      if (!isNaN(parsed) && parsed > 0) return parsed;
    }
    return undefined;
  }

  public static recordSuccess(): void {
    this.consecutiveFailures = 0;
  }

  public static recordFailure(): void {
    this.consecutiveFailures++;
    if (this.consecutiveFailures >= this.CIRCUIT_BREAKER_THRESHOLD) {
      this.circuitBreakerTrippedUntil = Date.now() + this.CIRCUIT_BREAKER_RESET_MS;
    }
  }

  public static resetCircuitBreaker(): void {
    this.consecutiveFailures = 0;
    this.circuitBreakerTrippedUntil = 0;
  }

  public static isCircuitBreakerOpen(): boolean {
    return Date.now() < this.circuitBreakerTrippedUntil;
  }

  /**
   * Executes an operation with bounded, jittered exponential backoff retries.
   * Enforces request deadline: aborts before starting any retry that cannot finish.
   */
  public static async executeWithRetries<T>(
    operation: (attempt: number) => Promise<T>,
    options: {
      maxAttempts?: number;
      initialDelayMs?: number;
      maxDelayMs?: number;
      deadlineTimestamp?: number;
      correlationId?: string;
    }
  ): Promise<T> {
    const maxAttempts = options.maxAttempts ?? 3;
    const initialDelay = options.initialDelayMs ?? 200;
    const maxDelay = options.maxDelayMs ?? 2000;
    const deadline = options.deadlineTimestamp ?? (Date.now() + 15_000);

    let lastError: SkandaAIError | null = null;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const result = await operation(attempt);
        this.recordSuccess();
        return result;
      } catch (err: any) {
        lastError = this.mapError(err, options.correlationId);

        if (!lastError.isRetryable || attempt >= maxAttempts) {
          throw lastError;
        }

        // Calculate exponential backoff with full jitter
        const baseDelay = Math.min(maxDelay, initialDelay * Math.pow(2, attempt - 1));
        const jitteredDelay = Math.floor(Math.random() * baseDelay);
        const delayMs = lastError.retryAfterSeconds ? lastError.retryAfterSeconds * 1000 : jitteredDelay;

        // Check if next retry will exceed deadline
        if (Date.now() + delayMs >= deadline) {
          throw new SkandaAIError(
            `Retry aborted: next attempt delay exceeds remaining request deadline`,
            'TIMEOUT',
            504,
            false,
            options.correlationId
          );
        }

        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    throw lastError || new SkandaAIError('Max retries exceeded', 'SERVER_ERROR', 500);
  }
}
