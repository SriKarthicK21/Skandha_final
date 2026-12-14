// ============================================================================
// SKANDA ZTNA — DECISION REASON-CODE REGISTRY (P1 item 7, ADR-010)
// Path: server/services/ztna/decision/ZtnaDecisionReasonRegistry.ts
//
// Versioned registry of every reason code the PDP (ZtnaPolicyEngine.decide) emits.
// Derived from the engine, not invented: tests/ztna-decision-explanation.test.ts
// scans the engine source and fails if a code is emitted without an entry here, or
// if an entry is never emitted by the golden corpus.
// Templates use typed {slot} parameters; values are sanitised and rendered as text.
// ============================================================================

import { ZtnaDecisionType } from '../../../../src/types/ztnaTypes.js';

export const REASON_REGISTRY_VERSION = 'ztna-reasons/1';
export const EXPLANATION_TEMPLATE_VERSION = 'ztna-explain-tpl/1';

export type ReasonCategory = 'IDENTITY' | 'APPLICATION' | 'DEVICE' | 'POLICY';

export interface ReasonDefinition {
  code: string;
  category: ReasonCategory;
  /** Outcomes the engine can attach to this reason. */
  outcomes: ZtnaDecisionType[];
  /** Parameter slots used by the template (all strings after sanitising). */
  params: string[];
  template: string;
  remediation: string;
}

const def = (code: string, category: ReasonCategory, outcomes: ZtnaDecisionType[], params: string[], template: string, remediation: string): ReasonDefinition =>
  ({ code, category, outcomes, params, template, remediation });

export const REASON_REGISTRY: Record<string, ReasonDefinition> = Object.fromEntries([
  def('IDENTITY_NOT_REGISTERED', 'IDENTITY', ['DENY'], [], 'The requesting identity is not registered in this tenant\'s directory.', 'Confirm the user is provisioned from the identity provider into this tenant.'),
  def('IDENTITY_ACCOUNT_NOT_ACTIVE', 'IDENTITY', ['DENY'], ['accountStatus'], 'The user account status is {accountStatus}; only ACTIVE accounts can be granted access.', 'Review the account lifecycle state with the identity owner before re-enabling.'),
  def('IDENTITY_RISK_CRITICAL', 'IDENTITY', ['DENY'], [], 'The identity risk level recorded in the directory is CRITICAL.', 'Investigate the risk signal and lower the risk level through the identity process before retrying.'),
  def('IDENTITY_RISK_HIGH', 'IDENTITY', ['STEP_UP_AUTHENTICATION'], [], 'The identity risk level recorded in the directory is HIGH, so step-up authentication is required.', 'Complete step-up authentication, or resolve the cause of the elevated risk.'),
  def('IDENTITY_RISK_UNKNOWN', 'IDENTITY', ['DENY'], ['riskLevel'], 'The identity risk level "{riskLevel}" is not recognised, so the request fails closed.', 'Correct the identity risk attribute at its source.'),
  def('APPLICATION_NOT_REGISTERED', 'APPLICATION', ['DENY'], [], 'The requested application is not registered in this tenant.', 'Register the application, or correct the application identifier in the request.'),
  def('DEVICE_NOT_REGISTERED', 'DEVICE', ['DENY'], [], 'The presented device is not registered in this tenant.', 'Enrol the device with the device-posture source.'),
  def('DEVICE_REQUIRED_MISSING', 'DEVICE', ['DENY'], [], 'A registered device is required for non-public applications, and none was presented.', 'Retry from an enrolled device.'),
  def('DEVICE_NOT_BOUND_TO_USER', 'DEVICE', ['DENY'], [], 'The device is not bound to the requesting user.', 'Use a device assigned to this user, or correct the device assignment at its source.'),
  def('DEVICE_QUARANTINED', 'DEVICE', ['DENY'], [], 'The device is quarantined.', 'Follow the incident process for the quarantined device.'),
  def('DEVICE_TELEMETRY_STALE', 'DEVICE', ['REQUIRE_DEVICE_REMEDIATION'], [], 'The device posture telemetry is older than its freshness limit.', 'Bring the device online so the posture source can send a fresh attestation.'),
  def('DEVICE_NON_COMPLIANT', 'DEVICE', ['REQUIRE_DEVICE_REMEDIATION'], ['failedConditions'], 'The device does not meet posture requirements: {failedConditions}.', 'Remediate the listed device conditions, then retry.'),
  def('DEVICE_POSTURE_NOT_VERIFIED', 'DEVICE', ['DENY'], ['postureStatus'], 'The device posture is {postureStatus}, which cannot be treated as compliant.', 'Obtain a verified posture attestation for the device.'),
  def('POLICY_DENY_RULE_MATCHED', 'POLICY', ['DENY'], ['policyName', 'version', 'ruleName'], 'Policy "{policyName}" (v{version}) rule "{ruleName}" denied the request.', 'Review whether the request should meet the rule\'s conditions; the rule is working as configured.'),
  def('POLICY_PERMIT_RULE_MATCHED', 'POLICY', ['ALLOW', 'ALLOW_RESTRICTED', 'STEP_UP_AUTHENTICATION'], ['policyName', 'version', 'ruleName', 'effect'], 'Policy "{policyName}" (v{version}) rule "{ruleName}" matched with effect {effect}.', 'No action needed for this reason.'),
  def('NO_APPLICABLE_POLICY', 'POLICY', ['DENY'], [], 'No enforced policy applies to this application, so access is denied by default.', 'If access is intended, author a policy for the application and take it through the lifecycle.'),
  def('NO_PERMITTING_RULE', 'POLICY', ['DENY'], ['applicablePolicies'], 'None of the {applicablePolicies} applicable policies had a rule that permitted the request, so access is denied by default.', 'Compare the request with the applicable rules in the policy trace.'),
].map(d => [d.code, d]));

// ── Text safety ─────────────────────────────────────────────────────────────
const CONTROL_AND_BIDI = /[\u0000-\u001F\u007F-\u009F‎‏‪-‮⁦-⁩]/g;
export const MAX_PARAM_LENGTH = 160;

/** Treats a user-controlled value strictly as data: strips control and bidi characters and caps length. */
export function sanitizeText(value: unknown, max = MAX_PARAM_LENGTH): string {
  const s = String(value ?? '').replace(CONTROL_AND_BIDI, '').trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** Renders a template with sanitised slot values. Unknown slots render as "unknown". */
export function renderTemplate(template: string, params: Record<string, unknown>): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (_, k) => (params[k] === undefined || params[k] === null ? 'unknown' : sanitizeText(params[k])));
}

export function sanitizeParams(params: Record<string, unknown>): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(params || {})) {
    const key = sanitizeText(k, 64);
    out[key] = typeof v === 'number' || typeof v === 'boolean' ? v : v === null ? null : sanitizeText(v);
  }
  return out;
}
