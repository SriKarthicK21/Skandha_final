// ============================================================================
// SKANDA ZTNA — POLICY LINTING (P1 item 6)
// Path: server/services/ztna/ZtnaPolicyLint.ts
//
// Deterministic static checks run before every promotion. ERROR findings block
// promotion to SIMULATE / MONITOR / ENFORCE; WARNINGs are shown to approvers.
// ============================================================================

import { ztnaRepository, canonicalJson } from '../../repositories/ZtnaRepository.js';
import { ZtnaPolicy, ZtnaPolicyLintFinding, ZtnaPolicyRule, ZtnaApplication } from '../../../src/types/ztnaTypes.js';

export const HIGH_SENSITIVITY = new Set(['RESTRICTED', 'HIGHLY_SENSITIVE', 'CRITICAL']);
const IDENTITY_CONDITIONS = ['allowedUserGroups', 'maxIdentityRiskScore', 'requiredAssuranceLevels', 'disallowedUserGroups'] as const;
const DEVICE_CONDITIONS = ['requireCorporateManagedDevice', 'requireDiskEncryption', 'requireActiveEdr', 'maxPatchAgeDays'] as const;

const isPermit = (r: ZtnaPolicyRule) => r.effect !== 'DENY';
const hasAny = (r: ZtnaPolicyRule, keys: readonly string[]) => keys.some(k => (r.conditions as any)?.[k] !== undefined && (r.conditions as any)?.[k] !== false);
const hasDevice = (r: ZtnaPolicyRule) => hasAny(r, DEVICE_CONDITIONS);
const hasIdentity = (r: ZtnaPolicyRule) => hasAny(r, IDENTITY_CONDITIONS);
const requiresMfa = (r: ZtnaPolicyRule) => Array.isArray(r.conditions?.requiredAssuranceLevels) && r.conditions!.requiredAssuranceLevels!.includes('MFA');
const isUnconditional = (r: ZtnaPolicyRule) => Object.keys(r.conditions || {}).length === 0;

export function lintPolicy(tenantId: string, policy: Pick<ZtnaPolicy, 'rules' | 'applicationIds' | 'ruleCombiningAlgorithm' | 'testCases'>): ZtnaPolicyLintFinding[] {
  const findings: ZtnaPolicyLintFinding[] = [];
  const rules = policy.rules || [];
  if (rules.length === 0) findings.push({ severity: 'ERROR', code: 'EMPTY_RULES', message: 'The policy has no rules.' });

  // Target applications
  const tenantApps = ztnaRepository.getApplications(tenantId);
  const wildcard = policy.applicationIds.includes('*');
  const targets: ZtnaApplication[] = [];
  if (wildcard) {
    findings.push({ severity: 'WARNING', code: 'WILDCARD_TARGET', message: 'The policy targets every application ("*"), including future ones.' });
    targets.push(...tenantApps);
  }
  for (const id of policy.applicationIds) {
    if (id === '*') continue;
    const app = tenantApps.find(a => a.id === id);
    if (!app) findings.push({ severity: 'ERROR', code: 'UNKNOWN_APPLICATION', message: `Application '${id}' is not registered in this tenant.` });
    else targets.push(app);
  }
  const highTargets = targets.filter(a => HIGH_SENSITIVITY.has(a.sensitivity));
  const targetsHigh = highTargets.length > 0;
  const highNames = highTargets.map(a => a.name).slice(0, 3).join(', ');

  for (const r of rules.filter(isPermit)) {
    if (!hasIdentity(r) && !hasDevice(r)) {
      findings.push({
        severity: targetsHigh || wildcard ? 'ERROR' : 'WARNING', code: 'OVERLY_BROAD_ALLOW', ruleId: r.ruleId,
        message: `Rule "${r.name}" permits access without any identity or device condition.`,
      });
    }
    if (targetsHigh && !hasDevice(r)) {
      findings.push({ severity: 'ERROR', code: 'HIGH_SENSITIVITY_MISSING_DEVICE', ruleId: r.ruleId, message: `Rule "${r.name}" permits access to high-sensitivity applications (${highNames}) without a device condition.` });
    }
    if (targetsHigh && r.effect !== 'STEP_UP_AUTHENTICATION' && !requiresMfa(r)) {
      findings.push({ severity: 'ERROR', code: 'HIGH_SENSITIVITY_MISSING_MFA', ruleId: r.ruleId, message: `Rule "${r.name}" permits access to high-sensitivity applications (${highNames}) without requiring MFA (requiredAssuranceLevels: ["MFA"]) or step-up.` });
    }
  }

  // Duplicates and conflicts: identical condition sets.
  const byConditions = new Map<string, ZtnaPolicyRule[]>();
  for (const r of rules) {
    const key = canonicalJson(r.conditions || {});
    byConditions.set(key, [...(byConditions.get(key) || []), r]);
  }
  for (const group of byConditions.values()) {
    if (group.length < 2) continue;
    const effects = new Set(group.map(r => r.effect));
    const names = group.map(r => `"${r.name}"`).join(', ');
    if (effects.has('DENY') && group.some(isPermit)) {
      findings.push({ severity: 'WARNING', code: 'CONFLICTING_RULES', ruleId: group[0].ruleId, message: `Rules ${names} have identical conditions but opposite effects; DENY always wins.` });
    }
    for (const effect of effects) {
      const same = group.filter(r => r.effect === effect);
      if (same.length > 1) {
        findings.push({ severity: 'WARNING', code: 'DUPLICATE_RULES', ruleId: same[0].ruleId, message: `Rules ${same.map(r => `"${r.name}"`).join(', ')} are duplicates (same conditions and effect).` });
      }
    }
  }

  // Unreachable rules
  const sorted = [...rules].sort((a, b) => a.priority - b.priority);
  if (policy.ruleCombiningAlgorithm === 'FIRST_APPLICABLE') {
    const firstCatchAll = sorted.findIndex(r => isPermit(r) && isUnconditional(r));
    if (firstCatchAll >= 0) {
      for (const r of sorted.slice(firstCatchAll + 1).filter(isPermit)) {
        findings.push({ severity: 'WARNING', code: 'UNREACHABLE_RULE', ruleId: r.ruleId, message: `Rule "${r.name}" is never reached: an earlier unconditional rule always applies first.` });
      }
    }
  }
  if (sorted.some(r => r.effect === 'DENY' && isUnconditional(r))) {
    for (const r of sorted.filter(isPermit)) {
      findings.push({ severity: 'WARNING', code: 'UNREACHABLE_RULE', ruleId: r.ruleId, message: `Rule "${r.name}" can never permit access: an unconditional DENY rule in the same policy always wins.` });
    }
  }

  if (!policy.testCases || policy.testCases.length === 0) {
    findings.push({ severity: 'WARNING', code: 'NO_TEST_CASES', message: 'No test cases defined; at least one passing test case is required before MONITOR or ENFORCE.' });
  }
  return findings;
}
