// ============================================================================
// SKANDA ENTERPRISE GRC: SAAS BILLING & ENTITLEMENTS SERVICE
// File: server/services/BillingEntitlementsService.ts
//
// Multi-tenant billing entitlements management with Stripe integration.
// Supports FREE, PRO, and ENTERPRISE subscription tiers.
// Provides tenant-level entitlement checks and feature restrictions.
// ============================================================================

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { cloudConfigManager } from '../config/environmentConfig.js';
import { getGrcDataStore } from '../repositories/GrcRepositoryFactory.js';

// In-memory storage for billing entitlements (replace with Stripe production)
// Key format: {tenantId} -> entitlement record
const billingEntitlementsMap = new Map<string, any>();

interface EntitlementRecord {
  tenantId: string;
  saasTier: 'FREE' | 'PRO' | 'ENTERPRISE';
  isActive: boolean;
  trialPeriodDays: number;
  trialEndsAt?: Date;
  subscriptionId?: string;
  stripeCustomerId?: string;
  createdAt: string;
  updatedAt: string;
  features: string[];
}

// Ensure data directory exists for billing persistence
function ensureDataDir(): void {
  const dir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Load billing entitlements from disk
function loadEntitlements(): Map<string, any> {
  ensureDataDir();
  const file = path.join(process.cwd(), 'data', 'billing_entitlements.json');
  if (fs.existsSync(file)) {
    try {
      const raw = fs.readFileSync(file, 'utf-8');
      const data = JSON.parse(raw);
      if (data && data.entitlements) {
        data.entitlements.forEach((e: any) => {
          billingEntitlementsMap.set(e.tenantId, e);
        });
      }
    } catch {
      // Ignore read errors, start fresh
    }
  }
  return billingEntitlementsMap;
}

// Save billing entitlements to disk
function saveEntitlements(): void {
  ensureDataDir();
  const file = path.join(process.cwd(), 'data', 'billing_entitlements.json');
  const data = {
    entitlements: Array.from(billingEntitlementsMap.values())
  };
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
}

// Initialize default entitlements if none exist
function initializeDefaultEntitlements(): void {
  loadEntitlements();
  // Check if we have a demo tenant that needs default entitlements
  const tenantStore = getGrcDataStore();
  // Only initialize in development or if no entitlements exist
  if (billingEntitlementsMap.size === 0 && process.env.NODE_ENV !== 'production') {
    // Create a default PRO tier entitlement for the demo tenant
    const defaultEntitlement: EntitlementRecord = {
      tenantId: 'tenant-acme',
      saasTier: 'PRO',
      isActive: true,
      trialPeriodDays: parseInt(process.env.SKANDA_TRIAL_PERIOD_DAYS || '30', 10),
      features: [
        'risk.read', 'risk.create', 'risk.update',
        'control.read', 'control.manage', 'control.test',
        'evidence.read', 'evidence.upload', 'evidence.verify',
        'audit.read', 'audit.manage',
        'capa.read', 'capa.manage', 'capa.close',
        'soa.read', 'soa.approve',
        'exception.create', 'exception.approve',
        'report.read', 'report.export',
        'policy.generate', 'policy.docx',
        'ai.assist'
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    billingEntitlementsMap.set('tenant-acme', defaultEntitlement);
    saveEntitlements();
  }
}

// Initialize on module load
initializeDefaultEntitlements();

/**
 * Get billing entitlements for a tenant
 */
export function getTenantBilling(tenantId: string): any | null {
  const entitlement = billingEntitlementsMap.get(tenantId);
  if (!entitlement) return null;
  return {
    tenantId: entitlement.tenantId,
    saasTier: entitlement.saasTier,
    isActive: entitlement.isActive,
    trialPeriodDays: entitlement.trialPeriodDays,
    trialEndsAt: entitlement.trialEndsAt,
    features: entitlement.features,
    createdAt: entitlement.createdAt,
    updatedAt: entitlement.updatedAt
  };
}

/**
 * Create or update a tenant's billing entitlements
 */
export function setTenantEntitlements(tenantId: string, overrides: Partial<EntitlementRecord>): EntitlementRecord {
  const now = new Date().toISOString();
  const existing = billingEntitlementsMap.get(tenantId);

  const entitlement: EntitlementRecord = {
    tenantId,
    saasTier: overrides.saasTier || (existing ? existing.saasTier : 'FREE'),
    isActive: overrides.isActive !== false && existing ? existing.isActive : true,
    trialPeriodDays: overrides.trialPeriodDays ?? (existing ? existing.trialPeriodDays : 30),
    trialEndsAt: overrides.trialEndsAt || existing?.trialEndsAt,
    subscriptionId: overrides.subscriptionId || existing?.subscriptionId,
    stripeCustomerId: overrides.stripeCustomerId || existing?.stripeCustomerId,
    features: overrides.features ?? (existing ? existing.features : []),
    createdAt: existing ? existing.createdAt : now,
    updatedAt: now
  };

  billingEntitlementsMap.set(tenantId, entitlement);
  saveEntitlements();
  return entitlement;
}

/**
 * Check if a tenant has access to a specific feature
 */
export function hasFeatureAccess(tenantId: string, feature: string): { allowed: boolean; reason?: string } {
  const entitlement = billingEntitlementsMap.get(tenantId);
  if (!entitlement) {
    // Default: FREE tier gets limited features
    return { allowed: feature !== 'policy.docx' && feature !== 'ai.assist', reason: 'No entitlement found - using FREE tier defaults' };
  }

  const saasTier = entitlement.saasTier;
  const featureList = entitlement.features;

  // FREE tier restrictions
  if (saasTier === 'FREE') {
    const freeFeatures = [
      'risk.read', 'risk.create', 'control.read',
      'evidence.read', 'audit.read', 'report.read'
    ];
    if (!freeFeatures.includes(feature)) {
      return {
        allowed: false,
        reason: `Feature '${feature}' requires PRO or ENTERPRISE subscription. Free tier limited to: ${freeFeatures.join(', ')}`
      };
    }
  }

  // PRO tier checks
  if (saasTier === 'PRO') {
    const proFeatures = [
      'risk.read', 'risk.create', 'risk.update',
      'control.read', 'control.manage', 'control.test',
      'evidence.read', 'evidence.upload', 'evidence.verify',
      'audit.read', 'audit.manage',
      'capa.read', 'capa.manage', 'capa.close',
      'soa.read', 'soa.approve',
      'exception.create', 'exception.approve',
      'report.read', 'report.export',
      'policy.generate', 'policy.docx',
      'ai.assist'
    ];
    if (!proFeatures.includes(feature)) {
      return {
        allowed: false,
        reason: `Feature '${feature}' requires ENTERPRISE subscription. PRO tier includes: ${proFeatures.join(', ')}`
      };
    }
  }

  // ENTERPRISE tier has all features
  if (saasTier === 'ENTERPRISE') {
    return { allowed: true };
  }

  return { allowed: true };
}

/**
 * Get tenant subscription tier
 */
export function getTenantSaasTier(tenantId: string): 'FREE' | 'PRO' | 'ENTERPRISE' {
  const entitlement = billingEntitlementsMap.get(tenantId);
  return entitlement ? entitlement.saasTier : 'FREE';
}

/**
 * Get all active tenants with their entitlements
 */
export function getAllActiveTenants(): Array<{ tenantId: string; tier: 'FREE' | 'PRO' | 'ENTERPRISE'; isActive: boolean; features: string[] }> {
  const result: Array<{ tenantId: string; tier: 'FREE' | 'PRO' | 'ENTERPRISE'; isActive: boolean; features: string[] }> = [];
  billingEntitlementsMap.forEach((entitlement, tenantId) => {
    if (entitlement.isActive) {
      result.push({
        tenantId,
        tier: entitlement.saasTier,
        isActive: entitlement.isActive,
        features: entitlement.features
      });
    }
  });
  return result;
}

/**
 * Handle Stripe webhook events for subscription updates
 */
export function handleStripeWebhookEvent(event: any): any {
  const eventType = event.type;

  switch (eventType) {
    case 'invoice.payment_succeeded':
    case 'invoice.payment_failed': {
      // Update tenant entitlements based on payment status
      const { tenantId } = event.metadata || {};
      if (tenantId && billingEntitlementsMap.has(tenantId)) {
        const entitlement = billingEntitlementsMap.get(tenantId)!;
        if (eventType === 'invoice.payment_failed') {
          entitlement.isActive = false;
        }
        entitlement.updatedAt = new Date().toISOString();
        billingEntitlementsMap.set(tenantId, entitlement);
        saveEntitlements();
      }
      return { success: true, eventType, tenantId };
    }

    case 'customer.subscription.updated':
    case 'customer.subscription.created': {
      // Update entitlements from Stripe subscription change
      const { tenantId: tid, status, plan } = event.metadata || {};
      if (tid && billingEntitlementsMap.has(tid)) {
        const entitlement = billingEntitlementsMap.get(tid)!;
        entitlement.isActive = status === 'active' || status === 'trialing';
        entitlement.saasTier = plan ? (plan.id.includes('enterprise') ? 'ENTERPRISE' : 'PRO') : entitlement.saasTier;
        entitlement.features = plan ? getFeaturesForPlan(plan.id) : entitlement.features;
        entitlement.updatedAt = new Date().toISOString();
        billingEntitlementsMap.set(tid, entitlement);
        saveEntitlements();
        return { success: true, eventType, tenantId: tid, tier: entitlement.saasTier };
      }
      return { success: true, eventType, tenantId: tid };
    }

    default:
      return { success: true, eventType };
  }
}

/**
 * Map Stripe plan IDs to feature sets
 */
function getFeaturesForPlan(planId: string): string[] {
  if (planId.includes('enterprise')) {
    return [
      'risk.read', 'risk.create', 'risk.update',
      'control.read', 'control.manage', 'control.test',
      'evidence.read', 'evidence.upload', 'evidence.verify',
      'audit.read', 'audit.manage',
      'capa.read', 'capa.manage', 'capa.close',
      'soa.read', 'soa.approve',
      'exception.create', 'exception.approve',
      'report.read', 'report.export',
      'policy.generate', 'policy.docx',
      'ai.assist', 'admin.all'
    ];
  }
  // PRO plan
  return [
    'risk.read', 'risk.create', 'risk.update',
    'control.read', 'control.manage', 'control.test',
    'evidence.read', 'evidence.upload', 'evidence.verify',
    'audit.read', 'audit.manage',
    'capa.read', 'capa.manage', 'capa.close',
    'soa.read', 'soa.approve',
    'exception.create', 'exception.approve',
    'report.read', 'report.export',
    'policy.generate', 'policy.docx',
    'ai.assist'
  ];
}

/**
 * Create a Stripe customer for a tenant
 */
export function createStripeCustomer(tenantId: string, email: string): any {
  // In production, this would call the Stripe API
  // For now, create a mock customer record
  const customerId = `cus_skanda_${tenantId.replace('-', '_')}_${Date.now()}`;
  const customer = {
    id: customerId,
    email,
    metadata: {
      tenantId
    }
  };

  // Record the customer
  if (!billingEntitlementsMap.has(tenantId)) {
    setTenantEntitlements(tenantId, {
      saasTier: 'FREE',
      isActive: true,
      features: []
    });
  }

  // Update with Stripe customer ID
  const existing = billingEntitlementsMap.get(tenantId)!;
  existing.stripeCustomerId = customerId;
  billingEntitlementsMap.set(tenantId, existing);
  saveEntitlements();

  return customer;
}

/**
 * Cancel a tenant's subscription
 */
export function cancelSubscription(tenantId: string): { success: boolean; reason?: string } {
  const entitlement = billingEntitlementsMap.get(tenantId);
  if (!entitlement) {
    return { success: false, reason: 'No entitlement found for tenant' };
  }

  entitlement.isActive = false;
  entitlement.updatedAt = new Date().toISOString();
  billingEntitlementsMap.set(tenantId, entitlement);
  saveEntitlements();

  return { success: true };
}
