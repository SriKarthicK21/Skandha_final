// ============================================================================
// SKANDA TENANT ONBOARDING: READ-ONLY ENTITLEMENT PORT (ONB-2)
// Path: server/services/onboarding/EntitlementPort.ts
//
// Authoritative server-side read-only entitlement checks for compliance frameworks
// and modules. Pure query port with zero side-effects and zero disk writes.
// ============================================================================

import type { SaaSTier } from './types.js';

export class EntitlementError extends Error {
  public readonly code = 'ENTITLEMENT_DENIED';
  constructor(message: string) {
    super(message);
    this.name = 'EntitlementError';
  }
}

export interface EntitlementCheckResult {
  entitled: boolean;
  tier: SaaSTier;
  reason?: string;
}

export interface IEntitlementPort {
  getTenantTier(tenantId: string): SaaSTier;
  isFrameworkEntitled(tenantId: string, frameworkCode: string): EntitlementCheckResult;
  isModuleEntitled(tenantId: string, moduleId: string): EntitlementCheckResult;
  assertFrameworkEntitlement(tenantId: string, frameworkCode: string): void;
  assertModuleEntitlement(tenantId: string, moduleId: string): void;
}

// Framework tier allowance catalog
const FREE_FRAMEWORKS = new Set(['ISO27001']);
const PRO_FRAMEWORKS = new Set(['ISO27001', 'SOC2', 'GDPR', 'HIPAA', 'NIST_CSF']);
// ENTERPRISE tier has access to all frameworks (including ISO42001, MAS, PCI_DSS, etc.)

// Module tier allowance catalog
const FREE_MODULES = new Set(['risk_management', 'internal_controls', 'evidence_collection']);
const PRO_MODULES = new Set([
  'risk_management',
  'internal_controls',
  'evidence_collection',
  'policy_governance',
  'vendor_risk',
  'audit_readiness',
]);

// Lazy loader for billing service to avoid premature database initialization
function loadBillingGetter(): (tenantId: string) => any {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('../BillingEntitlementsService.js');
    return mod.getTenantBilling;
  } catch {
    return () => null;
  }
}
// ENTERPRISE has access to all modules (including cross_framework_crosswalks, ai_guardian, executive_intelligence)

export class EntitlementPort implements IEntitlementPort {
  private customGetter?: (tenantId: string) => any;

  constructor(customGetter?: (tenantId: string) => any) {
    this.customGetter = customGetter;
  }

  public getTenantTier(tenantId: string): SaaSTier {
    const billing = this.customGetter
      ? this.customGetter(tenantId)
      : loadBillingGetter()(tenantId);

    const rawTier = (billing?.saasTier || 'FREE').toUpperCase();
    if (rawTier === 'ENTERPRISE') return 'ENTERPRISE';
    if (rawTier === 'PRO') return 'GROWTH'; // normalized to domain tier
    return 'STARTER';
  }

  public isFrameworkEntitled(tenantId: string, frameworkCode: string): EntitlementCheckResult {
    const tier = this.getTenantTier(tenantId);
    const code = frameworkCode.toUpperCase();

    if (tier === 'ENTERPRISE') {
      return { entitled: true, tier };
    }

    if (tier === 'GROWTH') {
      if (PRO_FRAMEWORKS.has(code)) {
        return { entitled: true, tier };
      }
      return {
        entitled: false,
        tier,
        reason: `Framework '${frameworkCode}' requires an ENTERPRISE subscription tier. Current tier: ${tier}`,
      };
    }

    // STARTER (FREE) tier
    if (FREE_FRAMEWORKS.has(code)) {
      return { entitled: true, tier };
    }

    return {
      entitled: false,
      tier,
      reason: `Framework '${frameworkCode}' is not included in the STARTER tier. Please upgrade to GROWTH or ENTERPRISE.`,
    };
  }

  public isModuleEntitled(tenantId: string, moduleId: string): EntitlementCheckResult {
    const tier = this.getTenantTier(tenantId);
    const mod = moduleId.toLowerCase();

    if (tier === 'ENTERPRISE') {
      return { entitled: true, tier };
    }

    if (tier === 'GROWTH') {
      if (PRO_MODULES.has(mod)) {
        return { entitled: true, tier };
      }
      return {
        entitled: false,
        tier,
        reason: `Module '${moduleId}' requires an ENTERPRISE subscription. Current tier: ${tier}`,
      };
    }

    // STARTER tier
    if (FREE_MODULES.has(mod)) {
      return { entitled: true, tier };
    }

    return {
      entitled: false,
      tier,
      reason: `Module '${moduleId}' is not entitled under the STARTER tier.`,
    };
  }

  public assertFrameworkEntitlement(tenantId: string, frameworkCode: string): void {
    const check = this.isFrameworkEntitled(tenantId, frameworkCode);
    if (!check.entitled) {
      throw new EntitlementError(check.reason || `Framework '${frameworkCode}' is not entitled`);
    }
  }

  public assertModuleEntitlement(tenantId: string, moduleId: string): void {
    const check = this.isModuleEntitled(tenantId, moduleId);
    if (!check.entitled) {
      throw new EntitlementError(check.reason || `Module '${moduleId}' is not entitled`);
    }
  }
}
