// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — DETERMINISTIC POLICY COMPILER
// Path: server/services/aiGuardian/policy/compiler.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-4)
// Guarantees byte-for-byte reproducible policy compilation and SHA-256 digests.
// ============================================================================

import crypto from 'node:crypto';
import type {
  PolicyRule,
  PolicyPackagePayload,
  PolicyAction
} from './types.js';

export interface CompilationInput {
  package_id: string;
  tenant_id: string;
  version: number;
  sequence_number: number;
  manifest_epoch: number;
  issued_at: string;
  valid_until: string;
  default_action?: PolicyAction;
  rules: PolicyRule[];
}

export interface CompiledPolicyPackage {
  payload: PolicyPackagePayload;
  canonicalJson: string;
  payloadSha256: string;
}

export class PolicyCompiler {
  /**
   * Recursively normalizes an object by sorting its keys lexicographically.
   */
  private static sortKeysRecursively(value: any): any {
    if (value === null || typeof value !== 'object') {
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((item) => this.sortKeysRecursively(item));
    }
    const sortedObj: Record<string, any> = {};
    const keys = Object.keys(value).sort();
    for (const key of keys) {
      if (value[key] !== undefined) {
        sortedObj[key] = this.sortKeysRecursively(value[key]);
      }
    }
    return sortedObj;
  }

  /**
   * Normalizes individual policy rules and sorts them deterministically.
   * Priority: ascending order (1 = highest priority).
   * Tie-breaker: rule_id lexicographically ascending.
   */
  public static normalizeRules(rules: PolicyRule[]): PolicyRule[] {
    const cloned = rules.map((r) => {
      const normalizedRule: PolicyRule = {
        rule_id: r.rule_id.trim(),
        name: r.name.trim(),
        action: r.action,
        priority: Number.isInteger(r.priority) ? r.priority : 100,
        destination_patterns: [...r.destination_patterns].map((p) => p.trim().toLowerCase()).sort(),
        ...(r.description ? { description: r.description.trim() } : {}),
        ...(r.pattern_categories && r.pattern_categories.length > 0
          ? { pattern_categories: [...r.pattern_categories].map((c) => c.trim().toUpperCase()).sort() }
          : {}),
        ...(r.max_content_length !== undefined ? { max_content_length: r.max_content_length } : {}),
        ...(r.entropy_threshold !== undefined ? { entropy_threshold: r.entropy_threshold } : {})
      };
      return normalizedRule;
    });

    return cloned.sort((a, b) => {
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      return a.rule_id.localeCompare(b.rule_id);
    });
  }

  /**
   * Compiles draft policy configuration into deterministic, byte-identical JSON and SHA-256 digest.
   */
  public static compile(input: CompilationInput): CompiledPolicyPackage {
    if (!input.package_id || !input.tenant_id) {
      throw new Error('Compilation error: package_id and tenant_id are required');
    }
    if (input.rules.length > 1000) {
      throw new Error('Compilation error: maximum limit of 1000 rules exceeded');
    }

    const normalizedRules = this.normalizeRules(input.rules);

    const payload: PolicyPackagePayload = {
      package_id: input.package_id,
      tenant_id: input.tenant_id,
      version: input.version,
      sequence_number: input.sequence_number,
      manifest_epoch: input.manifest_epoch,
      issued_at: input.issued_at,
      valid_until: input.valid_until,
      default_action: input.default_action || 'ALLOW',
      rules: normalizedRules
    };

    const sortedObject = this.sortKeysRecursively(payload);
    const canonicalJson = JSON.stringify(sortedObject);
    const payloadSha256 = crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');

    return {
      payload,
      canonicalJson,
      payloadSha256
    };
  }
}
