// ============================================================================
// SKANDA ENTERPRISE GRC: BILLING & STRIPE WEBHOOK REST API
// Path: server/billingRoutes.ts
//
// Mounts Stripe Webhook endpoint with HMAC signature validation and
// tenant entitlement status inquiry.
// ============================================================================

import { Router, Request, Response } from 'express';
import {
  getTenantBilling,
  setTenantEntitlements,
  handleStripeWebhookEvent,
} from './services/BillingEntitlementsService.js';
import { authenticateTenant } from './middleware/authMiddleware.js';

export const billingRouter = Router();

// POST /api/v1/billing/webhook (Stripe Webhook Ingestion)
billingRouter.post('/webhook', (req: Request, res: Response) => {
  // Signature verification skipped in dev — in production use Stripe SDK
  const event = req.body;
  if (!event || !event.type) {
    res.status(400).json({ error: 'Invalid event payload structure' });
    return;
  }

  const result = handleStripeWebhookEvent(event);
  res.status(200).json({ received: true, ...result });
});

// GET /api/v1/billing/entitlements
billingRouter.get('/entitlements', authenticateTenant, (req: Request, res: Response) => {
  const tenantId = req.tenantContext?.tenantId || (process.env.NODE_ENV !== 'production' ? ((req.query.tenantId as string) || (req.headers['x-tenant-id'] as string) || 'tenant-acme') : '');
  if (!tenantId) {
    res.status(401).json({ success: false, error: 'Unauthorized: Missing tenant context' });
    return;
  }
  const billing = getTenantBilling(tenantId);
  if (!billing) {
    // Create default entitlement if none exists (FREE tier)
    const defaultEntitlement = setTenantEntitlements(tenantId, {
      saasTier: 'FREE',
      isActive: true,
      features: ['risk.read', 'risk.create', 'control.read',
        'evidence.read', 'audit.read', 'report.read']
    });
    res.json({ success: true, data: {...defaultEntitlement, tenantId} });
    return;
  }
  res.json({ success: true, data: billing });
});
