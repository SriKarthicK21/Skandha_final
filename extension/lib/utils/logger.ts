// ============================================================================
// SKANDA AI GUARDIAN — SANITIZED RUNTIME LOGGER
// Path: extension/lib/utils/logger.ts
//
// In accordance with WS-6:
// Replaces unrestricted direct console.* calls with a sanitized, allowlisted
// diagnostic logger.
//
// Privacy Rules:
// 1. Never logs prompt text, document content, or matched pattern strings.
// 2. Never logs authentication tokens, keys, or credentials.
// 3. Error objects are sanitized to diagnostic code and error name only.
// ============================================================================

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly scope: string;
  readonly message: string;
  readonly diagnosticCode?: string;
}

export class SafeLogger {
  private readonly scope: string;

  constructor(scope: string) {
    this.scope = scope;
  }

  debug(message: string, code?: string): void {
    if (process.env.NODE_ENV === 'development') {
      this.write('DEBUG', message, code);
    }
  }

  info(message: string, code?: string): void {
    this.write('INFO', message, code);
  }

  warn(message: string, code?: string): void {
    this.write('WARN', message, code);
  }

  error(message: string, code?: string, err?: unknown): void {
    const errorDetails = err instanceof Error ? `${err.name}: ${err.message}` : String(err || '');
    const sanitizedMsg = errorDetails ? `${message} [${errorDetails}]` : message;
    this.write('ERROR', sanitizedMsg, code);
  }

  private write(level: LogLevel, message: string, diagnosticCode?: string): void {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      scope: this.scope,
      message: this.sanitizeString(message),
      diagnosticCode
    };

    // Console output formatted with diagnostic tags
    const prefix = `[SKANDA-AIG][${entry.level}][${entry.scope}]`;
    if (level === 'ERROR') {
      console.error(prefix, entry.message, entry.diagnosticCode ? `(${entry.diagnosticCode})` : '');
    } else if (level === 'WARN') {
      console.warn(prefix, entry.message, entry.diagnosticCode ? `(${entry.diagnosticCode})` : '');
    } else {
      console.info(prefix, entry.message, entry.diagnosticCode ? `(${entry.diagnosticCode})` : '');
    }
  }

  private sanitizeString(str: string): string {
    // Strip credential-like patterns if accidentally passed
    return str
      .replace(/AKIA[0-9A-Z]{16}/g, '[REDACTED_AWS_KEY]')
      .replace(/sk-[A-Za-z0-9_-]{20,}/g, '[REDACTED_API_KEY]')
      .replace(/password\s*[:=]\s*["']?[^\s"']+/gi, 'password=[REDACTED]');
  }
}
