/**
 * RedactionScrubber
 * Log and error redaction layer that scrubs registered secret values,
 * token patterns, and provider request headers from strings, log objects, and error stacks.
 */
export class RedactionScrubber {
  private static registeredSecrets: Set<string> = new Set();

  private static keyPatterns: RegExp[] = [
    /AIza[0-9A-Za-z-_]{35}/g,
    /sk_live_[0-9a-zA-Z]{24,}/g,
    /sk_test_[0-9a-zA-Z]{24,}/g,
    /bearer\s+[a-zA-Z0-9_\-\.]{20,}/gi,
    /key=[a-zA-Z0-9_\-]{20,}/gi,
    /api[-_]?key\s*[:=]\s*["']?[a-zA-Z0-9_\-]{20,}["']?/gi
  ];

  /**
   * Register a secret value string to be scrubbed anywhere it appears.
   * Only strings of length >= 6 are registered to prevent accidental short string masking.
   */
  public static registerSecret(secret: string): void {
    if (secret && typeof secret === 'string' && secret.trim().length >= 6) {
      this.registeredSecrets.add(secret.trim());
    }
  }

  /**
   * Clear all registered secrets (useful in test cleanup).
   */
  public static clearRegisteredSecrets(): void {
    this.registeredSecrets.clear();
  }

  /**
   * Scrubs a string of all registered secrets and key patterns.
   */
  public static scrubString(input: string): string {
    if (!input || typeof input !== 'string') return input;

    let scrubbed = input;

    // 1. Scrub registered secrets
    for (const secret of Array.from(this.registeredSecrets)) {
      if (scrubbed.includes(secret)) {
        scrubbed = scrubbed.split(secret).join('[REDACTED_API_KEY]');
      }
    }

    // 2. Scrub pattern regexes
    for (const pattern of this.keyPatterns) {
      scrubbed = scrubbed.replace(pattern, '[REDACTED_KEY_PATTERN]');
    }

    return scrubbed;
  }

  /**
   * Recursively scrubs an object, discarding raw provider headers and bodies.
   */
  public static scrubObject<T>(obj: T): T {
    if (obj === null || obj === undefined) return obj;

    if (typeof obj === 'string') {
      return this.scrubString(obj) as unknown as T;
    }

    if (typeof obj !== 'object') {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.scrubObject(item)) as unknown as T;
    }

    if (obj instanceof Error) {
      const scrubbedError = new Error(this.scrubString(obj.message));
      scrubbedError.name = obj.name;
      if (obj.stack) {
        scrubbedError.stack = this.scrubString(obj.stack);
      }
      return scrubbedError as unknown as T;
    }

    const scrubbedObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase();
      // Drop sensitive headers and raw bodies outright
      if (
        lowerKey === 'authorization' ||
        lowerKey === 'x-goog-api-key' ||
        lowerKey === 'x-api-key' ||
        lowerKey === 'apikey' ||
        lowerKey === 'password' ||
        lowerKey === 'client_secret'
      ) {
        scrubbedObj[key] = '[REDACTED_HEADER]';
      } else if (lowerKey === 'rawbody' || lowerKey === 'rawrequest' || lowerKey === 'rawresponse') {
        scrubbedObj[key] = '[REDACTED_RAW_PAYLOAD]';
      } else {
        scrubbedObj[key] = this.scrubObject(value);
      }
    }

    return scrubbedObj as T;
  }
}
