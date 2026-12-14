// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION TELEMETRY TYPES
// Path: extension/lib/telemetry/types.ts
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

export interface ExtensionTelemetryEvent {
  event_id: string; // UUID v4
  event_type: TelemetryEventType;
  timestamp: string; // ISO 8601 UTC
  sequence_number: number;
  destination_domain: string;
  destination_path_hash?: string | null;
  rule_id?: string | null;
  action_taken?: 'ALLOW' | 'BLOCK' | 'WARN' | 'CONFIRM' | 'REDACT' | 'AUDIT' | null;
  pattern_category?: string | null;
  match_count?: number | null;
  content_length?: number | null;
  entropy_score?: number | null;
  metadata?: Record<string, string | number | boolean | null> | null;
}

export interface QueuedTelemetryRecord {
  event: ExtensionTelemetryEvent;
  priority: number; // 1 = highest (TAMPER/BLOCK), 10 = lowest (HEARTBEAT)
  queuedAt: number; // Date.now()
  attempts: number;
}
