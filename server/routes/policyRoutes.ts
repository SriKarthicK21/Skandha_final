// ============================================================================
// SKANDA AI GUARDIAN — POLICY DISTRIBUTION ROUTER
// Path: server/routes/policyRoutes.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-6):
// 1. Choke Point Activation Lock: Default LOCKED behind POLICY_DISTRIBUTION_AND_SYNC
// 2. Schema Presence Guard: Fails closed with HTTP 503 if tables are absent
// 3. Conditional GET via ETag and RFC 7232 304 Not Modified
// 4. Root Trust Manifest and Acknowledgment APIs
// ============================================================================

import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  asyncDeviceHandler,
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice
} from '../middleware/deviceAuthMiddleware.js';
import { PolicySchemaPresenceGuard } from '../services/aiGuardian/policy/schemaPresenceGuard.js';
import { PolicyService } from '../services/aiGuardian/policy/policyService.js';
import { TrustManifestService } from '../services/aiGuardian/policy/trustManifestService.js';
import {
  ActivationLockGuard,
  ActivationLockError
} from '../services/aiGuardian/activationLock.js';
import { createInternalTenantScope } from '../lib/tenantScope.js';

export const policyRouter = Router();

// Register live entry points with ActivationLockGuard
ActivationLockGuard.registerLiveEntryPoint(
  'GET /api/v1/ai-guardian/policy/current',
  'POLICY_DISTRIBUTION_AND_SYNC'
);
ActivationLockGuard.registerLiveEntryPoint(
  'GET /api/v1/ai-guardian/policy/status',
  'POLICY_DISTRIBUTION_AND_SYNC'
);
ActivationLockGuard.registerLiveEntryPoint(
  'GET /api/v1/ai-guardian/policy/manifest',
  'POLICY_DISTRIBUTION_AND_SYNC'
);
ActivationLockGuard.registerLiveEntryPoint(
  'POST /api/v1/ai-guardian/policy/acknowledge',
  'POLICY_DISTRIBUTION_AND_SYNC'
);

function getActiveDb(req: Request): any {
  return req.deviceDb || (global as any).activeDatabase;
}

// Choke Point Guard: Verifies POLICY_DISTRIBUTION_AND_SYNC capability
function requirePolicyDistributionLock(req: Request, res: Response, next: NextFunction): void {
  const tenantId = req.deviceContext?.tenantId || req.tenantContext?.tenantId || 'system';
  try {
    const scope = createInternalTenantScope(
      tenantId,
      req.tenantContext?.email || 'device@skanda.internal',
      req.tenantContext?.role || 'AIG_DEVICE',
      req.deviceContext?.deviceId || req.tenantContext?.userId
    );
    ActivationLockGuard.assertUnlocked(scope, 'POLICY_DISTRIBUTION_AND_SYNC');
    next();
  } catch (err: any) {
    if (err instanceof ActivationLockError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
        code: err.code,
        capability: err.capability
      });
      return;
    }
    next(err);
  }
}

// Schema Presence Guard: Fails closed if policy tables are absent
function requirePolicySchema(req: Request, res: Response, next: NextFunction): void {
  const db = getActiveDb(req);
  try {
    PolicySchemaPresenceGuard.assertSchemaPresent(db);
    next();
  } catch (err: any) {
    res.status(err.statusCode || 503).json({
      success: false,
      error: err.message || 'Policy schema not deployed',
      code: err.code || 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT'
    });
  }
}

/**
 * GET /api/v1/ai-guardian/policy/current
 * Retrieves the current active policy package for the requesting device's tenant.
 * Supports conditional GET with ETag / 304 Not Modified.
 */
policyRouter.get(
  '/current',
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice,
  requirePolicyDistributionLock,
  requirePolicySchema,
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.deviceContext!.tenantId;

    const activePolicy = PolicyService.getActivePolicy(db, tenantId);
    if (!activePolicy || !activePolicy.raw_jws) {
      res.status(404).json({
        success: false,
        error: 'No active policy package found for tenant',
        code: 'POLICY_NOT_FOUND'
      });
      return;
    }

    const etag = `"${activePolicy.signature_digest}"`;
    const ifNoneMatch = req.headers['if-none-match'];

    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'private, no-cache, no-transform');
    res.setHeader('X-Skanda-Policy-Version', activePolicy.version);
    res.setHeader('X-Skanda-Policy-Sequence', activePolicy.sequence_number);
    res.setHeader('X-Skanda-Policy-Epoch', activePolicy.manifest_epoch);

    if (ifNoneMatch && (ifNoneMatch === etag || ifNoneMatch === activePolicy.signature_digest)) {
      res.status(304).end();
      return;
    }

    const accept = req.headers['accept'] || '';
    if (accept.includes('application/jose')) {
      res.setHeader('Content-Type', 'application/jose');
      res.status(200).send(activePolicy.raw_jws);
    } else {
      res.setHeader('Content-Type', 'application/json');
      res.status(200).json({
        success: true,
        package_id: activePolicy.package_id,
        version: activePolicy.version,
        sequence_number: activePolicy.sequence_number,
        manifest_epoch: activePolicy.manifest_epoch,
        raw_jws: activePolicy.raw_jws,
        signature_digest: activePolicy.signature_digest,
        valid_from: activePolicy.valid_from,
        valid_until: activePolicy.valid_until
      });
    }
  })
);

/**
 * GET /api/v1/ai-guardian/policy/status
 * Lightweight policy status endpoint for rapid polling.
 */
policyRouter.get(
  '/status',
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice,
  requirePolicyDistributionLock,
  requirePolicySchema,
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.deviceContext!.tenantId;

    const activePolicy = PolicyService.getActivePolicy(db, tenantId);
    if (!activePolicy) {
      res.status(404).json({
        success: false,
        error: 'No active policy found for tenant',
        code: 'POLICY_NOT_FOUND'
      });
      return;
    }

    res.status(200).json({
      success: true,
      tenant_id: activePolicy.tenant_id,
      package_id: activePolicy.package_id,
      version: activePolicy.version,
      sequence_number: activePolicy.sequence_number,
      manifest_epoch: activePolicy.manifest_epoch,
      published_at: activePolicy.published_at,
      valid_until: activePolicy.valid_until,
      signature_digest: activePolicy.signature_digest
    });
  })
);

/**
 * GET /api/v1/ai-guardian/policy/manifest
 * Returns the latest Root-signed cryptographic trust manifest.
 */
policyRouter.get(
  '/manifest',
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice,
  requirePolicyDistributionLock,
  requirePolicySchema,
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const manifestRow = TrustManifestService.getLatestManifest(db);

    if (!manifestRow) {
      res.status(404).json({
        success: false,
        error: 'Trust manifest not found',
        code: 'MANIFEST_NOT_FOUND'
      });
      return;
    }

    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.status(200).json({
      success: true,
      manifest_epoch: manifestRow.manifest_epoch,
      raw_jws: manifestRow.raw_jws,
      manifest_sha256: manifestRow.manifest_sha256
    });
  })
);

/**
 * POST /api/v1/ai-guardian/policy/acknowledge
 * Records client-side policy activation acknowledgment or error report.
 */
policyRouter.post(
  '/acknowledge',
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice,
  requirePolicyDistributionLock,
  requirePolicySchema,
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.deviceContext!.tenantId;
    const deviceId = req.deviceContext!.deviceId;
    const body = req.body || {};

    if (!body.package_id || body.policy_version === undefined || body.sequence_number === undefined) {
      res.status(400).json({
        success: false,
        error: 'Missing required acknowledgment fields: package_id, policy_version, sequence_number',
        code: 'INVALID_ACKNOWLEDGMENT'
      });
      return;
    }

    PolicyService.recordAcknowledgment(db, {
      tenantId,
      deviceId,
      packageId: body.package_id,
      policyVersion: body.policy_version,
      sequenceNumber: body.sequence_number,
      manifestEpoch: body.manifest_epoch || 1,
      status: body.status || 'ACTIVATED',
      errorCode: body.error_code,
      errorMessage: body.error_message
    });

    res.status(200).json({
      success: true,
      acknowledged: true
    });
  })
);
