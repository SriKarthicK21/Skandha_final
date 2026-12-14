// ============================================================================
// SKANDA AI GUARDIAN — CORE TYPES
// Path: extension/lib/types.ts
//
// In accordance with WS-6:
// Static API credentials and client-asserted organization/device identifiers
// have been permanently removed from the type system and configuration.
// ============================================================================

export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Decision = 'allow' | 'warn' | 'redact' | 'block' | 'approval';

export interface Finding {
  readonly category: string;
  readonly severity: Severity;
  readonly confidence: number;
  readonly count: number;
  readonly label: string;
}

export interface ScanResult {
  readonly findings: readonly Finding[];
  readonly riskScore: number;
  readonly decision: Decision;
  readonly reasons: readonly string[];
}

export interface ExtensionSettings {
  readonly localDetectionEnabled: boolean;
  readonly failOpenOnUnavailable: boolean; // Provisional DEC-EXT-11: Defaults to fail-open with local rules
  readonly telemetryBufferedLocally: boolean;
  readonly activePolicyVersion: string;
}

export const DEFAULT_EXTENSION_SETTINGS: ExtensionSettings = {
  localDetectionEnabled: true,
  failOpenOnUnavailable: true,
  telemetryBufferedLocally: true,
  activePolicyVersion: '1.0.0'
};
