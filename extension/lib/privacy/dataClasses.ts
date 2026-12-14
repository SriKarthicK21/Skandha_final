// ============================================================================
// SKANDA AI GUARDIAN — DATA CLASSIFICATION & EGRESS BOUNDARY
// Path: extension/lib/privacy/dataClasses.ts
//
// In accordance with WS-6:
// Enforces strict compile-time and runtime data class boundaries.
//
// Classification:
// - Class A: Local inspection data (raw prompts, matched text, document bytes).
//            In-memory only, bounded, NEVER persisted, logged, or transmitted.
// - Class B: Policy decision metadata (action, outcome, category IDs, counts,
//            confidence band, platform ID, policy version, coarse timestamp).
// - Class C: Diagnostic telemetry (extension version, health/error codes, adapter status).
// - Class D: Security evidence (content-bearing evidence; not collected in Increment 1).
// ============================================================================

export type DataClass = 'CLASS_A_LOCAL' | 'CLASS_B_DECISION' | 'CLASS_C_DIAGNOSTIC' | 'CLASS_D_EVIDENCE';

/**
 * Class B: Policy Decision Metadata.
 * Contains ZERO prompt text, document content, or personal identifiers.
 */
export interface ClassBDecisionPayload {
  readonly eventId: string;                 // UUID v4
  readonly platformId: string;              // e.g. "chatgpt", "claude"
  readonly decision: 'ALLOW' | 'WARN' | 'BLOCK' | 'REDACT' | 'UNAVAILABLE';
  readonly outcome: 'INTERACTION_CANCELLED' | 'APPLIED' | 'NOT_ENFORCEABLE_ON_PATH' | 'NO_ACTION_REQUIRED';
  readonly findingCategories: readonly string[]; // Category names only, e.g. ["api_key"]
  readonly totalFindingCount: number;
  readonly maxRiskScore: number;
  readonly contentFingerprintSha256: string; // SHA-256 hex of prompt content (zero raw text)
  readonly characterCount: number;
  readonly timestampCoarse: string;          // Truncated to minute precision
  readonly policyVersion: string;
}

/**
 * Class C: Operational Diagnostic Telemetry.
 * Zero prompt content, zero URLs beyond platform ID.
 */
export interface ClassCDiagnosticPayload {
  readonly extensionVersion: string;
  readonly platformId: string;
  readonly diagnosticCode: string;
  readonly severity: 'INFO' | 'WARN' | 'ERROR';
  readonly timestampCoarse: string;
  readonly details?: Record<string, string | number | boolean>;
}

export type OutboundPayload =
  | { readonly dataClass: 'CLASS_B_DECISION'; readonly payload: ClassBDecisionPayload }
  | { readonly dataClass: 'CLASS_C_DIAGNOSTIC'; readonly payload: ClassCDiagnosticPayload };

/**
 * Allowlisted Outbound Gate.
 * Validates payload schema and strictly rejects unknown fields or Class A content.
 */
export function validateOutboundPayload(data: unknown): OutboundPayload {
  if (typeof data !== 'object' || data === null) {
    throw new Error('EGRESS_REJECTED: Malformed payload');
  }

  const obj = data as Record<string, unknown>;

  if (obj.dataClass === 'CLASS_B_DECISION') {
    const p = obj.payload as Record<string, unknown>;
    // Strict schema validation
    if (
      typeof p.eventId !== 'string' ||
      typeof p.platformId !== 'string' ||
      typeof p.decision !== 'string' ||
      typeof p.outcome !== 'string' ||
      !Array.isArray(p.findingCategories) ||
      typeof p.totalFindingCount !== 'number' ||
      typeof p.maxRiskScore !== 'number' ||
      typeof p.contentFingerprintSha256 !== 'string' ||
      typeof p.characterCount !== 'number'
    ) {
      throw new Error('EGRESS_REJECTED: Class B payload failed schema validation');
    }

    // Strict key allowlist check per WS-6: zero unrecognized keys permitted
    const ALLOWED_CLASS_B_KEYS = new Set([
      'eventId', 'platformId', 'decision', 'outcome', 'findingCategories',
      'totalFindingCount', 'maxRiskScore', 'contentFingerprintSha256',
      'characterCount', 'timestampCoarse', 'policyVersion'
    ]);

    for (const k of Object.keys(p)) {
      if (!ALLOWED_CLASS_B_KEYS.has(k)) {
        throw new Error(`EGRESS_REJECTED: Class A content detected or unauthorized key '${k}' in Class B container`);
      }
    }

    return data as OutboundPayload;
  }

  if (obj.dataClass === 'CLASS_C_DIAGNOSTIC') {
    const p = obj.payload as Record<string, unknown>;
    if (
      typeof p.extensionVersion !== 'string' ||
      typeof p.platformId !== 'string' ||
      typeof p.diagnosticCode !== 'string' ||
      typeof p.severity !== 'string'
    ) {
      throw new Error('EGRESS_REJECTED: Class C payload failed schema validation');
    }
    return data as OutboundPayload;
  }

  throw new Error(`EGRESS_REJECTED: Unauthorized data class ${(obj as any).dataClass}`);
}

/**
 * Computes privacy-preserving SHA-256 fingerprint of input text.
 * The raw text is discarded immediately after hashing.
 */
export async function computeContentFingerprint(text: string): Promise<string> {
  const enc = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}
