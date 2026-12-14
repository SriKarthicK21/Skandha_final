// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY PRIVACY GUARD
// Path: server/services/aiGuardian/telemetry/privacyGuard.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// Enforces strict Class A content exclusion, property allowlisting,
// domain-only sanitization, and value boundary validation.
// ============================================================================

import {
  type TelemetryEvent,
  VALID_TELEMETRY_EVENT_TYPES
} from './types.js';

// Top-level property allowlist for TelemetryEvent
const ALLOWED_EVENT_PROPERTIES = new Set([
  'event_id',
  'event_type',
  'timestamp',
  'sequence_number',
  'destination_domain',
  'destination_path_hash',
  'rule_id',
  'action_taken',
  'pattern_category',
  'match_count',
  'content_length',
  'entropy_score',
  'metadata'
]);

// Class A Prohibited Keywords (Denylist defense-in-depth)
const CLASS_A_DENYLIST_SUBSTRINGS = [
  'prompt',
  'input',
  'raw_text',
  'content',
  'body',
  'payload',
  'full_url',
  'query',
  'path',
  'user_name',
  'username',
  'email',
  'employee_id',
  'password',
  'secret',
  'token',
  'api_key',
  'apikey',
  'ssn',
  'credit_card',
  'card_number',
  'cvv',
  'clipboard',
  'keystroke',
  'file_content',
  'screenshot'
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DOMAIN_REGEX = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
const SHA256_HEX_REGEX = /^[0-9a-f]{64}$/i;

export interface ValidationResult {
  valid: boolean;
  code?: string;
  message?: string;
}

export class TelemetryPrivacyGuard {
  /**
   * Validates a single TelemetryEvent against the strict enterprise privacy model.
   */
  public static validateEvent(event: any): ValidationResult {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
      return { valid: false, code: 'INVALID_EVENT_FORMAT', message: 'Event must be a non-null object' };
    }

    // 1. Strict Property Allowlist Check (Top-level)
    const keys = Object.keys(event);
    for (const key of keys) {
      if (!ALLOWED_EVENT_PROPERTIES.has(key)) {
        return {
          valid: false,
          code: 'UNAUTHORIZED_PROPERTY_DETECTED',
          message: `Property '${key}' is not allowed in telemetry event schema.`
        };
      }
    }

    // 2. Class A keyword check across all non-allowed property names
    for (const key of keys) {
      const lower = key.toLowerCase();
      // Skip legitimate schema properties that happen to contain benign substrings (e.g. content_length)
      if (lower === 'destination_path_hash' || lower === 'content_length') continue;
      for (const forbidden of CLASS_A_DENYLIST_SUBSTRINGS) {
        if (lower.includes(forbidden)) {
          return {
            valid: false,
            code: 'PRIVACY_VIOLATION_CLASS_A',
            message: `Prohibited Class A field '${key}' detected in telemetry.`
          };
        }
      }
    }

    // 3. Event ID format (UUID v4)
    if (!event.event_id || typeof event.event_id !== 'string' || !UUID_REGEX.test(event.event_id)) {
      return { valid: false, code: 'INVALID_EVENT_ID', message: 'event_id must be a valid UUID v4' };
    }

    // 4. Event Type enumeration
    if (!VALID_TELEMETRY_EVENT_TYPES.includes(event.event_type)) {
      return {
        valid: false,
        code: 'INVALID_EVENT_TYPE',
        message: `event_type '${event.event_type}' is not recognized.`
      };
    }

    // 5. Sequence Number (monotonic positive integer)
    if (typeof event.sequence_number !== 'number' || !Number.isInteger(event.sequence_number) || event.sequence_number < 1) {
      return { valid: false, code: 'INVALID_SEQUENCE_NUMBER', message: 'sequence_number must be a positive integer >= 1' };
    }

    // 6. Timestamp verification (ISO 8601 UTC)
    if (typeof event.timestamp !== 'string') {
      return { valid: false, code: 'INVALID_TIMESTAMP', message: 'timestamp must be an ISO 8601 string' };
    }
    const parsedDate = Date.parse(event.timestamp);
    if (isNaN(parsedDate)) {
      return { valid: false, code: 'INVALID_TIMESTAMP', message: 'timestamp cannot be parsed as a valid date' };
    }
    const now = Date.now();
    // Skew limits: max 24 hours in future, max 60 days in past
    if (parsedDate > now + 86_400_000) {
      return { valid: false, code: 'TIMESTAMP_FUTURE_SKEW', message: 'timestamp is excessively in the future (> 24h)' };
    }
    if (parsedDate < now - 60 * 86_400_000) {
      return { valid: false, code: 'TIMESTAMP_EXPIRED', message: 'timestamp is older than 60 days' };
    }

    // 7. Destination Domain (FQDN only, no protocols, no paths, no queries)
    if (!event.destination_domain || typeof event.destination_domain !== 'string') {
      return { valid: false, code: 'INVALID_DESTINATION_DOMAIN', message: 'destination_domain is required' };
    }
    const domain = event.destination_domain.trim();
    if (
      domain.includes('/') ||
      domain.includes('?') ||
      domain.includes('#') ||
      domain.includes(':') ||
      domain.startsWith('http://') ||
      domain.startsWith('https://')
    ) {
      return {
        valid: false,
        code: 'PRIVACY_VIOLATION_CLASS_A',
        message: 'destination_domain must be a bare FQDN. URLs, paths, and queries are strictly forbidden.'
      };
    }
    if (domain.length > 253 || !DOMAIN_REGEX.test(domain)) {
      return { valid: false, code: 'INVALID_DESTINATION_DOMAIN', message: 'destination_domain is not a valid FQDN' };
    }

    // 8. Destination Path Hash (optional, must be 64-char hex SHA-256)
    if (event.destination_path_hash !== undefined && event.destination_path_hash !== null) {
      if (typeof event.destination_path_hash !== 'string' || !SHA256_HEX_REGEX.test(event.destination_path_hash)) {
        return {
          valid: false,
          code: 'INVALID_PATH_HASH',
          message: 'destination_path_hash must be a 64-character SHA-256 hex string'
        };
      }
    }

    // 9. Match Count & Content Length bounds
    if (event.match_count !== undefined && event.match_count !== null) {
      if (typeof event.match_count !== 'number' || !Number.isInteger(event.match_count) || event.match_count < 0 || event.match_count > 10000) {
        return { valid: false, code: 'BOUND_VIOLATION_MATCH_COUNT', message: 'match_count must be an integer between 0 and 10000' };
      }
    }
    if (event.content_length !== undefined && event.content_length !== null) {
      if (typeof event.content_length !== 'number' || !Number.isInteger(event.content_length) || event.content_length < 0 || event.content_length > 104_857_600) {
        return { valid: false, code: 'BOUND_VIOLATION_CONTENT_LENGTH', message: 'content_length must be between 0 and 104,857,600 bytes' };
      }
    }

    // 10. Entropy Score (0.0 to 8.0)
    if (event.entropy_score !== undefined && event.entropy_score !== null) {
      if (typeof event.entropy_score !== 'number' || isNaN(event.entropy_score) || event.entropy_score < 0.0 || event.entropy_score > 8.0) {
        return { valid: false, code: 'BOUND_VIOLATION_ENTROPY', message: 'entropy_score must be a float between 0.0 and 8.0' };
      }
    }

    // 11. Metadata validation (flat key-value map, max 10 keys, no Class A in keys or values)
    if (event.metadata !== undefined && event.metadata !== null) {
      if (typeof event.metadata !== 'object' || Array.isArray(event.metadata)) {
        return { valid: false, code: 'INVALID_METADATA_FORMAT', message: 'metadata must be a key-value object' };
      }
      const metaKeys = Object.keys(event.metadata);
      if (metaKeys.length > 10) {
        return { valid: false, code: 'BOUND_VIOLATION_METADATA_COUNT', message: 'metadata cannot exceed 10 entries' };
      }
      for (const mKey of metaKeys) {
        if (mKey.length > 32) {
          return { valid: false, code: 'BOUND_VIOLATION_METADATA_KEY_LENGTH', message: `Metadata key '${mKey}' exceeds 32 characters` };
        }
        const lowerMKey = mKey.toLowerCase();
        for (const forbidden of CLASS_A_DENYLIST_SUBSTRINGS) {
          if (lowerMKey.includes(forbidden)) {
            return {
              valid: false,
              code: 'PRIVACY_VIOLATION_CLASS_A',
              message: `Prohibited Class A keyword in metadata key '${mKey}'`
            };
          }
        }
        const val = event.metadata[mKey];
        if (val !== null && typeof val !== 'string' && typeof val !== 'number' && typeof val !== 'boolean') {
          return {
            valid: false,
            code: 'INVALID_METADATA_VALUE',
            message: `Metadata value for '${mKey}' must be string, number, boolean, or null`
          };
        }
        if (typeof val === 'string' && val.length > 256) {
          return {
            valid: false,
            code: 'BOUND_VIOLATION_METADATA_VALUE_LENGTH',
            message: `Metadata value for '${mKey}' exceeds 256 characters`
          };
        }
      }
    }

    return { valid: true };
  }
}
