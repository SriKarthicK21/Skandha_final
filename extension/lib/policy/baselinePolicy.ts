// ============================================================================
// SKANDA ENTERPRISE AI GUARDIAN — IMMUTABLE EMBEDDED BASELINE POLICY
// Path: extension/lib/policy/baselinePolicy.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-7, WS-8)
// Built directly into the extension bundle as a tamper-resistant fail-safe.
// ============================================================================

import type { ExtensionPolicyPackage } from './types.js';

export const EMBEDDED_BASELINE_POLICY: ExtensionPolicyPackage = {
  package_id: 'pkg-embedded-baseline-v1',
  tenant_id: 'embedded-baseline',
  version: 1,
  sequence_number: 1,
  manifest_epoch: 1,
  issued_at: '2026-11-01T00:00:00.000Z',
  valid_until: '2030-01-01T00:00:00.000Z',
  default_action: 'ALLOW',
  rules: [
    {
      rule_id: 'rule-baseline-block-credentials',
      name: 'Block Credentials on AI Services',
      action: 'BLOCK',
      priority: 10,
      destination_patterns: [
        'chatgpt.com',
        '*.chatgpt.com',
        'claude.ai',
        '*.claude.ai',
        'gemini.google.com',
        'copilot.microsoft.com',
        'perplexity.ai'
      ],
      pattern_categories: ['CREDENTIALS', 'API_KEYS', 'PRIVATE_KEYS']
    },
    {
      rule_id: 'rule-baseline-warn-pii',
      name: 'Warn on PII Submission',
      action: 'WARN',
      priority: 20,
      destination_patterns: [
        'chatgpt.com',
        '*.chatgpt.com',
        'claude.ai',
        '*.claude.ai',
        'gemini.google.com',
        'copilot.microsoft.com',
        'perplexity.ai'
      ],
      pattern_categories: ['SSN', 'CREDIT_CARD', 'GOVERNMENT_ID']
    },
    {
      rule_id: 'rule-baseline-audit-genai',
      name: 'Audit GenAI Usage',
      action: 'AUDIT',
      priority: 100,
      destination_patterns: [
        'chatgpt.com',
        '*.chatgpt.com',
        'claude.ai',
        '*.claude.ai',
        'gemini.google.com',
        'copilot.microsoft.com',
        'perplexity.ai'
      ]
    }
  ]
};
