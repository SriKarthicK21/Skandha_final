// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — EXTENSION POLICY TYPES
// Path: extension/lib/policy/types.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7, WS-8)
// ============================================================================

export type PolicyAction =
  | 'ALLOW'
  | 'BLOCK'
  | 'WARN'
  | 'CONFIRM'
  | 'REDACT'
  | 'AUDIT';

export interface ExtensionPolicyRule {
  rule_id: string;
  name: string;
  action: PolicyAction;
  priority: number;
  destination_patterns: string[];
  pattern_categories?: string[];
  max_content_length?: number;
  entropy_threshold?: number;
}

export interface ExtensionPolicyPackage {
  package_id: string;
  tenant_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  issued_at: string;
  valid_until: string;
  default_action: PolicyAction;
  rules: ExtensionPolicyRule[];
}

export interface AuthorizedKeyJwk {
  kid: string;
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
  not_before: string;
  not_after: string;
}

export interface ExtensionTrustManifest {
  manifest_epoch: number;
  issued_at: string;
  valid_until: string;
  authorized_keys: AuthorizedKeyJwk[];
  revoked_keys: string[];
}

export type PolicyValidityState =
  | 'FRESH_ACTIVE'
  | 'GRACE_PERIOD'
  | 'EXPIRED_STALE'
  | 'REVOKED'
  | 'CORRUPTED';

export interface PolicyPointerRecord {
  key: 'CURRENT';
  package_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  activated_at: string;
  valid_until: string;
}

export interface StagedPolicyRecord {
  package_id: string;
  raw_jws: string;
  parsed_package: ExtensionPolicyPackage;
  verified_at: string;
}
