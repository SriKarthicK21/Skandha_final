// ============================================================================
// SKANDA ZTNA — GOLDEN DECISION CORPUS (P1 item 7, decision equivalence)
// Path: tests/ztna/decisionCorpus.ts
//
// Hand-authored requests whose EXPECTED outcomes are derived from the documented
// PDP semantics (deny by default; most-restrictive combination of baseline checks
// and policy outcome; DENY rule = deny unless its conditions hold; FIRST_APPLICABLE
// stops at the first matching permit rule). Expectations are NOT generated from the
// engine's output. Synthetic data only.
// ============================================================================
import { ztnaRepository } from '../../server/repositories/ZtnaRepository.js';
import { enableZtna, addIdentity, addDevice, addApp, publishPolicy, newTenant, ALLOW_MANAGED_RULE, ADMIN, ADMIN2, denyUnknownCase } from './helpers.js';
import { ztnaPolicyService } from '../../server/services/ztna/ZtnaPolicyService.js';
import { ZtnaDecisionType, ZtnaPolicyRule } from '../../src/types/ztnaTypes.js';
import type { PolicyEvaluationRequest } from '../../server/services/ztna/ZtnaPolicyEngine.js';

export interface CorpusCase {
  id: string;
  name: string;
  /** Builds tenant state through the real services and returns the request. */
  setup: () => PolicyEvaluationRequest;
  expected: {
    decision: ZtnaDecisionType;
    /** Substrings that must each appear in at least one recorded reason. */
    reasonIncludes: string[];
    /** Name of the deciding policy, or null when no policy decided. */
    decidingPolicy: string | null;
    obligations?: Record<string, unknown>;
    /** Rule IDs that must have NO trace entry (not reached). */
    rulesNotReached?: string[];
  };
}

const GROUP_ONLY: ZtnaPolicyRule = { ruleId: 'r-group', name: 'Engineers', description: '', priority: 10, effect: 'ALLOW', conditions: { allowedUserGroups: ['grp-eng'] }, obligations: {} };

function base(opts: { publish?: boolean; rules?: ZtnaPolicyRule[]; sensitivity?: string } = {}) {
  const t = newTenant('gold');
  enableZtna(t);
  addIdentity(t, 'u1');
  addDevice(t, 'd1', 'u1');
  const app = addApp(t, 'Finance ERP', opts.sensitivity || 'CONFIDENTIAL');
  if (opts.publish !== false) publishPolicy(t, [app.id], opts.rules || [ALLOW_MANAGED_RULE]);
  return { t, app };
}
const setIdentity = (t: string, patch: Record<string, unknown>) => {
  const idn = ztnaRepository.getIdentityLinkByUserId(t, 'u1')!;
  ztnaRepository.upsertIdentityLink(t, { ...idn, ...patch } as any);
};
const setDevice = (t: string, patch: Record<string, unknown>) => {
  const d = ztnaRepository.getDevicePostureByDeviceId(t, 'd1')!;
  ztnaRepository.upsertDevicePosture(t, { ...d, ...patch } as any);
};
const STALE = () => new Date(Date.now() - 10 * 3600e3).toISOString();

export const DECISION_CORPUS: CorpusCase[] = [
  { id: 'G01', name: 'Healthy user, compliant bound device, matching rule', setup: () => { const { t, app } = base(); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'IN' }; },
    expected: { decision: 'ALLOW', reasonIncludes: ['matched (ALLOW)'], decidingPolicy: 'Test policy', obligations: { maxSessionDurationMinutes: 240 } } },
  { id: 'G02', name: 'No enforced policy for the application', setup: () => { const { t, app } = base({ publish: false }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['No enforced policy applies'], decidingPolicy: null } },
  { id: 'G03', name: 'Enforced policy, no rule permits', setup: () => { const { t, app } = base({ rules: [{ ...GROUP_ONLY, conditions: { allowedUserGroups: ['grp-finance-only'] } }] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['No policy rule permitted'], decidingPolicy: null } },
  { id: 'G04', name: 'Unknown identity using another user\'s device', setup: () => { const { t, app } = base(); return { tenantId: t, userId: 'ghost', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Identity not registered', 'not bound to the requesting user', 'No policy rule permitted'], decidingPolicy: null } },
  { id: 'G05', name: 'Suspended account with HIGH risk stays DENY', setup: () => { const { t, app } = base(); setIdentity(t, { accountStatus: 'SUSPENDED', identityRiskLevel: 'HIGH', currentRiskScore: 80 }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['User account is SUSPENDED', 'Identity risk is HIGH'], decidingPolicy: null } },
  { id: 'G06', name: 'CRITICAL identity risk', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setIdentity(t, { identityRiskLevel: 'CRITICAL', currentRiskScore: 95 }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Identity risk is CRITICAL'], decidingPolicy: 'Test policy' } },
  { id: 'G07', name: 'HIGH identity risk, otherwise permitted ⇒ step-up', setup: () => { const { t, app } = base({ rules: [{ ...GROUP_ONLY, conditions: { requireDiskEncryption: true } }] }); setIdentity(t, { identityRiskLevel: 'HIGH', currentRiskScore: 80 }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'STEP_UP_AUTHENTICATION', reasonIncludes: ['Identity risk is HIGH', 'matched (ALLOW)'], decidingPolicy: 'Test policy' } },
  { id: 'G08', name: 'Unknown identity risk level fails closed', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setIdentity(t, { identityRiskLevel: 'BOGUS' }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Identity risk level unknown'], decidingPolicy: 'Test policy' } },
  { id: 'G09', name: 'Unregistered application', setup: () => { const { t } = base(); return { tenantId: t, userId: 'u1', applicationId: 'app-does-not-exist', deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['application does not exist', 'No enforced policy applies'], decidingPolicy: null } },
  { id: 'G10', name: 'Non-public application without a device', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); return { tenantId: t, userId: 'u1', applicationId: app.id }; },
    expected: { decision: 'DENY', reasonIncludes: ['requires a registered device'], decidingPolicy: 'Test policy' } },
  { id: 'G11', name: 'Device ID not registered', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd-unknown' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Device not registered'], decidingPolicy: 'Test policy' } },
  { id: 'G12', name: 'Device bound to another user', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); addIdentity(t, 'u2'); return { tenantId: t, userId: 'u2', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['not bound to the requesting user'], decidingPolicy: 'Test policy' } },
  { id: 'G13', name: 'Quarantined device', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setDevice(t, { postureStatus: 'QUARANTINED' }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Device is QUARANTINED'], decidingPolicy: 'Test policy' } },
  { id: 'G14', name: 'Stale device telemetry ⇒ remediation', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setDevice(t, { sourceAttestationTimestamp: STALE() }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'REQUIRE_DEVICE_REMEDIATION', reasonIncludes: ['telemetry is stale'], decidingPolicy: 'Test policy' } },
  { id: 'G15', name: 'Non-compliant device ⇒ remediation', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setDevice(t, { postureStatus: 'NON_COMPLIANT', failedConditions: ['Disk encryption disabled'] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'REQUIRE_DEVICE_REMEDIATION', reasonIncludes: ['Device is non-compliant: Disk encryption disabled'], decidingPolicy: 'Test policy' } },
  { id: 'G16', name: 'Unverified device posture fails closed', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setDevice(t, { postureStatus: 'UNVERIFIED' }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Device posture is UNVERIFIED'], decidingPolicy: 'Test policy' } },
  { id: 'G17', name: 'DENY rule (geo) matched', setup: () => { const { t, app } = base({ rules: [ALLOW_MANAGED_RULE, { ruleId: 'r-geo', name: 'Block outside IN', description: '', priority: 1, effect: 'DENY', conditions: { allowedCountries: ['IN'] }, obligations: {} }] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1', country: 'US' }; },
    expected: { decision: 'DENY', reasonIncludes: ['Denied by policy "Test policy" (v1) rule "Block outside IN"'], decidingPolicy: 'Test policy' } },
  { id: 'G18', name: 'ALLOW_RESTRICTED rule', setup: () => { const { t, app } = base({ rules: [{ ...GROUP_ONLY, effect: 'ALLOW_RESTRICTED' }] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'ALLOW_RESTRICTED', reasonIncludes: ['matched (ALLOW_RESTRICTED)'], decidingPolicy: 'Test policy', obligations: { enforceReadOnly: true } } },
  { id: 'G19', name: 'STEP_UP_AUTHENTICATION rule', setup: () => { const { t, app } = base({ rules: [{ ...GROUP_ONLY, effect: 'STEP_UP_AUTHENTICATION' }] }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'STEP_UP_AUTHENTICATION', reasonIncludes: ['matched (STEP_UP_AUTHENTICATION)'], decidingPolicy: 'Test policy', obligations: { enforceMfaStepUp: true } } },
  { id: 'G20', name: 'FIRST_APPLICABLE stops at the first matching permit rule', setup: () => {
      const t = newTenant('gold'); enableZtna(t); addIdentity(t, 'u1'); addDevice(t, 'd1', 'u1'); const app = addApp(t);
      const d = ztnaPolicyService.createDraft(t, { name: 'First match', applicationIds: [app.id], ruleCombiningAlgorithm: 'FIRST_APPLICABLE', rules: [{ ...GROUP_ONLY, ruleId: 'r-first', priority: 1 }, { ...GROUP_ONLY, ruleId: 'r-second', priority: 2, effect: 'ALLOW_RESTRICTED' }], testCases: [denyUnknownCase(app.id)] }, ADMIN);
      ztnaPolicyService.transition(t, d.id, 'SIMULATE', ADMIN, 'corpus setup');
      ztnaPolicyService.transition(t, d.id, 'MONITOR', ADMIN2, 'corpus setup');
      ztnaPolicyService.transition(t, d.id, 'ENFORCE', ADMIN2, 'corpus setup');
      return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' };
    },
    expected: { decision: 'ALLOW', reasonIncludes: ['Rule "Engineers" of policy "First match" (v1) matched (ALLOW)'], decidingPolicy: 'First match', rulesNotReached: ['r-second'] } },
  { id: 'G21', name: 'Conflict: one policy permits, another denies ⇒ DENY', setup: () => {
      const { t, app } = base({ rules: [GROUP_ONLY] });
      publishPolicy(t, [app.id], [{ ruleId: 'r-block', name: 'Block all', description: '', priority: 1, effect: 'DENY', conditions: {}, obligations: {} }]);
      return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' };
    },
    expected: { decision: 'DENY', reasonIncludes: ['matched (ALLOW)', 'rule "Block all"'], decidingPolicy: 'Test policy' } },
  { id: 'G22', name: 'Public application without device', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY], sensitivity: 'PUBLIC' }); return { tenantId: t, userId: 'u1', applicationId: app.id }; },
    expected: { decision: 'ALLOW', reasonIncludes: ['matched (ALLOW)'], decidingPolicy: 'Test policy' } },
  { id: 'G23', name: 'Multiple reasons: stale device and HIGH risk', setup: () => { const { t, app } = base({ rules: [GROUP_ONLY] }); setDevice(t, { sourceAttestationTimestamp: STALE() }); setIdentity(t, { identityRiskLevel: 'HIGH', currentRiskScore: 70 }); return { tenantId: t, userId: 'u1', applicationId: app.id, deviceId: 'd1' }; },
    expected: { decision: 'REQUIRE_DEVICE_REMEDIATION', reasonIncludes: ['Identity risk is HIGH', 'telemetry is stale'], decidingPolicy: 'Test policy' } },
];

/** Canonical form of an engine result for byte-level before/after comparison. */
export function canonicalCore(core: { decision: string; reasons: string[]; obligations: Record<string, unknown>; trace?: any[]; matchedPolicyId?: string; policyId?: string; matchedPolicyVersion?: number; policyVersion?: number }, policyNames: Map<string, string>) {
  const pid = core.matchedPolicyId ?? core.policyId ?? 'NONE';
  return {
    decision: core.decision,
    reasons: core.reasons,
    obligations: core.obligations,
    decidingPolicy: pid === 'NONE' ? null : (policyNames.get(pid) || 'UNKNOWN'),
    decidingVersion: core.matchedPolicyVersion ?? core.policyVersion ?? 0,
    trace: (core.trace || []).map(e => ({
      step: e.step, policy: e.policyId ? policyNames.get(e.policyId) : undefined, ruleId: e.ruleId, attribute: e.attribute,
      value: e.attribute === 'device.boundToUser' || typeof e.value !== 'string' || !/^\d{4}-/.test(e.value) ? e.value : '<ts>',
      source: e.source, result: e.result, detail: e.detail,
    })),
  };
}
