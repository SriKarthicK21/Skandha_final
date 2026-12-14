import * as util from 'util';

/**
 * SecretValue
 * Wraps a sensitive string (such as an API key or bearer token)
 * so that it is auto-redacted in all inspection, stringification,
 * and JSON serialization contexts.
 *
 * Only designated transport seams may invoke `exposeSecret()`.
 */
export class SecretValue {
  private readonly value: string;
  private readonly version: string;

  constructor(value: string, version: string = 'v1') {
    if (!value || typeof value !== 'string') {
      throw new Error('SecretValue cannot be constructed with an empty or non-string value');
    }
    this.value = value;
    this.version = version;
  }

  /**
   * Expose the raw secret value strictly for authorized transport seams.
   * Never log, stringify, or serialize the output of this method.
   */
  public exposeSecret(): string {
    return this.value;
  }

  /**
   * Returns the secret version metadata.
   */
  public getVersion(): string {
    return this.version;
  }

  /**
   * Safe string representation: returns redaction token.
   */
  public toString(): string {
    return '[REDACTED_SECRET]';
  }

  /**
   * Safe JSON serialization: returns redaction token.
   */
  public toJSON(): string {
    return '[REDACTED_SECRET]';
  }

  /**
   * Custom inspect hook for Node.js console.log and util.inspect.
   */
  [util.inspect.custom](): string {
    return '[REDACTED_SECRET]';
  }

  /**
   * ValueOf hook to prevent accidental primitive coercion.
   */
  public valueOf(): string {
    return '[REDACTED_SECRET]';
  }
}
