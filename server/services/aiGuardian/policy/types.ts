// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — POLICY DOMAIN TYPES
// Path: server/services/aiGuardian/policy/types.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-4, WS-5)
// ============================================================================

export type PolicyAction =
  | 'ALLOW'
  | 'BLOCK'
  | 'WARN'
  | 'CONFIRM'
  | 'REDACT'
  | 'AUDIT';

export const VALID_POLICY_ACTIONS: readonly PolicyAction[] = [
  'ALLOW',
  'BLOCK',
  'WARN',
  'CONFIRM',
  'REDACT',
  'AUDIT'
] as const;

export type PolicyState =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'ACTIVE'
  | 'SUPERSEDED'
  | 'REVOKED'
  | 'ARCHIVED';

export interface PolicyRule {
  rule_id: string; // e.g. "rule-ai-block-chatgpt-pii"
  name: string;
  description?: string;
  action: PolicyAction;
  priority: number; // 1 = highest, 1000 = lowest
  destination_patterns: string[]; // e.g. ["chatgpt.com", "*.openai.com"]
  pattern_categories?: string[]; // e.g. ["CREDENTIALS", "PII"]
  max_content_length?: number;
  entropy_threshold?: number;
}

export interface PolicyPackagePayload {
  package_id: string;
  tenant_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  issued_at: string;
  valid_until: string;
  rules: PolicyRule[];
  default_action: PolicyAction;
}

export interface PolicyRecord {
  package_id: string;
  tenant_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  name: string;
  description?: string | null;
  status: PolicyState;
  rules_json: string;
  created_by: string;
  created_at: string;
  approved_by?: string | null;
  approved_at?: string | null;
  approval_hash?: string | null;
  published_at?: string | null;
  valid_from?: string | null;
  valid_until?: string | null;
  raw_jws?: string | null;
  signature_digest?: string | null;
}

export interface AuthorizedKey {
  kid: string;
  kty: 'EC';
  crv: 'P-256';
  x: string;
  y: string;
  not_before: string;
  not_after: string;
}

export interface TrustManifest {
  manifest_epoch: number;
  issued_at: string;
  valid_until: string;
  authorized_keys: AuthorizedKey[];
  revoked_keys: string[];
}
