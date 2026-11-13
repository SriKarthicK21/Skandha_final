// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: POLICY DECISION POINT (PDP)
// Path: server/services/ztna/ZtnaPolicyEngine.ts
//
// Deterministic, versioned PDP (NIST SP 800-207 "policy engine" role).
// Fixes ZTNA-001 / ZTNA-002 / ZTNA-006:
//  - Deny by default: access is permitted only when at least one PUBLISHED policy
//    rule with a permit effect matches. No applicable rule ⇒ DENY.
//  - Monotonic combination: the final decision is the MOST RESTRICTIVE of every
//    baseline check and policy outcome. A later check can never relax an earlier
//    DENY (e.g. a suspended user with high risk stays DENY).
//  - Missing, stale, unverified or unknown attributes fail closed.
//  - Every evaluated attribute is recorded in a deterministic decision trace
//    with value, source, observation time, freshness and PASS/FAIL.
//  - Simulation shares the exact code path but is never written to the ledger.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaDeviceTrustService } from './ZtnaDeviceTrustService.js';
import { ztnaIdentityService } from './ZtnaIdentityService.js';
import {
  ZtnaAccessDecision,
  ZtnaDecisionType,
  ZtnaDecisionTraceEntry,
  ZtnaPolicy,
  ZtnaPolicyRule,
  ZtnaIdentityLink,
  DevicePostureRecord,
  ZtnaApplication,
} from '../../../src/types/ztnaTypes.js';

export const PDP_ENGINE_VERSION = 'skanda-pdp-2.0.0';

export interface PolicyEvaluationRequest {
  tenantId: string;
  userId: string;
  applicationId: string;
  deviceId?: string;
  sourceIp?: string;
  country?: string;
  isSimulation?: boolean;
}

/** Higher = more restrictive. */
export const DECISION_RESTRICTIVENESS: Record<ZtnaDecisionType, number> = {
  ALLOW: 0,
  ALLOW_RESTRICTED: 1,
  STEP_UP_AUTHENTICATION: 2,
  REQUIRE_APPROVAL: 3,
  REQUIRE_DEVICE_REMEDIATION: 4,
  DENY: 5,
};

export function mostRestrictive(a: ZtnaDecisionType, b: ZtnaDecisionType): ZtnaDecisionType {
  return DECISION_RESTRICTIVENESS[a] >= DECISION_RESTRICTIVENESS[b] ? a : b;
}

const RULE_EFFECTS = new Set(['ALLOW', 'DENY', 'ALLOW_RESTRICTED', 'STEP_UP_AUTHENTICATION']);
const KNOWN_CONDITIONS = new Set([
  'requiredAssuranceLevels', 'allowedUserGroups', 'disallowedUserGroups', 'allowedCountries', 'disallowedCountries',
  'allowedIpRanges', 'maxIdentityRiskScore', 'requireCorporateManagedDevice', 'requireDiskEncryption',
  'requireActiveEdr', 'maxPatchAgeDays', 'maxSessionDurationHours',
]);
const KNOWN_OBLIGATIONS = new Set(['enforceMfaStepUp', 'enforceReadOnly', 'maxSessionDurationMinutes', 'requireContinuousPostureRecheck', 'requireAuditSessionRecording']);

/** Structural validation for authored rules (used at create and publish time). */
export function validatePolicyRules(rules: unknown): string[] {
  const errors: string[] = [];
  if (!Array.isArray(rules)) return ['rules must be an array'];
  rules.forEach((r: any, i) => {
    if (!r || typeof r !== 'object') { errors.push(`rules[${i}] must be an object`); return; }
    if (typeof r.ruleId !== 'string' || !r.ruleId) errors.push(`rules[${i}].ruleId is required`);
    if (typeof r.name !== 'string' || !r.name) errors.push(`rules[${i}].name is required`);
    if (!RULE_EFFECTS.has(r.effect)) errors.push(`rules[${i}].effect must be one of ${[...RULE_EFFECTS].join(', ')}`);
    if (typeof r.priority !== 'number' || !Number.isFinite(r.priority)) errors.push(`rules[${i}].priority must be a number`);
    const cond = r.conditions ?? {};
    if (typeof cond !== 'object' || Array.isArray(cond)) errors.push(`rules[${i}].conditions must be an object`);
    else for (const k of Object.keys(cond)) if (!KNOWN_CONDITIONS.has(k)) errors.push(`rules[${i}].conditions.${k} is not a supported condition`);
    const obl = r.obligations ?? {};
    if (typeof obl !== 'object' || Array.isArray(obl)) errors.push(`rules[${i}].obligations must be an object`);
    else for (const k of Object.keys(obl)) if (!KNOWN_OBLIGATIONS.has(k)) errors.push(`rules[${i}].obligations.${k} is not a supported obligation`);
  });
  return errors;
}

function ipv4ToInt(ip: string): number | null {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const parts = m.slice(1).map(Number);
  if (parts.some(p => p > 255)) return null;
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

export function ipInCidr(ip: string, cidr: string): boolean {
  const [base, bitsStr] = cidr.split('/');
  const bits = bitsStr === undefined ? 32 : Number(bitsStr);
  const ipInt = ipv4ToInt(ip);
  const baseInt = ipv4ToInt(base);
  if (ipInt === null || baseInt === null || !Number.isInteger(bits) || bits < 0 || bits > 32) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

interface EvalContext {
  identity: ZtnaIdentityLink | null;
  device: DevicePostureRecord | null;
  app: ZtnaApplication | null;
  sourceIp: string | null;
  country: string | null;
  deviceFreshnessSeconds: number | null;
}

interface PredicateResult { name: string; satisfied: boolean; detail: string; }

/**
 * Evaluates every specified condition as a predicate on the request.
 * Unknown / missing attribute values never satisfy a predicate (fail closed).
 */
export function evaluateConditions(cond: ZtnaPolicyRule['conditions'] | undefined, ctx: EvalContext): PredicateResult[] {
  const out: PredicateResult[] = [];
  if (!cond) return out;
  const groups = ctx.identity?.groups || [];
  if (cond.allowedUserGroups) {
    const ok = !!ctx.identity && cond.allowedUserGroups.some(g => groups.includes(g));
    out.push({ name: 'allowedUserGroups', satisfied: ok, detail: `user groups [${groups.join(', ')}] vs required any of [${cond.allowedUserGroups.join(', ')}]` });
  }
  if (cond.disallowedUserGroups) {
    const ok = !!ctx.identity && !cond.disallowedUserGroups.some(g => groups.includes(g));
    out.push({ name: 'disallowedUserGroups', satisfied: ok, detail: `user must not be in [${cond.disallowedUserGroups.join(', ')}]` });
  }
  if (cond.allowedCountries) {
    const ok = !!ctx.country && cond.allowedCountries.includes(ctx.country);
    out.push({ name: 'allowedCountries', satisfied: ok, detail: `country ${ctx.country ?? 'UNKNOWN'} vs [${cond.allowedCountries.join(', ')}]` });
  }
  if (cond.disallowedCountries) {
    const ok = !!ctx.country && !cond.disallowedCountries.includes(ctx.country);
    out.push({ name: 'disallowedCountries', satisfied: ok, detail: `country ${ctx.country ?? 'UNKNOWN'} must not be in [${cond.disallowedCountries.join(', ')}]` });
  }
  if (cond.allowedIpRanges) {
    const ok = !!ctx.sourceIp && cond.allowedIpRanges.some(c => ipInCidr(ctx.sourceIp!, c));
    out.push({ name: 'allowedIpRanges', satisfied: ok, detail: `source IP ${ctx.sourceIp ?? 'UNKNOWN'} vs [${cond.allowedIpRanges.join(', ')}]` });
  }
  if (cond.maxIdentityRiskScore !== undefined) {
    const score = ctx.identity?.currentRiskScore;
    const ok = typeof score === 'number' && score <= cond.maxIdentityRiskScore;
    out.push({ name: 'maxIdentityRiskScore', satisfied: ok, detail: `identity risk ${score ?? 'UNKNOWN'} <= ${cond.maxIdentityRiskScore}` });
  }
  if (cond.requiredAssuranceLevels) {
    // Only 'MFA' is evaluable from current identity data; any other level cannot be proven ⇒ fails closed.
    const ok = !!ctx.identity && cond.requiredAssuranceLevels.every(l => l === 'MFA' && ctx.identity!.mfaEnrolled === true);
    out.push({ name: 'requiredAssuranceLevels', satisfied: ok, detail: `required [${cond.requiredAssuranceLevels.join(', ')}]; identity mfaEnrolled=${ctx.identity?.mfaEnrolled ?? 'UNKNOWN'}` });
  }
  if (cond.requireCorporateManagedDevice) {
    const ok = ctx.device?.deviceType === 'CORPORATE_MANAGED';
    out.push({ name: 'requireCorporateManagedDevice', satisfied: ok, detail: `device type ${ctx.device?.deviceType ?? 'NO_DEVICE'}` });
  }
  if (cond.requireDiskEncryption) {
    const ok = ctx.device?.isEncrypted === true;
    out.push({ name: 'requireDiskEncryption', satisfied: ok, detail: `disk encryption ${ctx.device ? ctx.device.isEncrypted : 'NO_DEVICE'}` });
  }
  if (cond.requireActiveEdr) {
    const ok = ctx.device?.endpointProtectionActive === true;
    out.push({ name: 'requireActiveEdr', satisfied: ok, detail: `EDR active ${ctx.device ? ctx.device.endpointProtectionActive : 'NO_DEVICE'}` });
  }
  if (cond.maxPatchAgeDays !== undefined) {
    const age = ctx.device?.patchLevelDaysOld;
    const ok = typeof age === 'number' && age <= cond.maxPatchAgeDays;
    out.push({ name: 'maxPatchAgeDays', satisfied: ok, detail: `patch age ${age ?? 'UNKNOWN'} <= ${cond.maxPatchAgeDays}` });
  }
  // maxSessionDurationHours is a session constraint, applied as an obligation (not a predicate).
  return out;
}

export class ZtnaPolicyEngine {
  private static instance: ZtnaPolicyEngine;

  private constructor() {}

  public static getInstance(): ZtnaPolicyEngine {
    if (!ZtnaPolicyEngine.instance) {
      ZtnaPolicyEngine.instance = new ZtnaPolicyEngine();
    }
    return ZtnaPolicyEngine.instance;
  }

  public async evaluateAccess(request: PolicyEvaluationRequest): Promise<ZtnaAccessDecision> {
    const startTime = performance.now();
    const { tenantId, userId, applicationId, deviceId, isSimulation = false } = request;
    const sourceIp = typeof request.sourceIp === 'string' && request.sourceIp ? request.sourceIp : null;
    const country = typeof request.country === 'string' && /^[A-Z]{2}$/.test(request.country) ? request.country : null;
    const nowIso = new Date().toISOString();

    const identity = ztnaIdentityService.getIdentity(tenantId, userId);
    const app = ztnaRepository.getApplicationById(tenantId, applicationId);
    const rawDevice = deviceId ? ztnaRepository.getDevicePostureByDeviceId(tenantId, deviceId) : null;
    const device = rawDevice ? ztnaDeviceTrustService.reevaluateFreshness(rawDevice) : null;
    const deviceFreshnessSeconds = device
      ? Math.max(0, Math.floor((Date.now() - new Date(device.sourceAttestationTimestamp).getTime()) / 1000))
      : null;

    const trace: ZtnaDecisionTraceEntry[] = [];
    const reasons: string[] = [];
    let baseline: ZtnaDecisionType = 'ALLOW'; // neutral element for most-restrictive combination
    const restrict = (d: ZtnaDecisionType, reason: string) => { baseline = mostRestrictive(baseline, d); reasons.push(reason); };
    const t = (e: Omit<ZtnaDecisionTraceEntry, 'step'> & { step?: ZtnaDecisionTraceEntry['step'] }) => trace.push({ step: 'BASELINE', ...e });

    // ── Identity ────────────────────────────────────────────────────────────
    if (!identity) {
      restrict('DENY', 'Identity not registered in tenant directory');
      t({ attribute: 'identity.exists', value: false, source: 'ZTNA_IDENTITY_LINKS', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'No identity link for user' });
    } else {
      const src = identity.recordSource || identity.idpProvider;
      const statusOk = identity.accountStatus === 'ACTIVE';
      t({ attribute: 'identity.accountStatus', value: identity.accountStatus, source: src, observedAt: identity.updatedAt, freshnessSeconds: null, result: statusOk ? 'PASS' : 'FAIL', detail: 'Account must be ACTIVE' });
      if (!statusOk) restrict('DENY', `User account is ${identity.accountStatus}`);
      const lvl = identity.identityRiskLevel;
      const riskResult = lvl === 'LOW' || lvl === 'MEDIUM' ? 'PASS' : 'FAIL';
      t({ attribute: 'identity.riskLevel', value: lvl, source: src, observedAt: identity.updatedAt, freshnessSeconds: null, result: riskResult, detail: 'CRITICAL ⇒ DENY, HIGH ⇒ STEP_UP' });
      if (lvl === 'CRITICAL') restrict('DENY', 'Identity risk is CRITICAL');
      else if (lvl === 'HIGH') restrict('STEP_UP_AUTHENTICATION', 'Identity risk is HIGH; step-up authentication required');
      else if (lvl !== 'LOW' && lvl !== 'MEDIUM') restrict('DENY', `Identity risk level unknown (${String(lvl)})`);
    }

    // ── Application ─────────────────────────────────────────────────────────
    if (!app) {
      restrict('DENY', 'Requested application does not exist or is not registered');
      t({ attribute: 'application.exists', value: false, source: 'ZTNA_APPLICATIONS', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'Unknown application' });
    } else {
      t({ attribute: 'application.sensitivity', value: app.sensitivity, source: 'ZTNA_APPLICATIONS', observedAt: app.updatedAt, freshnessSeconds: null, result: 'INFO', detail: 'Non-PUBLIC applications require a verified, compliant, fresh device bound to the user' });
    }

    // ── Device (required for every non-PUBLIC application, and when the app is unknown) ──
    const deviceRequired = !app || app.sensitivity !== 'PUBLIC';
    if (deviceRequired) {
      if (!device) {
        restrict('DENY', deviceId ? 'Device not registered in tenant' : 'Non-public resource requires a registered device');
        t({ attribute: 'device.exists', value: false, source: 'ZTNA_DEVICE_POSTURES', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'No posture record' });
      } else {
        const bound = !!device.userId && device.userId === userId;
        t({ attribute: 'device.boundToUser', value: bound, source: device.telemetrySource, observedAt: device.sourceAttestationTimestamp, freshnessSeconds: deviceFreshnessSeconds, result: bound ? 'PASS' : 'FAIL', detail: `device owner ${device.userId || 'UNKNOWN'}` });
        if (!bound) restrict('DENY', 'Device is not bound to the requesting user');
        const ps = device.postureStatus;
        t({ attribute: 'device.postureStatus', value: ps, source: device.telemetrySource, observedAt: device.sourceAttestationTimestamp, freshnessSeconds: deviceFreshnessSeconds, result: ps === 'COMPLIANT' ? 'PASS' : 'FAIL', detail: `TTL ${device.freshnessTtlSeconds}s; provenance ${device.recordSource || 'UNKNOWN'}` });
        if (ps === 'QUARANTINED') restrict('DENY', 'Device is QUARANTINED');
        else if (ps === 'STALE_TELEMETRY') restrict('REQUIRE_DEVICE_REMEDIATION', 'Device telemetry is stale; fresh attestation required');
        else if (ps === 'NON_COMPLIANT') restrict('REQUIRE_DEVICE_REMEDIATION', `Device is non-compliant: ${device.failedConditions.join(', ')}`);
        else if (ps !== 'COMPLIANT') restrict('DENY', `Device posture is ${ps}`);
      }
    }

    // ── Policy rules ────────────────────────────────────────────────────────
    const ctx: EvalContext = { identity, device, app, sourceIp, country, deviceFreshnessSeconds };
    const policies: ZtnaPolicy[] = ztnaRepository
      .getPolicies(tenantId)
      .filter(p => p.status === 'PUBLISHED' && !p.legacyUnverified && (p.applicationIds.includes('*') || p.applicationIds.includes(applicationId)));

    let permitOutcome: ZtnaDecisionType | null = null; // most restrictive permit among matched rules
    let denyMatched = false;
    let matchedPolicyId = 'NONE';
    let matchedPolicyVersion = 0;
    let obligations: Record<string, any> = {};

    for (const policy of policies) {
      const rules = [...policy.rules].sort((a, b) => a.priority - b.priority);
      for (const rule of rules) {
        const preds = evaluateConditions(rule.conditions, ctx);
        const allSatisfied = preds.every(p => p.satisfied);
        // DENY rule ⇒ deny when the request does NOT meet the stated conditions (or unconditionally if none).
        const matched = rule.effect === 'DENY' ? (preds.length === 0 || !allSatisfied) : allSatisfied;
        for (const p of preds) {
          trace.push({ step: 'POLICY_RULE', policyId: policy.id, ruleId: rule.ruleId, attribute: p.name, value: null, source: 'REQUEST_CONTEXT', observedAt: nowIso, freshnessSeconds: null, result: p.satisfied ? 'PASS' : 'FAIL', detail: p.detail });
        }
        trace.push({ step: 'POLICY_RULE', policyId: policy.id, ruleId: rule.ruleId, attribute: 'rule.matched', value: matched, source: `policy v${policy.currentVersion}`, observedAt: nowIso, freshnessSeconds: null, result: 'INFO', detail: `effect ${rule.effect}` });
        if (!matched) continue;
        if (rule.effect === 'DENY') {
          denyMatched = true;
          matchedPolicyId = policy.id;
          matchedPolicyVersion = policy.currentVersion;
          reasons.push(`Denied by policy "${policy.name}" rule "${rule.name}"`);
        } else {
          const effect = rule.effect as ZtnaDecisionType;
          permitOutcome = permitOutcome === null ? effect : mostRestrictive(permitOutcome, effect);
          if (!denyMatched) { matchedPolicyId = policy.id; matchedPolicyVersion = policy.currentVersion; }
          obligations = { ...obligations, ...(rule.obligations || {}) };
          if (effect === 'STEP_UP_AUTHENTICATION') obligations.enforceMfaStepUp = true;
          if (effect === 'ALLOW_RESTRICTED') obligations.enforceReadOnly = true;
          reasons.push(`Rule "${rule.name}" of policy "${policy.name}" matched (${effect})`);
          if (policy.ruleCombiningAlgorithm === 'FIRST_APPLICABLE') break;
        }
      }
    }

    let policyOutcome: ZtnaDecisionType;
    if (denyMatched) policyOutcome = 'DENY';
    else if (permitOutcome !== null) policyOutcome = permitOutcome;
    else {
      policyOutcome = 'DENY';
      reasons.push(policies.length === 0 ? 'No published policy applies to this application (deny by default)' : 'No policy rule permitted this request (deny by default)');
    }
    const finalDecision = mostRestrictive(baseline, policyOutcome);
    trace.push({ step: 'COMBINING', attribute: 'decision', value: finalDecision, source: PDP_ENGINE_VERSION, observedAt: nowIso, freshnessSeconds: null, result: 'INFO', detail: `most-restrictive(baseline=${baseline}, policy=${policyOutcome})` });
    if (finalDecision === 'DENY') obligations = {};

    const durationMs = Math.round((performance.now() - startTime) * 1000) / 1000;
    const decisionRecord: ZtnaAccessDecision = {
      decisionId: `dec-${crypto.randomUUID()}`,
      correlationId: `req-${crypto.randomUUID()}`,
      tenantId,
      subjectUserId: userId,
      deviceId: deviceId || undefined,
      applicationId,
      policyId: matchedPolicyId,
      policyVersion: matchedPolicyVersion,
      engineVersion: PDP_ENGINE_VERSION,
      decision: finalDecision,
      obligations,
      reasons,
      machineReadableCode: `DEC_${finalDecision}${isSimulation ? '_SIMULATED' : ''}`,
      evaluatedContext: {
        identity: {
          email: identity?.userEmail || 'UNKNOWN',
          riskLevel: identity?.identityRiskLevel || 'UNKNOWN',
          // Session-level MFA verification is not observable by the PDP yet; never claimed.
          mfaVerified: false,
          groups: identity?.groups || [],
        },
        device: {
          postureStatus: device?.postureStatus || 'UNVERIFIED',
          isEncrypted: device?.isEncrypted === true,
          edrActive: device?.endpointProtectionActive === true,
          freshnessSeconds: deviceFreshnessSeconds ?? -1,
        },
        network: {
          sourceIp: sourceIp || 'UNKNOWN',
          country: country || 'UNKNOWN',
          networkTrustLevel: 'UNCLASSIFIED',
        },
      },
      trace,
      isSimulation,
      evaluationLatencyMs: durationMs,
      evaluatedAt: nowIso,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };

    if (!isSimulation) {
      ztnaRepository.recordDecision(tenantId, decisionRecord);
    }
    return decisionRecord;
  }

  /** What-If simulation: identical evaluation, explicitly labelled, never persisted. */
  public async simulateAccess(request: PolicyEvaluationRequest): Promise<{ simulation: true; decision: ZtnaAccessDecision; policyImpactSummary: string }> {
    const decision = await this.evaluateAccess({ ...request, isSimulation: true });
    return {
      simulation: true,
      decision,
      policyImpactSummary: `SIMULATION ONLY — not enforced, not recorded. Result: ${decision.decision} (${decision.reasons.length} reasons, ${decision.trace?.length || 0} trace entries).`,
    };
  }
}

export const ztnaPolicyEngine = ZtnaPolicyEngine.getInstance();
