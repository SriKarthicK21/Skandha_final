// ============================================================================
// SKANDA ZTNA — POLICY AUTHORING & PUBLICATION SERVICE
// Path: server/services/ztna/ZtnaPolicyService.ts
//
// ZTNA-008: rules are validated and persisted exactly as authored, hashed over
// canonical content, and published as an immutable version snapshot.
// Separation of duties: the author can never publish their own policy
// (compared by user ID, then e-mail). Step-up MFA is enforced at the route.
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository, ZtnaRepository } from '../../repositories/ZtnaRepository.js';
import { enterpriseAuditService } from '../EnterpriseAuditService.js';
import { validatePolicyRules } from './ZtnaPolicyEngine.js';
import { ZtnaError, ZtnaActor, sameActor } from './ZtnaErrors.js';
import { ZtnaPolicy, ZtnaPolicyRule } from '../../../src/types/ztnaTypes.js';

const ALGORITHMS = new Set(['DENY_OVERRIDES', 'FIRST_APPLICABLE']);

export class ZtnaPolicyService {
  private static instance: ZtnaPolicyService;
  public static getInstance(): ZtnaPolicyService {
    if (!ZtnaPolicyService.instance) ZtnaPolicyService.instance = new ZtnaPolicyService();
    return ZtnaPolicyService.instance;
  }

  public createDraft(tenantId: string, body: any, author: ZtnaActor): ZtnaPolicy {
    if (!body || typeof body !== 'object') throw new ZtnaError('VALIDATION_ERROR', 'Policy payload must be an object');
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 3 || name.length > 200) throw new ZtnaError('VALIDATION_ERROR', 'Policy name (3–200 chars) is required');
    const algorithm = body.ruleCombiningAlgorithm ?? 'DENY_OVERRIDES';
    if (!ALGORITHMS.has(algorithm)) throw new ZtnaError('VALIDATION_ERROR', `ruleCombiningAlgorithm must be one of ${[...ALGORITHMS].join(', ')}`);
    const applicationIds = body.applicationIds;
    if (!Array.isArray(applicationIds) || applicationIds.length === 0 || !applicationIds.every((a: unknown) => typeof a === 'string' && a)) {
      throw new ZtnaError('VALIDATION_ERROR', 'applicationIds must be a non-empty array of application IDs (or ["*"])');
    }
    for (const id of applicationIds) {
      if (id !== '*' && !ztnaRepository.getApplicationById(tenantId, id)) {
        throw new ZtnaError('VALIDATION_ERROR', `Application '${id}' is not registered in this tenant`);
      }
    }
    const rules: ZtnaPolicyRule[] = body.rules ?? [];
    const errors = validatePolicyRules(rules);
    if (errors.length) throw new ZtnaError('VALIDATION_ERROR', `Invalid policy rules: ${errors.join('; ')}`);

    const now = new Date().toISOString();
    const policy: ZtnaPolicy = {
      id: `pol-${crypto.randomUUID()}`,
      tenantId,
      name,
      description: typeof body.description === 'string' ? body.description.slice(0, 2000) : '',
      applicationIds,
      currentVersion: 1,
      status: 'DRAFT',
      ruleCombiningAlgorithm: algorithm,
      authorUserId: author.userId,
      authorEmail: author.email,
      hashSignature: '',
      rules: rules.map(r => ({ ruleId: r.ruleId, name: r.name, description: r.description || '', priority: r.priority, effect: r.effect, conditions: r.conditions || {}, obligations: r.obligations || {} })),
      createdAt: now,
      updatedAt: now,
    };
    const saved = ztnaRepository.insertPolicy(tenantId, policy);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_POLICY_DRAFT_CREATED', entity: 'ZTNA_POLICY', entityId: saved.id,
      actor: author.email, actorRole: 'ZTNA_POLICY_ADMIN', newState: { hash: saved.hashSignature, version: saved.currentVersion, rules: saved.rules.length },
    });
    return saved;
  }

  public publish(tenantId: string, policyId: string, approver: ZtnaActor): ZtnaPolicy {
    const policy = ztnaRepository.getPolicyById(tenantId, policyId);
    if (!policy) throw new ZtnaError('NOT_FOUND', 'Policy not found');
    if (policy.legacyUnverified) throw new ZtnaError('INVALID_STATE', 'Legacy policy has no persisted rules and cannot be published; re-author it');
    if (policy.status !== 'DRAFT' && policy.status !== 'IN_REVIEW') throw new ZtnaError('INVALID_STATE', `Policy is ${policy.status}; only DRAFT or IN_REVIEW policies can be published`);
    if (sameActor({ userId: policy.authorUserId, email: policy.authorEmail }, approver)) {
      throw new ZtnaError('SOD_VIOLATION', 'Separation of duties: a policy author cannot publish their own policy');
    }
    if (policy.rules.length === 0) throw new ZtnaError('VALIDATION_ERROR', 'A policy must contain at least one rule to be published');
    const errors = validatePolicyRules(policy.rules);
    if (errors.length) throw new ZtnaError('VALIDATION_ERROR', `Invalid policy rules: ${errors.join('; ')}`);
    const expectedHash = ZtnaRepository.hashPolicyContent(policy);
    if (policy.hashSignature && policy.hashSignature !== expectedHash) {
      throw new ZtnaError('CONFLICT', 'Policy content hash mismatch: stored rules differ from the reviewed draft');
    }
    const published = ztnaRepository.markPolicyPublished(tenantId, policy, approver);
    enterpriseAuditService.recordAuditLog({
      tenantId, action: 'ZTNA_POLICY_PUBLISHED', entity: 'ZTNA_POLICY', entityId: published.id,
      actor: approver.email, actorRole: 'ZTNA_POLICY_ADMIN',
      newState: { version: published.currentVersion, hash: published.hashSignature, author: policy.authorUserId },
    });
    return published;
  }
}

export const ztnaPolicyService = ZtnaPolicyService.getInstance();
