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
  ZtnaDecisionReasonDetail,
  ZtnaDecisionInputSnapshot,
  ZtnaDecisionPolicySetRef,
} from '../../../src/types/ztnaTypes.js';

export const PDP_ENGINE_VERSION = 'skanda-pdp-2.0.0';
/** Identifier of the combining algorithm implemented by decide() (recorded per decision). */
export const PDP_COMBINING_ALGORITHM = 'MOST_RESTRICTIVE(BASELINE, POLICY[DENY_OVERRIDES|FIRST_APPLICABLE])/v1';
/** Decision record schema version written by evaluateAccess (1 = before P1 item 7). */
export const DECISION_RECORD_SCHEMA_VERSION = 2;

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

/** Policy row as evaluated: the effective rule set for one lifecycle stage. */
export interface EffectivePolicy {
  policy: ZtnaPolicy;
  /** Version whose rules are evaluated (enforced snapshot, or the current monitored version). */
  version: number;
  rules: ZtnaPolicyRule[];
}

/** Normalises legacy statuses: PUBLISHED (pre-lifecycle) behaves as ENFORCE of its current version. */
export function lifecycleStatus(p: ZtnaPolicy): NonNullable<ZtnaPolicy['status']> {
  if (p.status === 'PUBLISHED') return 'ENFORCE';
  if (p.status === 'ARCHIVED') return 'RETIRED';
  if (p.status === 'IN_REVIEW') return 'DRAFT';
  return p.status;
}

/**
 * Enforced rule sets: every non-retired policy that has an enforced version.
 * While a newer version moves through DRAFT → MONITOR, the previously enforced
 * snapshot keeps being enforced (never the unreviewed draft).
 */
export function resolveEnforcedPolicies(tenantId: string): EffectivePolicy[] {
  const out: EffectivePolicy[] = [];
  for (const p of ztnaRepository.getPolicies(tenantId)) {
    if (p.legacyUnverified) continue;
    const status = lifecycleStatus(p);
    if (status === 'RETIRED') continue;
    const enforcedVersion = p.enforcedVersion ?? (status === 'ENFORCE' ? p.currentVersion : null);
    if (enforcedVersion === null || enforcedVersion === undefined) continue;
    if (enforcedVersion === p.currentVersion && status === 'ENFORCE') {
      out.push({ policy: p, version: p.currentVersion, rules: p.rules });
      continue;
    }
    const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, p.id, enforcedVersion);
    if (snap) out.push({ policy: { ...p, ...snap, status: 'ENFORCE' }, version: enforcedVersion, rules: snap.rules });
  }
  return out;
}

/** Policies in MONITOR (shadow mode): evaluated and logged, never enforced. */
export function resolveMonitorPolicies(tenantId: string): EffectivePolicy[] {
  return ztnaRepository.getPolicies(tenantId)
    .filter(p => !p.legacyUnverified && lifecycleStatus(p) === 'MONITOR')
    .map(p => ({ policy: p, version: p.currentVersion, rules: p.rules }));
}

/** Replaces a policy's enforced entry with a candidate version (for shadow, tests and what-if). */
export function withCandidate(enforced: EffectivePolicy[], candidate: EffectivePolicy): EffectivePolicy[] {
  return [...enforced.filter(e => e.policy.id !== candidate.policy.id), candidate];
}

interface LoadedContext extends EvalContext {
  tenantId: string;
  userId: string;
  applicationId: string;
  deviceId?: string;
}

interface DecisionCore {
  decision: ZtnaDecisionType;
  reasons: string[];
  /** P1 item 7: one structured entry per element of `reasons`, same order (observational only). */
  reasonDetails: ZtnaDecisionReasonDetail[];
  /** P1 item 7: the policy set as evaluated (observational only). */
  policySet: ZtnaDecisionPolicySetRef[];
  trace: ZtnaDecisionTraceEntry[];
  obligations: Record<string, any>;
  matchedPolicyId: string;
  matchedPolicyVersion: number;
}

/** P1 item 7: minimized evaluation inputs (pure; no tokens, credentials or e-mail). */
export function snapshotInputs(ctx: LoadedContext): ZtnaDecisionInputSnapshot {
  const i = ctx.identity, a = ctx.app, d = ctx.device;
  return {
    schemaVersion: 1,
    identity: i ? {
      userId: ctx.userId, accountStatus: i.accountStatus, identityRiskLevel: i.identityRiskLevel,
      currentRiskScore: typeof i.currentRiskScore === 'number' ? i.currentRiskScore : null,
      groups: [...(i.groups || [])], mfaEnrolled: typeof i.mfaEnrolled === 'boolean' ? i.mfaEnrolled : null,
      source: i.recordSource || i.idpProvider, observedAt: i.updatedAt || null,
    } : null,
    application: a ? { id: a.id, sensitivity: a.sensitivity, observedAt: a.updatedAt || null } : null,
    device: d ? {
      deviceId: d.deviceId, ownerUserId: d.userId || null, deviceType: d.deviceType || null, postureStatus: d.postureStatus,
      isEncrypted: typeof d.isEncrypted === 'boolean' ? d.isEncrypted : null,
      edrActive: typeof d.endpointProtectionActive === 'boolean' ? d.endpointProtectionActive : null,
      patchLevelDaysOld: typeof d.patchLevelDaysOld === 'number' ? d.patchLevelDaysOld : null,
      failedConditions: [...(d.failedConditions || [])], telemetrySource: d.telemetrySource, recordSource: d.recordSource || null,
      attestedAt: d.sourceAttestationTimestamp, freshnessTtlSeconds: d.freshnessTtlSeconds, freshnessSeconds: ctx.deviceFreshnessSeconds,
    } : null,
    network: { sourceIp: ctx.sourceIp, country: ctx.country },
  };
}

/**
 * P1 item 7: rebuilds the PDP context from a recorded snapshot (read-only replay).
 * Only the attributes decide() reads are restored; nothing is loaded from live state.
 */
export function contextFromSnapshot(snap: ZtnaDecisionInputSnapshot, req: { tenantId: string; userId: string; applicationId: string; deviceId?: string }): LoadedContext {
  const i = snap.identity, a = snap.application, d = snap.device;
  return {
    tenantId: req.tenantId, userId: req.userId, applicationId: req.applicationId, deviceId: req.deviceId,
    identity: i ? ({ userId: i.userId, accountStatus: i.accountStatus, identityRiskLevel: i.identityRiskLevel, currentRiskScore: i.currentRiskScore ?? undefined, groups: i.groups, mfaEnrolled: i.mfaEnrolled ?? undefined, recordSource: i.source, idpProvider: i.source, updatedAt: i.observedAt } as any) : null,
    app: a ? ({ id: a.id, sensitivity: a.sensitivity, updatedAt: a.observedAt } as any) : null,
    device: d ? ({ deviceId: d.deviceId, userId: d.ownerUserId ?? undefined, deviceType: d.deviceType ?? undefined, postureStatus: d.postureStatus, isEncrypted: d.isEncrypted ?? undefined, endpointProtectionActive: d.edrActive ?? undefined, patchLevelDaysOld: d.patchLevelDaysOld ?? undefined, failedConditions: d.failedConditions, telemetrySource: d.telemetrySource, recordSource: d.recordSource ?? undefined, sourceAttestationTimestamp: d.attestedAt, freshnessTtlSeconds: d.freshnessTtlSeconds } as any) : null,
    sourceIp: snap.network.sourceIp, country: snap.network.country, deviceFreshnessSeconds: d ? d.freshnessSeconds : null,
  };
}

/** P1 item 7: post-record hook (explanation outbox kick). Never awaited; never affects the decision. */
type DecisionRecordedHook = (tenantId: string, decisionId: string) => void;
const decisionRecordedHooks: DecisionRecordedHook[] = [];
export function registerDecisionRecordedHook(fn: DecisionRecordedHook): void {
  if (!decisionRecordedHooks.includes(fn)) decisionRecordedHooks.push(fn);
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

  /** Loads every attribute the PDP needs (identity, application, device posture with freshness). */
  public loadContext(request: PolicyEvaluationRequest): LoadedContext {
    const { tenantId, userId, applicationId, deviceId } = request;
    const sourceIp = typeof request.sourceIp === 'string' && request.sourceIp ? request.sourceIp : null;
    const country = typeof request.country === 'string' && /^[A-Z]{2}$/.test(request.country) ? request.country : null;
    const identity = ztnaIdentityService.getIdentity(tenantId, userId);
    const app = ztnaRepository.getApplicationById(tenantId, applicationId);
    const rawDevice = deviceId ? ztnaRepository.getDevicePostureByDeviceId(tenantId, deviceId) : null;
    const device = rawDevice ? ztnaDeviceTrustService.reevaluateFreshness(rawDevice) : null;
    const deviceFreshnessSeconds = device
      ? Math.max(0, Math.floor((Date.now() - new Date(device.sourceAttestationTimestamp).getTime()) / 1000))
      : null;
    return { tenantId, userId, applicationId, deviceId, identity, app, device, sourceIp, country, deviceFreshnessSeconds };
  }

  /**
   * Pure decision function over a loaded context and an explicit policy set.
   * Deterministic: the same inputs always give the same decision and trace.
   */
  public decide(ctx: LoadedContext, policySet: EffectivePolicy[]): DecisionCore {
    const nowIso = new Date().toISOString();
    const { identity, app, device, deviceFreshnessSeconds, userId, applicationId, deviceId } = ctx;
    const trace: ZtnaDecisionTraceEntry[] = [];
    const reasons: string[] = [];
    const reasonDetails: ZtnaDecisionReasonDetail[] = [];
    let baseline: ZtnaDecisionType = 'ALLOW'; // neutral element for most-restrictive combination
    const restrict = (d: ZtnaDecisionType, reason: string, code: string, params: ZtnaDecisionReasonDetail['params'] = {}) => {
      baseline = mostRestrictive(baseline, d); reasons.push(reason); reasonDetails.push({ code, outcome: d, params, text: reason });
    };
    const t = (e: Omit<ZtnaDecisionTraceEntry, 'step'> & { step?: ZtnaDecisionTraceEntry['step'] }) => trace.push({ step: 'BASELINE', ...e });

    // ── Identity ────────────────────────────────────────────────────────────
    if (!identity) {
      restrict('DENY', 'Identity not registered in tenant directory', 'IDENTITY_NOT_REGISTERED');
      t({ attribute: 'identity.exists', value: false, source: 'ZTNA_IDENTITY_LINKS', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'No identity link for user' });
    } else {
      const src = identity.recordSource || identity.idpProvider;
      const statusOk = identity.accountStatus === 'ACTIVE';
      t({ attribute: 'identity.accountStatus', value: identity.accountStatus, source: src, observedAt: identity.updatedAt, freshnessSeconds: null, result: statusOk ? 'PASS' : 'FAIL', detail: 'Account must be ACTIVE' });
      if (!statusOk) restrict('DENY', `User account is ${identity.accountStatus}`, 'IDENTITY_ACCOUNT_NOT_ACTIVE', { accountStatus: String(identity.accountStatus) });
      const lvl = identity.identityRiskLevel;
      const riskResult = lvl === 'LOW' || lvl === 'MEDIUM' ? 'PASS' : 'FAIL';
      t({ attribute: 'identity.riskLevel', value: lvl, source: src, observedAt: identity.updatedAt, freshnessSeconds: null, result: riskResult, detail: 'CRITICAL ⇒ DENY, HIGH ⇒ STEP_UP' });
      if (lvl === 'CRITICAL') restrict('DENY', 'Identity risk is CRITICAL', 'IDENTITY_RISK_CRITICAL');
      else if (lvl === 'HIGH') restrict('STEP_UP_AUTHENTICATION', 'Identity risk is HIGH; step-up authentication required', 'IDENTITY_RISK_HIGH');
      else if (lvl !== 'LOW' && lvl !== 'MEDIUM') restrict('DENY', `Identity risk level unknown (${String(lvl)})`, 'IDENTITY_RISK_UNKNOWN', { riskLevel: String(lvl) });
    }

    // ── Application ─────────────────────────────────────────────────────────
    if (!app) {
      restrict('DENY', 'Requested application does not exist or is not registered', 'APPLICATION_NOT_REGISTERED');
      t({ attribute: 'application.exists', value: false, source: 'ZTNA_APPLICATIONS', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'Unknown application' });
    } else {
      t({ attribute: 'application.sensitivity', value: app.sensitivity, source: 'ZTNA_APPLICATIONS', observedAt: app.updatedAt, freshnessSeconds: null, result: 'INFO', detail: 'Non-PUBLIC applications require a verified, compliant, fresh device bound to the user' });
    }

    // ── Device (required for every non-PUBLIC application, and when the app is unknown) ──
    const deviceRequired = !app || app.sensitivity !== 'PUBLIC';
    if (deviceRequired) {
      if (!device) {
        if (deviceId) restrict('DENY', 'Device not registered in tenant', 'DEVICE_NOT_REGISTERED');
        else restrict('DENY', 'Non-public resource requires a registered device', 'DEVICE_REQUIRED_MISSING');
        t({ attribute: 'device.exists', value: false, source: 'ZTNA_DEVICE_POSTURES', observedAt: null, freshnessSeconds: null, result: 'FAIL', detail: 'No posture record' });
      } else {
        const bound = !!device.userId && device.userId === userId;
        t({ attribute: 'device.boundToUser', value: bound, source: device.telemetrySource, observedAt: device.sourceAttestationTimestamp, freshnessSeconds: deviceFreshnessSeconds, result: bound ? 'PASS' : 'FAIL', detail: `device owner ${device.userId || 'UNKNOWN'}` });
        if (!bound) restrict('DENY', 'Device is not bound to the requesting user', 'DEVICE_NOT_BOUND_TO_USER');
        const ps = device.postureStatus;
        t({ attribute: 'device.postureStatus', value: ps, source: device.telemetrySource, observedAt: device.sourceAttestationTimestamp, freshnessSeconds: deviceFreshnessSeconds, result: ps === 'COMPLIANT' ? 'PASS' : 'FAIL', detail: `TTL ${device.freshnessTtlSeconds}s; provenance ${device.recordSource || 'UNKNOWN'}` });
        if (ps === 'QUARANTINED') restrict('DENY', 'Device is QUARANTINED', 'DEVICE_QUARANTINED');
        else if (ps === 'STALE_TELEMETRY') restrict('REQUIRE_DEVICE_REMEDIATION', 'Device telemetry is stale; fresh attestation required', 'DEVICE_TELEMETRY_STALE');
        else if (ps === 'NON_COMPLIANT') restrict('REQUIRE_DEVICE_REMEDIATION', `Device is non-compliant: ${device.failedConditions.join(', ')}`, 'DEVICE_NON_COMPLIANT', { failedConditions: device.failedConditions.join(', ') });
        else if (ps !== 'COMPLIANT') restrict('DENY', `Device posture is ${ps}`, 'DEVICE_POSTURE_NOT_VERIFIED', { postureStatus: String(ps) });
      }
    }

    // ── Policy rules ────────────────────────────────────────────────────────
    const applicable = policySet.filter(e => e.policy.applicationIds.includes('*') || e.policy.applicationIds.includes(applicationId));
    const policySetRefs: ZtnaDecisionPolicySetRef[] = policySet.map(e => ({
      policyId: e.policy.id, name: e.policy.name, version: e.version, contentHash: e.policy.hashSignature || '',
      algorithm: e.policy.ruleCombiningAlgorithm, applicable: applicable.includes(e),
      ruleIds: [...e.rules].sort((a, b) => a.priority - b.priority).map(r => r.ruleId),
    }));
    let permitOutcome: ZtnaDecisionType | null = null; // most restrictive permit among matched rules
    let denyMatched = false;
    let matchedPolicyId = 'NONE';
    let matchedPolicyVersion = 0;
    let obligations: Record<string, any> = {};

    for (const { policy, version, rules: policyRules } of applicable) {
      const rules = [...policyRules].sort((a, b) => a.priority - b.priority);
      for (const rule of rules) {
        const preds = evaluateConditions(rule.conditions, ctx);
        const allSatisfied = preds.every(p => p.satisfied);
        // DENY rule ⇒ deny when the request does NOT meet the stated conditions (or unconditionally if none).
        const matched = rule.effect === 'DENY' ? (preds.length === 0 || !allSatisfied) : allSatisfied;
        for (const p of preds) {
          trace.push({ step: 'POLICY_RULE', policyId: policy.id, ruleId: rule.ruleId, attribute: p.name, value: null, source: 'REQUEST_CONTEXT', observedAt: nowIso, freshnessSeconds: null, result: p.satisfied ? 'PASS' : 'FAIL', detail: p.detail });
        }
        trace.push({ step: 'POLICY_RULE', policyId: policy.id, ruleId: rule.ruleId, attribute: 'rule.matched', value: matched, source: `policy v${version}`, observedAt: nowIso, freshnessSeconds: null, result: 'INFO', detail: `effect ${rule.effect}` });
        if (!matched) continue;
        if (rule.effect === 'DENY') {
          denyMatched = true;
          matchedPolicyId = policy.id;
          matchedPolicyVersion = version;
          reasons.push(`Denied by policy "${policy.name}" (v${version}) rule "${rule.name}"`);
          reasonDetails.push({ code: 'POLICY_DENY_RULE_MATCHED', outcome: 'DENY', params: { policyId: policy.id, policyName: policy.name, version, ruleId: rule.ruleId, ruleName: rule.name }, text: reasons[reasons.length - 1] });
        } else {
          const effect = rule.effect as ZtnaDecisionType;
          permitOutcome = permitOutcome === null ? effect : mostRestrictive(permitOutcome, effect);
          if (!denyMatched) { matchedPolicyId = policy.id; matchedPolicyVersion = version; }
          obligations = { ...obligations, ...(rule.obligations || {}) };
          if (effect === 'STEP_UP_AUTHENTICATION') obligations.enforceMfaStepUp = true;
          if (effect === 'ALLOW_RESTRICTED') obligations.enforceReadOnly = true;
          reasons.push(`Rule "${rule.name}" of policy "${policy.name}" (v${version}) matched (${effect})`);
          reasonDetails.push({ code: 'POLICY_PERMIT_RULE_MATCHED', outcome: effect, params: { policyId: policy.id, policyName: policy.name, version, ruleId: rule.ruleId, ruleName: rule.name, effect }, text: reasons[reasons.length - 1] });
          if (policy.ruleCombiningAlgorithm === 'FIRST_APPLICABLE') break;
        }
      }
    }

    let policyOutcome: ZtnaDecisionType;
    if (denyMatched) policyOutcome = 'DENY';
    else if (permitOutcome !== null) policyOutcome = permitOutcome;
    else {
      policyOutcome = 'DENY';
      reasons.push(applicable.length === 0 ? 'No enforced policy applies to this application (deny by default)' : 'No policy rule permitted this request (deny by default)');
      reasonDetails.push({ code: applicable.length === 0 ? 'NO_APPLICABLE_POLICY' : 'NO_PERMITTING_RULE', outcome: 'DENY', params: { applicablePolicies: applicable.length }, text: reasons[reasons.length - 1] });
    }
    const decision = mostRestrictive(baseline, policyOutcome);
    trace.push({ step: 'COMBINING', attribute: 'decision', value: decision, source: PDP_ENGINE_VERSION, observedAt: nowIso, freshnessSeconds: null, result: 'INFO', detail: `most-restrictive(baseline=${baseline}, policy=${policyOutcome})` });
    if (decision === 'DENY') obligations = {};
    return { decision, reasons, reasonDetails, policySet: policySetRefs, trace, obligations, matchedPolicyId, matchedPolicyVersion };
  }

  /** Evaluates with an explicit policy set; never records. Used by tests and what-if replay. */
  public evaluateWithPolicySet(request: PolicyEvaluationRequest, policySet: EffectivePolicy[]): DecisionCore {
    return this.decide(this.loadContext(request), policySet);
  }

  public async evaluateAccess(request: PolicyEvaluationRequest): Promise<ZtnaAccessDecision> {
    const startTime = performance.now();
    const { tenantId, userId, applicationId, deviceId, isSimulation = false } = request;
    const nowIso = new Date().toISOString();
    const ctx = this.loadContext(request);
    const enforced = resolveEnforcedPolicies(tenantId);
    const core = this.decide(ctx, enforced);
    const durationMs = Math.round((performance.now() - startTime) * 1000) / 1000;
    const inputSnapshot = snapshotInputs(ctx);

    // Shadow evaluation of MONITOR policies (logged, never enforced). Excluded from latency.
    const shadowEvaluations = resolveMonitorPolicies(tenantId)
      .filter(m => m.policy.applicationIds.includes('*') || m.policy.applicationIds.includes(applicationId))
      .map(m => {
        const shadow = this.decide(ctx, withCandidate(enforced, m));
        return { policyId: m.policy.id, version: m.version, decision: shadow.decision, differsFromEnforced: shadow.decision !== core.decision };
      });

    const decisionRecord: ZtnaAccessDecision = {
      decisionId: `dec-${crypto.randomUUID()}`,
      correlationId: `req-${crypto.randomUUID()}`,
      tenantId,
      subjectUserId: userId,
      deviceId: deviceId || undefined,
      applicationId,
      policyId: core.matchedPolicyId,
      policyVersion: core.matchedPolicyVersion,
      engineVersion: PDP_ENGINE_VERSION,
      decision: core.decision,
      obligations: core.obligations,
      reasons: core.reasons,
      machineReadableCode: `DEC_${core.decision}${isSimulation ? '_SIMULATED' : ''}`,
      evaluatedContext: {
        identity: {
          email: ctx.identity?.userEmail || 'UNKNOWN',
          riskLevel: ctx.identity?.identityRiskLevel || 'UNKNOWN',
          // Session-level MFA verification is not observable by the PDP yet; never claimed.
          mfaVerified: false,
          groups: ctx.identity?.groups || [],
        },
        device: {
          postureStatus: ctx.device?.postureStatus || 'UNVERIFIED',
          isEncrypted: ctx.device?.isEncrypted === true,
          edrActive: ctx.device?.endpointProtectionActive === true,
          freshnessSeconds: ctx.deviceFreshnessSeconds ?? -1,
        },
        network: {
          sourceIp: ctx.sourceIp || 'UNKNOWN',
          country: ctx.country || 'UNKNOWN',
          networkTrustLevel: 'UNCLASSIFIED',
        },
      },
      request: { userId, applicationId, deviceId: deviceId || undefined, sourceIp: ctx.sourceIp || undefined, country: ctx.country || undefined },
      shadowEvaluations,
      reasonDetails: core.reasonDetails,
      inputSnapshot,
      inputDigest: crypto.createHash('sha256').update(JSON.stringify(inputSnapshot)).digest('hex'),
      policySet: core.policySet,
      combiningAlgorithm: PDP_COMBINING_ALGORITHM,
      recordSchemaVersion: DECISION_RECORD_SCHEMA_VERSION,
      trace: core.trace,
      isSimulation,
      evaluationLatencyMs: durationMs,
      evaluatedAt: nowIso,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };

    if (!isSimulation) {
      ztnaRepository.recordDecision(tenantId, decisionRecord);
      // P1 item 7: explanation is built asynchronously from the recorded row (the row is the
      // outbox entry). Never awaited, never able to change or delay the decision.
      if (decisionRecordedHooks.length && process.env.SKANDA_ZTNA_EXPLAIN_ON_DECISION !== 'off') {
        const id = decisionRecord.decisionId;
        setImmediate(() => { for (const h of decisionRecordedHooks) { try { h(tenantId, id); } catch { /* recorded as EXPLANATION_PENDING; swept later */ } } });
      }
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
