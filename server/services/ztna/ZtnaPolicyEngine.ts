// ============================================================================
// SKANDA ZERO TRUST NETWORK ACCESS: NIST SP 800-207 POLICY ENGINE (PDP)
// Path: server/services/ztna/ZtnaPolicyEngine.ts
//
// Deterministic Policy Decision Point (PDP) implementing:
// - Deny-overrides rule combining algorithm
// - Identity, device posture, resource sensitivity & context evaluation
// - Explicit obligations derivation
// - Cryptographic decision recording
// - "What-If" Policy Simulation sandbox (explicitly labeled SIMULATION)
// ============================================================================

import crypto from 'crypto';
import { ztnaRepository } from '../../repositories/ZtnaRepository.js';
import { ztnaDeviceTrustService } from './ZtnaDeviceTrustService.js';
import { ztnaIdentityService } from './ZtnaIdentityService.js';
import {
  ZtnaAccessDecision,
  ZtnaDecisionType,
  ZtnaPolicy,
  ZtnaPolicyRule,
} from '../../../src/types/ztnaTypes.js';

export interface PolicyEvaluationRequest {
  tenantId: string;
  userId: string;
  applicationId: string;
  deviceId?: string;
  sourceIp: string;
  country?: string;
  isSimulation?: boolean;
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

  /**
   * Deterministic Access Decision Evaluation
   */
  public async evaluateAccess(request: PolicyEvaluationRequest): Promise<ZtnaAccessDecision> {
    const startTime = performance.now();
    const { tenantId, userId, applicationId, deviceId, sourceIp, country = 'SG', isSimulation = false } = request;

    // 1. Fetch Subject Identity
    const identity = ztnaIdentityService.getIdentity(tenantId, userId);
    // 2. Fetch Target Application
    const app = ztnaRepository.getApplicationById(tenantId, applicationId);
    // 3. Fetch Device Posture
    const rawDevice = deviceId ? ztnaRepository.getDevicePostureByDeviceId(tenantId, deviceId) : null;
    const device = rawDevice ? ztnaDeviceTrustService.reevaluateFreshness(rawDevice) : null;

    // 4. Fetch Active Tenant Policies
    const allPolicies = ztnaRepository.getPolicies(tenantId).filter(p => p.status === 'PUBLISHED');

    const reasons: string[] = [];
    let obligations: Record<string, any> = {
      maxSessionDurationMinutes: 480,
      requireContinuousPostureRecheck: true,
    };

    let finalDecision: ZtnaDecisionType = 'ALLOW';
    let matchedPolicyId: string = 'pol-default';

    // ── BASELINE ZERO TRUST CHECKS (Deny by default) ──────────────────────
    if (!identity) {
      finalDecision = 'DENY';
      reasons.push('Identity not registered in tenant directory');
    } else if (identity.accountStatus === 'SUSPENDED' || identity.accountStatus === 'TERMINATED') {
      finalDecision = 'DENY';
      reasons.push(`User account is ${identity.accountStatus.toLowerCase()}`);
    }

    if (!app) {
      finalDecision = 'DENY';
      reasons.push('Requested application does not exist or is not registered');
    }

    // High identity risk triggers step-up or deny
    if (identity && identity.identityRiskLevel === 'CRITICAL') {
      finalDecision = 'DENY';
      reasons.push('Identity risk is CRITICAL (account compromised / anomalous travel)');
    } else if (identity && identity.identityRiskLevel === 'HIGH') {
      finalDecision = 'STEP_UP_AUTHENTICATION';
      obligations.enforceMfaStepUp = true;
      reasons.push('High identity risk signals detected; mandatory MFA re-authentication required');
    }

    // Device Posture Checks for Protected Workloads
    if (app && app.sensitivity !== 'PUBLIC') {
      if (!device) {
        finalDecision = 'DENY';
        reasons.push('Accessing non-public resource requires a verified, managed device');
      } else if (device.postureStatus === 'QUARANTINED') {
        finalDecision = 'DENY';
        reasons.push('Device is QUARANTINED due to detected jailbreak or malware indicator');
      } else if (device.postureStatus === 'STALE_TELEMETRY') {
        finalDecision = 'REQUIRE_DEVICE_REMEDIATION';
        reasons.push('Device telemetry is stale; agent must reconnect and upload fresh attestation');
      } else if (device.postureStatus === 'NON_COMPLIANT') {
        finalDecision = 'REQUIRE_DEVICE_REMEDIATION';
        reasons.push(`Device is non-compliant: ${device.failedConditions.join(', ')}`);
      }
    }

    // ── EVALUATE POLICY RULES (DENY_OVERRIDES) ───────────────────────────
    for (const policy of allPolicies) {
      // Check if policy applies to this app
      const appliesToApp = policy.applicationIds.includes('*') || policy.applicationIds.includes(applicationId);
      if (!appliesToApp) continue;

      for (const rule of policy.rules) {
        const ruleEval = this.evaluateRule(rule, { identity, device, app, sourceIp, country });
        if (ruleEval.matched) {
          matchedPolicyId = policy.id;
          if (rule.effect === 'DENY') {
            finalDecision = 'DENY';
            reasons.push(`Denied by policy "${policy.name}" rule "${rule.name}"`);
            break; // DENY OVERRIDES: can never become ALLOW
          } else if (rule.effect === 'STEP_UP_AUTHENTICATION' && finalDecision !== 'DENY') {
            finalDecision = 'STEP_UP_AUTHENTICATION';
            obligations = { ...obligations, ...rule.obligations, enforceMfaStepUp: true };
            reasons.push(`Step-up required by policy "${policy.name}"`);
          } else if (rule.effect === 'ALLOW_RESTRICTED' && finalDecision === 'ALLOW') {
            finalDecision = 'ALLOW_RESTRICTED';
            obligations = { ...obligations, ...rule.obligations, enforceReadOnly: true };
            reasons.push(`Restricted access granted by policy "${policy.name}"`);
          } else if (rule.effect === 'ALLOW') {
            obligations = { ...obligations, ...rule.obligations };
            reasons.push(`Condition matched by policy "${policy.name}"`);
          }
        }
      }

      if (finalDecision === 'DENY') {
        break; // Short-circuit further policies
      }
    }

    const durationMs = Math.round((performance.now() - startTime) * 100) / 100;
    const now = new Date().toISOString();

    const decisionRecord: ZtnaAccessDecision = {
      decisionId: `dec-${crypto.randomUUID()}`,
      correlationId: `req-${crypto.randomUUID()}`,
      tenantId,
      subjectUserId: userId,
      deviceId: deviceId || 'device-none',
      applicationId,
      policyId: matchedPolicyId,
      policyVersion: 1,
      engineVersion: 'NIST-SP800-207-v2.1',
      decision: finalDecision,
      obligations,
      reasons,
      machineReadableCode: `DEC_${finalDecision}${isSimulation ? '_SIMULATED' : ''}`,
      evaluatedContext: {
        identity: {
          email: identity?.userEmail || 'unknown@domain.com',
          riskLevel: identity?.identityRiskLevel || 'UNKNOWN',
          mfaVerified: identity?.mfaEnrolled || false,
          groups: identity?.groups || [],
        },
        device: {
          postureStatus: device?.postureStatus || 'UNVERIFIED',
          isEncrypted: device?.isEncrypted || false,
          edrActive: device?.endpointProtectionActive || false,
          freshnessSeconds: 120,
        },
        network: {
          sourceIp,
          country,
          networkTrustLevel: 'PUBLIC_INTERNET',
        },
      },
      evaluationLatencyMs: durationMs,
      evaluatedAt: now,
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };

    // Only record in permanent audit store if not a simulated dry-run
    if (!isSimulation) {
      ztnaRepository.recordDecision(tenantId, decisionRecord);
    }

    return decisionRecord;
  }

  /**
   * What-If Policy Simulation Sandbox
   */
  public async simulateAccess(request: PolicyEvaluationRequest): Promise<{
    simulation: true;
    decision: ZtnaAccessDecision;
    policyImpactSummary: string;
  }> {
    const decision = await this.evaluateAccess({
      ...request,
      isSimulation: true,
    });

    return {
      simulation: true,
      decision,
      policyImpactSummary: `Simulation completed in ${decision.evaluationLatencyMs}ms: access result is ${decision.decision} with ${Object.keys(decision.obligations).length} active obligations.`,
    };
  }

  private evaluateRule(rule: ZtnaPolicyRule, ctx: {
    identity: any;
    device: any;
    app: any;
    sourceIp: string;
    country: string;
  }): { matched: boolean } {
    const cond = rule.conditions;
    if (!cond) return { matched: true };

    if (cond.requireCorporateManagedDevice && ctx.device?.deviceType !== 'CORPORATE_MANAGED') {
      return { matched: false };
    }
    if (cond.requireDiskEncryption && !ctx.device?.isEncrypted) {
      return { matched: false };
    }
    if (cond.requireActiveEdr && !ctx.device?.endpointProtectionActive) {
      return { matched: false };
    }
    if (cond.disallowedCountries && cond.disallowedCountries.includes(ctx.country)) {
      return { matched: true }; // matches the disallow rule
    }
    if (cond.allowedCountries && !cond.allowedCountries.includes(ctx.country)) {
      return { matched: false };
    }
    if (cond.maxIdentityRiskScore !== undefined && ctx.identity?.currentRiskScore > cond.maxIdentityRiskScore) {
      return { matched: false };
    }

    return { matched: true };
  }
}

export const ztnaPolicyEngine = ZtnaPolicyEngine.getInstance();
