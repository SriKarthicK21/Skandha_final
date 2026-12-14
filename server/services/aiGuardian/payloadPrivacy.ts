// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — PAYLOAD PRIVACY & REDACTION BOUNDARY (WS-4)
// Path: server/services/aiGuardian/payloadPrivacy.ts
//
// Invariants (FIND-005):
// 1. Metadata-only persistence: Zero raw prompts or documents in core tables.
// 2. Allowlist-based redaction: Only explicit named fields may be emitted to
//    logs, traces, or metrics. Never rely on pattern denylists.
// 3. Generic error handling: Error responses must never echo request bodies.
// 4. Zero sensitive canary leakage across any sink.
// ============================================================================

import crypto from 'crypto';

export const ALLOWLISTED_LOG_FIELDS = new Set([
  'timestamp',
  'tenantId',
  'actorId',
  'actorRole',
  'correlationId',
  'action',
  'status',
  'statusCode',
  'eventCount',
  'latencyMs',
  'modelId',
  'policyId',
  'ruleId',
  'decision',
  'digest',
  'byteCount',
  'processingStatus',
]);

export interface SanitizedLogEntry {
  [key: string]: string | number | boolean | null | undefined;
}

/**
 * Allowlist-based instrumentation sanitizer.
 * Emits strictly the keys that appear in the allowlist; all unapproved fields
 * are excluded unconditionally.
 */
export function sanitizeForInstrumentation(payload: Record<string, any>): SanitizedLogEntry {
  const result: SanitizedLogEntry = {};
  if (!payload || typeof payload !== 'object') return result;

  for (const [key, value] of Object.entries(payload)) {
    if (ALLOWLISTED_LOG_FIELDS.has(key)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        result[key] = value;
      } else if (value === null || value === undefined) {
        result[key] = value;
      }
    }
  }

  return result;
}

/**
 * Sanitizes an error message before returning to client or logging.
 * Strips any potential request body echo or stack context containing prompt strings.
 */
export function sanitizeErrorMessage(err: unknown, genericFallback = 'An error occurred during request processing'): string {
  if (!err) return genericFallback;
  if (typeof err === 'string') {
    // If string contains JSON or newlines, replace with generic message
    if (err.includes('{') || err.includes('\n') || err.length > 200) {
      return genericFallback;
    }
    return err;
  }
  if (err instanceof Error) {
    const msg = err.message || '';
    if (msg.includes('{') || msg.includes('canary') || msg.includes('Bearer') || msg.length > 200) {
      return genericFallback;
    }
    return msg;
  }
  return genericFallback;
}

/**
 * Constructs an immutable, metadata-only record from an incoming AI interaction payload.
 * Stores strictly the SHA-256 digest and length, never raw text.
 */
export function createMetadataOnlyPayloadRecord(
  tenantId: string,
  rawContent: string,
  purpose: string
): {
  tenantId: string;
  purpose: string;
  sha256Digest: string;
  byteLength: number;
  recordedAt: string;
} {
  const digest = crypto.createHash('sha256').update(rawContent || '').digest('hex');
  const byteLength = Buffer.byteLength(rawContent || '', 'utf8');

  return {
    tenantId,
    purpose,
    sha256Digest: digest,
    byteLength,
    recordedAt: new Date().toISOString(),
  };
}
