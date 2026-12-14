// ============================================================================
// SKANDA ZTNA — POLICY LIFECYCLE SERVICE (ZTNA-008, P1 item 6)
// Path: server/services/ztna/ZtnaPolicyService.ts
//
// Lifecycle (ADR-009):  DRAFT → SIMULATE → MONITOR (shadow) → ENFORCE → RETIRED
//  - Rules are validated and stored exactly as authored, hashed over canonical content.
//  - Leaving DRAFT freezes the version as an immutable snapshot; later edits create
//    the next version while the previously enforced version keeps being enforced.
//  - Gates: lint must have no ERROR (SIMULATE+); at least one test case and all
//    passing (MONITOR, ENFORCE); approver ≠ author (MONITOR, ENFORCE); the promoted
//    content must match the snapshot hash. Step-up MFA is enforced at the route.
//  - Rollback restores a previously enforced version (reason + step-up, audited).
//  - What-if replays recorded decisions against a candidate version — simulation only.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository, ZtnaRepository } from '../../repositories/ZtnaRepository.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import {
  validatePolicyRules, ztnaPolicyEngine, resolveEnforcedPolicies, withCandidate, lifecycleStatus, EffectivePolicy,
} from './ZtnaPolicyEngine.js';
import { lintPolicy } from './ZtnaPolicyLint.js';
import { ZtnaError, ZtnaActor, sameActor } from './ZtnaErrors.js';
import {
  ZtnaPolicy, ZtnaPolicyRule, ZtnaPolicyStatus, ZtnaPolicyTestCase, ZtnaPolicyTestResult, ZtnaPolicyLintFinding,
  ZtnaPolicyTransition, ZtnaDecisionType,
} from '../../../src/types/ztnaTypes.js';

const ALGORITHMS = new Set(['DENY_OVERRIDES', 'FIRST_APPLICABLE']);
const DECISIONS: ZtnaDecisionType[] = ['ALLOW', 'DENY', 'STEP_UP_AUTHENTICATION', 'REQUIRE_DEVICE_REMEDIATION', 'REQUIRE_APPROVAL', 'ALLOW_RESTRICTED'];

/** Allowed lifecycle moves (target ← from). */
const ALLOWED: Record<'SIMULATE' | 'MONITOR' | 'ENFORCE' | 'RETIRED' | 'DRAFT', ZtnaPolicyStatus[]> = {
  SIMULATE: ['DRAFT'],
  MONITOR: ['SIMULATE'],
  ENFORCE: ['MONITOR'],
  RETIRED: ['ENFORCE', 'MONITOR', 'SIMULATE', 'DRAFT'],
  DRAFT: ['SIMULATE', 'MONITOR'],
};
export type PolicyTransitionTarget = keyof typeof ALLOWED;
/** Transitions that change what is enforced or shadow-evaluated require step-up MFA at the route. */
export const STEP_UP_TARGETS = new Set<PolicyTransitionTarget>(['MONITOR', 'ENFORCE', 'RETIRED']);

function str(v: unknown, max = 200): string | undefined {
  return typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined;
}

export function validateTestCases(tenantId: string, raw: unknown): ZtnaPolicyTestCase[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.length > 100) throw new ZtnaError('VALIDATION_ERROR', 'testCases must be an array (max 100)');
  return raw.map((tc: any, i) => {
    const name = str(tc?.name);
    const userId = str(tc?.request?.userId);
    const applicationId = str(tc?.request?.applicationId);
    if (!name || !userId || !applicationId) throw new ZtnaError('VALIDATION_ERROR', `testCases[${i}] needs name, request.userId and request.applicationId`);
    if (!DECISIONS.includes(tc?.expectedDecision)) throw new ZtnaError('VALIDATION_ERROR', `testCases[${i}].expectedDecision must be one of ${DECISIONS.join(', ')}`);
    return {
      id: str(tc?.id, 100) || `tc-${crypto.randomUUID()}`,
      name,
      request: { userId, applicationId, deviceId: str(tc?.request?.deviceId), sourceIp: str(tc?.request?.sourceIp, 64), country: str(tc?.request?.country, 2) },
      expectedDecision: tc.expectedDecision,
    };
  });
}

export interface RuleDiff {
  ruleId: string;
  change: 'ADDED' | 'REMOVED' | 'CHANGED';
  name: string;
  fields?: Array<{ field: string; from: unknown; to: unknown }>;
}

export function diffRules(from: ZtnaPolicyRule[], to: ZtnaPolicyRule[]): RuleDiff[] {
  const out: RuleDiff[] = [];
  const a = new Map(from.map(r => [r.ruleId, r]));
  const b = new Map(to.map(r => [r.ruleId, r]));
  for (const [id, r] of b) if (!a.has(id)) out.push({ ruleId: id, change: 'ADDED', name: r.name });
  for (const [id, r] of a) if (!b.has(id)) out.push({ ruleId: id, change: 'REMOVED', name: r.name });
  for (const [id, r1] of a) {
    const r2 = b.get(id);
    if (!r2) continue;
    const fields: RuleDiff['fields'] = [];
    for (const f of ['name', 'effect', 'priority', 'description'] as const) if (r1[f] !== r2[f]) fields.push({ field: f, from: r1[f], to: r2[f] });
    const keys = new Set([...Object.keys(r1.conditions || {}), ...Object.keys(r2.conditions || {})]);
    for (const k of keys) {
      const v1 = (r1.conditions as any)?.[k], v2 = (r2.conditions as any)?.[k];
      if (JSON.stringify(v1) !== JSON.stringify(v2)) fields.push({ field: `conditions.${k}`, from: v1 ?? null, to: v2 ?? null });
    }
    const okeys = new Set([...Object.keys(r1.obligations || {}), ...Object.keys(r2.obligations || {})]);
    for (const k of okeys) {
      const v1 = (r1.obligations as any)?.[k], v2 = (r2.obligations as any)?.[k];
      if (JSON.stringify(v1) !== JSON.stringify(v2)) fields.push({ field: `obligations.${k}`, from: v1 ?? null, to: v2 ?? null });
    }
    if (fields.length) out.push({ ruleId: id, change: 'CHANGED', name: r2.name, fields });
  }
  return out;
}

export class ZtnaPolicyService {
  private static instance: ZtnaPolicyService;
  public static getInstance(): ZtnaPolicyService {
    if (!ZtnaPolicyService.instance) ZtnaPolicyService.instance = new ZtnaPolicyService();
    return ZtnaPolicyService.instance;
  }

  private load(tenantId: string, policyId: string): ZtnaPolicy {
    const policy = ztnaRepository.getPolicyById(tenantId, policyId);
    if (!policy) throw new ZtnaError('NOT_FOUND', 'Policy not found');
    if (policy.legacyUnverified) throw new ZtnaError('INVALID_STATE', 'Legacy policy has no persisted rules and cannot be changed or promoted; re-author it');
    return policy;
  }

  private validateContent(tenantId: string, body: any, existing?: ZtnaPolicy) {
    const name = body.name !== undefined ? (typeof body.name === 'string' ? body.name.trim() : '') : existing?.name || '';
    if (name.length < 3 || name.length > 200) throw new ZtnaError('VALIDATION_ERROR', 'Policy name (3–200 chars) is required');
    const algorithm = body.ruleCombiningAlgorithm ?? existing?.ruleCombiningAlgorithm ?? 'DENY_OVERRIDES';
    if (!ALGORITHMS.has(algorithm)) throw new ZtnaError('VALIDATION_ERROR', `ruleCombiningAlgorithm must be one of ${[...ALGORITHMS].join(', ')}`);
    const applicationIds = body.applicationIds ?? existing?.applicationIds;
    if (!Array.isArray(applicationIds) || applicationIds.length === 0 || !applicationIds.every((a: unknown) => typeof a === 'string' && a)) {
      throw new ZtnaError('VALIDATION_ERROR', 'applicationIds must be a non-empty array of application IDs (or ["*"])');
    }
    for (const id of applicationIds) {
      if (id !== '*' && !ztnaRepository.getApplicationById(tenantId, id)) {
        throw new ZtnaError('VALIDATION_ERROR', `Application '${id}' is not registered in this tenant`);
      }
    }
    const rules: ZtnaPolicyRule[] = body.rules ?? existing?.rules ?? [];
    const errors = validatePolicyRules(rules);
    if (errors.length) throw new ZtnaError('VALIDATION_ERROR', `Invalid policy rules: ${errors.join('; ')}`);
    const testCases = body.testCases !== undefined ? validateTestCases(tenantId, body.testCases) : existing?.testCases || [];
    const description = body.description !== undefined ? (typeof body.description === 'string' ? body.description.slice(0, 2000) : '') : existing?.description || '';
    return {
      name, algorithm, applicationIds, description, testCases,
      rules: rules.map(r => ({ ruleId: r.ruleId, name: r.name, description: r.description || '', priority: r.priority, effect: r.effect, conditions: r.conditions || {}, obligations: r.obligations || {} })),
    };
  }

  public createDraft(tenantId: string, body: any, author: ZtnaActor): ZtnaPolicy {
    if (!body || typeof body !== 'object') throw new ZtnaError('VALIDATION_ERROR', 'Policy payload must be an object');
    const c = this.validateContent(tenantId, body);
    const now = new Date().toISOString();
    const policy: ZtnaPolicy = {
      id: `pol-${crypto.randomUUID()}`,
      tenantId,
      name: c.name,
      description: c.description,
      applicationIds: c.applicationIds,
      currentVersion: 1,
      status: 'DRAFT',
      enforcedVersion: null,
      testCases: c.testCases,
      ruleCombiningAlgorithm: c.algorithm,
      authorUserId: author.userId,
      authorEmail: author.email,
      hashSignature: '',
      rules: c.rules,
      createdAt: now,
      updatedAt: now,
    };
    const saved = ztnaRepository.insertPolicy(tenantId, policy);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_POLICY_DRAFT_CREATED', entity: 'ZTNA_POLICY', entityId: saved.id,
      actor: author.email, actorRole: 'ZTNA_POLICY_ADMIN', newState: { hash: saved.hashSignature, version: saved.currentVersion, rules: saved.rules.length, testCases: saved.testCases?.length || 0 },
    });
    return saved;
  }

  /**
   * Edits content. A version that has left DRAFT is immutable: editing it creates the
   * next version in DRAFT, while any enforced version keeps being enforced. The editor
   * becomes the author of the new version (for separation of duties).
   */
  public updateDraft(tenantId: string, policyId: string, body: any, editor: ZtnaActor): ZtnaPolicy {
    const existing = this.load(tenantId, policyId);
    if (!body || typeof body !== 'object') throw new ZtnaError('VALIDATION_ERROR', 'Policy payload must be an object');
    const c = this.validateContent(tenantId, body, existing);
    const frozen = !!ztnaRepository.getPolicyVersionSnapshot(tenantId, policyId, existing.currentVersion) || lifecycleStatus(existing) !== 'DRAFT';
    const updated: ZtnaPolicy = {
      ...existing,
      name: c.name,
      description: c.description,
      applicationIds: c.applicationIds,
      ruleCombiningAlgorithm: c.algorithm,
      rules: c.rules,
      testCases: c.testCases,
      currentVersion: frozen ? existing.currentVersion + 1 : existing.currentVersion,
      status: 'DRAFT',
      authorUserId: editor.userId,
      authorEmail: editor.email,
      enforcedVersion: existing.enforcedVersion ?? (lifecycleStatus(existing) === 'ENFORCE' ? existing.currentVersion : null),
    };
    const saved = ztnaRepository.savePolicy(tenantId, updated);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_POLICY_EDITED', entity: 'ZTNA_POLICY', entityId: policyId, actor: editor.email, actorRole: 'ZTNA_POLICY_ADMIN',
      previousState: { version: existing.currentVersion, status: existing.status, hash: existing.hashSignature },
      newState: { version: saved.currentVersion, status: saved.status, hash: saved.hashSignature, newVersionCreated: frozen },
    });
    return saved;
  }

  public lint(tenantId: string, policyId: string): ZtnaPolicyLintFinding[] {
    return lintPolicy(tenantId, this.load(tenantId, policyId));
  }

  /** Runs the policy's test cases with this version substituted into the enforced set. Never recorded. */
  public runTests(tenantId: string, policyId: string): { policyId: string; version: number; passed: number; total: number; results: ZtnaPolicyTestResult[] } {
    const policy = this.load(tenantId, policyId);
    const candidate: EffectivePolicy = { policy, version: policy.currentVersion, rules: policy.rules };
    const set = withCandidate(resolveEnforcedPolicies(tenantId), candidate);
    const results = (policy.testCases || []).map(tc => {
      const out = ztnaPolicyEngine.evaluateWithPolicySet({ tenantId, ...tc.request }, set);
      return { testCaseId: tc.id, name: tc.name, expectedDecision: tc.expectedDecision, actualDecision: out.decision, passed: out.decision === tc.expectedDecision, reasons: out.reasons };
    });
    return { policyId, version: policy.currentVersion, passed: results.filter(r => r.passed).length, total: results.length, results };
  }

  public transition(tenantId: string, policyId: string, target: PolicyTransitionTarget, actor: ZtnaActor, reason: unknown): ZtnaPolicy {
    const policy = this.load(tenantId, policyId); // tenant-scoped lookup first: foreign IDs are 404
    if (typeof target !== 'string' || !(target in ALLOWED)) throw new ZtnaError('VALIDATION_ERROR', `targetStatus must be one of ${Object.keys(ALLOWED).join(', ')}`);
    const why = typeof reason === 'string' && reason.trim().length >= 5 ? reason.trim().slice(0, 1000) : null;
    if (!why) throw new ZtnaError('VALIDATION_ERROR', 'A reason (min 5 characters) is required for every lifecycle transition');
    const from = lifecycleStatus(policy);
    if (!ALLOWED[target].includes(from)) {
      throw new ZtnaError('INVALID_STATE', `Cannot move a ${from} policy to ${target}; allowed from: ${ALLOWED[target].join(', ')}`);
    }

    const findings = lintPolicy(tenantId, policy);
    const lintErrors = findings.filter(f => f.severity === 'ERROR');
    let tests = { passed: 0, total: 0, results: [] as ZtnaPolicyTestResult[] };
    if (target === 'SIMULATE' || target === 'MONITOR' || target === 'ENFORCE') {
      if (lintErrors.length) throw new ZtnaError('VALIDATION_ERROR', `Lint errors block promotion: ${lintErrors.map(f => f.code).join(', ')}`);
    }
    if (target === 'MONITOR' || target === 'ENFORCE') {
      if (sameActor({ userId: policy.authorUserId, email: policy.authorEmail }, actor)) {
        throw new ZtnaError('SOD_VIOLATION', 'Separation of duties: the author of this version cannot approve its promotion');
      }
      tests = this.runTests(tenantId, policyId);
      if (tests.total === 0) throw new ZtnaError('VALIDATION_ERROR', 'At least one test case is required before MONITOR or ENFORCE');
      if (tests.passed !== tests.total) throw new ZtnaError('VALIDATION_ERROR', `Test cases failing (${tests.total - tests.passed}/${tests.total}); promotion blocked`);
      const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, policyId, policy.currentVersion);
      if (!snap || snap.hashSignature !== ZtnaRepository.hashPolicyContent(policy)) {
        throw new ZtnaError('CONFLICT', 'Policy content does not match the frozen snapshot of this version');
      }
    }

    const now = new Date().toISOString();
    if (target === 'SIMULATE') ztnaRepository.ensurePolicyVersionSnapshot(tenantId, policy, actor.userId);
    const next: ZtnaPolicy = { ...policy, status: target };
    if (target === 'ENFORCE') {
      next.enforcedVersion = policy.currentVersion;
      next.publishedByUserId = actor.userId;
      next.publishedByEmail = actor.email;
      next.publishedAt = now;
    }
    if (target === 'RETIRED') next.enforcedVersion = null;
    const saved = ztnaRepository.savePolicy(tenantId, next);
    this.recordTransition(tenantId, saved, from, target, actor, why, {
      lintErrors: lintErrors.length, lintWarnings: findings.length - lintErrors.length, testsPassed: tests.passed, testsTotal: tests.total, hash: saved.hashSignature,
    });
    return saved;
  }

  /** Backward-compatible alias: publish = promote a MONITORed version to ENFORCE. */
  public publish(tenantId: string, policyId: string, approver: ZtnaActor, reason = 'Promoted to ENFORCE via publish'): ZtnaPolicy {
    return this.transition(tenantId, policyId, 'ENFORCE', approver, reason);
  }

  /** Restores a previously enforced version as the enforced version. */
  public rollback(tenantId: string, policyId: string, toVersion: unknown, actor: ZtnaActor, reason: unknown): ZtnaPolicy {
    const policy = this.load(tenantId, policyId);
    const why = typeof reason === 'string' && reason.trim().length >= 5 ? reason.trim().slice(0, 1000) : null;
    if (!why) throw new ZtnaError('VALIDATION_ERROR', 'A rollback reason (min 5 characters) is required');
    if (typeof toVersion !== 'number' || !Number.isInteger(toVersion) || toVersion < 1) throw new ZtnaError('VALIDATION_ERROR', 'toVersion must be a positive integer');
    if (policy.enforcedVersion === toVersion) throw new ZtnaError('INVALID_STATE', `Version ${toVersion} is already enforced`);
    const snap = ztnaRepository.getPolicyVersionSnapshot(tenantId, policyId, toVersion);
    if (!snap) throw new ZtnaError('NOT_FOUND', `Version ${toVersion} has no frozen snapshot`);
    const wasEnforced = ztnaRepository.getPolicyTransitions(tenantId, policyId).some(t => t.version === toVersion && t.toStatus === 'ENFORCE')
      || snap.status === 'PUBLISHED';
    if (!wasEnforced) throw new ZtnaError('INVALID_STATE', `Version ${toVersion} was never enforced; only previously approved versions can be restored`);
    const from = lifecycleStatus(policy);
    const next: ZtnaPolicy = {
      ...policy,
      enforcedVersion: toVersion,
      // The rolled-back current version is no longer active and must go through the lifecycle again.
      status: from === 'ENFORCE' || from === 'RETIRED' ? 'DRAFT' : policy.status,
    };
    const saved = ztnaRepository.savePolicy(tenantId, next);
    this.recordTransition(tenantId, saved, from, 'ROLLBACK', actor, why, { lintErrors: 0, lintWarnings: 0, testsPassed: 0, testsTotal: 0, hash: snap.hashSignature, rolledBackToVersion: toVersion });
    return saved;
  }

  public diff(tenantId: string, policyId: string, fromVersion: string, toVersion: string) {
    const policy = this.load(tenantId, policyId);
    const resolve = (v: string): ZtnaPolicy => {
      if (v === 'current') return policy;
      if (v === 'enforced') {
        if (!policy.enforcedVersion) throw new ZtnaError('NOT_FOUND', 'No version is enforced');
        v = String(policy.enforcedVersion);
      }
      const n = Number(v);
      if (!Number.isInteger(n) || n < 1) throw new ZtnaError('VALIDATION_ERROR', `Invalid version '${v}'`);
      const snap = n === policy.currentVersion ? policy : ztnaRepository.getPolicyVersionSnapshot(tenantId, policyId, n);
      if (!snap) throw new ZtnaError('NOT_FOUND', `Version ${n} not found`);
      return snap;
    };
    const a = resolve(fromVersion);
    const b = resolve(toVersion);
    const meta: Array<{ field: string; from: unknown; to: unknown }> = [];
    if (JSON.stringify(a.applicationIds) !== JSON.stringify(b.applicationIds)) meta.push({ field: 'applicationIds', from: a.applicationIds, to: b.applicationIds });
    if (a.ruleCombiningAlgorithm !== b.ruleCombiningAlgorithm) meta.push({ field: 'ruleCombiningAlgorithm', from: a.ruleCombiningAlgorithm, to: b.ruleCombiningAlgorithm });
    return { policyId, from: a.currentVersion, to: b.currentVersion, metadata: meta, rules: diffRules(a.rules, b.rules) };
  }

  /**
   * What-if: replays recorded (non-simulated) decisions against the policy's current
   * version substituted into the enforced set, and compares with the currently enforced
   * set. Uses CURRENT identity/device/app state (not the state at the original time).
   * Simulation only — nothing is recorded or enforced.
   */
  public whatIf(tenantId: string, policyId: string, opts: { windowHours?: unknown; limit?: unknown } = {}) {
    const policy = this.load(tenantId, policyId);
    const windowHours = Math.min(Math.max(Number(opts.windowHours) || 168, 1), 24 * 90);
    const limit = Math.min(Math.max(Math.floor(Number(opts.limit) || 2000), 1), 5000);
    const since = new Date(Date.now() - windowHours * 3600 * 1000).toISOString();
    const recorded = ztnaRepository.getDecisionsSince(tenantId, since, limit);
    const enforced = resolveEnforcedPolicies(tenantId);
    const candidateSet = withCandidate(enforced, { policy, version: policy.currentVersion, rules: policy.rules });

    const transitions: Record<string, number> = {};
    const before: Record<string, number> = {};
    const after: Record<string, number> = {};
    const samples: Array<{ decisionId: string; userId: string; applicationId: string; before: ZtnaDecisionType; after: ZtnaDecisionType }> = [];
    let replayed = 0, skipped = 0, changed = 0, driftFromRecorded = 0;
    for (const d of recorded) {
      const req = d.request || (d.subjectUserId && d.applicationId ? {
        userId: d.subjectUserId, applicationId: d.applicationId, deviceId: d.deviceId,
        sourceIp: d.evaluatedContext?.network?.sourceIp !== 'UNKNOWN' ? d.evaluatedContext?.network?.sourceIp : undefined,
        country: d.evaluatedContext?.network?.country !== 'UNKNOWN' ? d.evaluatedContext?.network?.country : undefined,
      } : null);
      if (!req) { skipped++; continue; }
      const ctx = ztnaPolicyEngine.loadContext({ tenantId, ...req });
      const b = ztnaPolicyEngine.decide(ctx, enforced).decision;
      const a = ztnaPolicyEngine.decide(ctx, candidateSet).decision;
      replayed++;
      before[b] = (before[b] || 0) + 1;
      after[a] = (after[a] || 0) + 1;
      if (b !== d.decision) driftFromRecorded++;
      if (a !== b) {
        changed++;
        const key = `${b}→${a}`;
        transitions[key] = (transitions[key] || 0) + 1;
        if (samples.length < 20) samples.push({ decisionId: d.decisionId, userId: req.userId, applicationId: req.applicationId, before: b, after: a });
      }
    }
    return {
      simulation: true as const,
      policyId, version: policy.currentVersion, windowHours, replayed, skipped, changed, transitions,
      baselineOutcomes: before, candidateOutcomes: after, baselineDriftFromRecorded: driftFromRecorded, samples,
      caveat: 'SIMULATION ONLY. Recorded requests are re-evaluated with current identity, device and application state; outcomes may differ from what the original requests would have received at the time.',
    };
  }

  public history(tenantId: string, policyId: string): ZtnaPolicyTransition[] {
    this.load(tenantId, policyId);
    return ztnaRepository.getPolicyTransitions(tenantId, policyId);
  }

  private recordTransition(tenantId: string, policy: ZtnaPolicy, from: ZtnaPolicyStatus, to: ZtnaPolicyStatus | 'ROLLBACK', actor: ZtnaActor, reason: string, evidence: ZtnaPolicyTransition['evidence']) {
    ztnaRepository.insertPolicyTransition(tenantId, {
      id: `ptr-${crypto.randomUUID()}`, tenantId, policyId: policy.id, version: policy.currentVersion, fromStatus: from, toStatus: to,
      actorUserId: actor.userId, actorEmail: actor.email, reason, at: new Date().toISOString(), evidence,
    });
    enterpriseAuditService.recordAuditLog({
      tenantId, action: to === 'ROLLBACK' ? 'ZTNA_POLICY_ROLLED_BACK' : `ZTNA_POLICY_${to}`, entity: 'ZTNA_POLICY', entityId: policy.id,
      actor: actor.email, actorRole: 'ZTNA_POLICY_ADMIN', reason,
      previousState: { status: from },
      newState: { status: policy.status, version: policy.currentVersion, enforcedVersion: policy.enforcedVersion ?? null, author: policy.authorUserId, ...evidence },
    });
  }
}

export const ztnaPolicyService = ZtnaPolicyService.getInstance();
