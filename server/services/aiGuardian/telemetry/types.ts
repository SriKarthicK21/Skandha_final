// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — TELEMETRY DOMAIN TYPES
// Path: server/services/aiGuardian/telemetry/types.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3)
// ============================================================================

export type TelemetryEventType =
  | 'POLICY_FETCH'
  | 'POLICY_ACTIVATED'
  | 'POLICY_EVALUATED'
  | 'DLP_VIOLATION_BLOCKED'
  | 'DLP_VIOLATION_WARNED'
  | 'DLP_VIOLATION_CONFIRMED'
  | 'DLP_REDACTED'
  | 'AI_TOOL_DETECTED'
  | 'AI_TOOL_BLOCKED'
  | 'SECURITY_ANOMALY_TAMPER'
  | 'SECURITY_ANOMALY_CLOCK'
  | 'SECURITY_ANOMALY_INTEGRITY'
  | 'EXTENSION_STARTUP'
  | 'HEARTBEAT_TELEMETRY'
  | 'OUTBOX_OVERFLOW_EVICTION';

export const VALID_TELEMETRY_EVENT_TYPES: readonly TelemetryEventType[] = [
  'POLICY_FETCH',
  'POLICY_ACTIVATED',
  'POLICY_EVALUATED',
  'DLP_VIOLATION_BLOCKED',
  'DLP_VIOLATION_WARNED',
  'DLP_VIOLATION_CONFIRMED',
  'DLP_REDACTED',
  'AI_TOOL_DETECTED',
  'AI_TOOL_BLOCKED',
  'SECURITY_ANOMALY_TAMPER',
  'SECURITY_ANOMALY_CLOCK',
  'SECURITY_ANOMALY_INTEGRITY',
  'EXTENSION_STARTUP',
  'HEARTBEAT_TELEMETRY',
  'OUTBOX_OVERFLOW_EVICTION',
] as const;

export type TelemetryAckStatus = 'ACCEPTED' | 'DUPLICATE' | 'REJECTED';

export type AttestationLevel =
  | 'NONE'
  | 'SOFTWARE_KEY'
  | 'HARDWARE_KEY'
  | 'TPM'
  | 'SECURE_ENCLAVE';

export interface TelemetryEvent {
  event_id: string; // UUID v4
  event_type: TelemetryEventType;
  timestamp: string; // ISO 8601 UTC
  sequence_number: number; // Positive monotonic integer per device
  destination_domain: string; // Bare FQDN (e.g. chatgpt.com)
  destination_path_hash?: string | null; // SHA-256 hex digest of URI path (never raw path)
  rule_id?: string | null;
  action_taken?: 'ALLOW' | 'BLOCK' | 'WARN' | 'CONFIRM' | 'REDACT' | 'AUDIT' | null;
  pattern_category?: string | null;
  match_count?: number | null;
  content_length?: number | null;
  entropy_score?: number | null;
  metadata?: Record<string, string | number | boolean | null> | null;
}

export interface TelemetryBatchRequest {
  batch_id: string; // UUID v4
  sent_at: string; // ISO 8601 UTC
  events: TelemetryEvent[];
}

export interface PerEventAck {
  event_id: string;
  status: TelemetryAckStatus;
  error_code?: string | null;
  error_message?: string | null;
}

export interface TelemetryBatchResponse {
  success: boolean;
  batch_id: string;
  received_count: number;
  accepted_count: number;
  duplicate_count: number;
  rejected_count: number;
  acknowledgments: PerEventAck[];
}
