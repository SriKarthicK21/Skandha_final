// ============================================================================
// SKANDA AI GUARDIAN — DEVICE REGISTRY & ENROLLMENT ROUTER
// Path: server/routes/deviceRoutes.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC2-001 WS-3, WS-4, WS-6, WS-8:
// 1. Choke Point Activation Lock: all routes default to LOCKED behind EXTERNAL_INTEGRATIONS
// 2. Schema Presence Guard: fails closed with HTTP 503 if tables are not deployed
// 3. Rejection of legacy static credentials and client-asserted identity
// 4. Express 4 async-safe error wrapping
// ============================================================================

import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  asyncDeviceHandler,
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice
} from '../middleware/deviceAuthMiddleware.js';
import { SchemaPresenceGuard } from '../services/aiGuardian/device/schemaPresenceGuard.js';
import { EnrollmentService } from '../services/aiGuardian/device/enrollmentService.js';
import { DeviceHeartbeatService } from '../services/aiGuardian/device/heartbeatService.js';
import { DeviceTokenService } from '../services/aiGuardian/device/tokenService.js';
import {
  ActivationLockGuard,
  ActivationLockError
} from '../services/aiGuardian/activationLock.js';
import type { DeviceRegistryRecord } from '../services/aiGuardian/device/types.js';

export const deviceRouter = Router();

// Register entry points with ActivationLockGuard
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/enroll/initiate', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/enroll/claim', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/enroll/begin', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/enroll/complete', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/token/renew', 'EXTERNAL_INTEGRATIONS');
ActivationLockGuard.registerLiveEntryPoint('POST /api/v1/ai-guardian/device/heartbeat', 'EXTERNAL_INTEGRATIONS');

// ----------------------------------------------------------------------------
// Activation Lock & Schema Presence Middleware
// ----------------------------------------------------------------------------

function getActiveDb(req: Request): any {
  return req.deviceDb || (global as any).activeDatabase;
}

// Choke Point Guard: Verifies EXTERNAL_INTEGRATIONS capability
function requireExternalIntegrationsLock(req: Request, res: Response, next: NextFunction): void {
  const tenantId = req.tenantContext?.tenantId || (req.body && req.body.tenantId) || 'system';
  try {
    ActivationLockGuard.assertUnlocked(tenantId, 'EXTERNAL_INTEGRATIONS');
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

// Schema Presence Guard: Fails closed if tables are absent on DB
function requireDeviceSchema(req: Request, res: Response, next: NextFunction): void {
  const db = getActiveDb(req);
  try {
    SchemaPresenceGuard.assertSchemaPresent(db);
    next();
  } catch (err: any) {
    res.status(err.statusCode || 503).json({
      success: false,
      error: err.message,
      code: err.code || 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT'
    });
  }
}

// Apply guards globally across deviceRouter
deviceRouter.use(rejectLegacyPrototypeCredential);
deviceRouter.use(rejectClientAssertedIdentity);
deviceRouter.use(requireExternalIntegrationsLock);
deviceRouter.use(requireDeviceSchema);

// ----------------------------------------------------------------------------
// 1. Enrollment Routes
// ----------------------------------------------------------------------------

/**
 * POST /enroll/initiate (Admin session)
 */
deviceRouter.post(
  '/enroll/initiate',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const adminUserId = req.tenantContext?.userId || 'admin';

    if (!tenantId) {
      res.status(401).json({ success: false, error: 'Unauthorized: verified admin tenant required', code: 'UNAUTHORIZED' });
      return;
    }

    const { associationMode, preBoundUserId, expiresInMinutes, maxAttempts } = req.body;
    const result = EnrollmentService.initiateEnrollment(db, tenantId, adminUserId, {
      associationMode,
      preBoundUserId,
      expiresInMinutes,
      maxAttempts
    });

    res.status(201).json({
      success: true,
      ...result
    });
  })
);

/**
 * POST /enroll/claim (Human user in USER_CLAIMED mode)
 */
deviceRouter.post(
  '/enroll/claim',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const userId = req.tenantContext?.userId;

    if (!tenantId || !userId) {
      res.status(401).json({ success: false, error: 'Unauthorized: verified user session required', code: 'UNAUTHORIZED' });
      return;
    }

    const { enrollmentId } = req.body;
    const result = EnrollmentService.claimEnrollment(db, enrollmentId, userId, tenantId);
    res.status(200).json(result);
  })
);

/**
 * POST /enroll/begin (Extension client)
 */
deviceRouter.post(
  '/enroll/begin',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const { enrollmentSecret, publicKeySpki, metadata } = req.body;

    const result = EnrollmentService.beginEnrollment(
      db,
      enrollmentSecret,
      publicKeySpki,
      metadata || { browserFamily: 'CHROMIUM', extensionVersion: '0.1.0' }
    );

    res.status(200).json({
      success: true,
      ...result
    });
  })
);

/**
 * POST /enroll/complete (Extension client)
 */
deviceRouter.post(
  '/enroll/complete',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const { enrollmentId, deviceId, signature, encoding } = req.body;

    const result = EnrollmentService.completeEnrollment(
      db,
      enrollmentId,
      deviceId,
      signature,
      encoding || 'P1363'
    );

    res.status(200).json({
      success: true,
      ...result
    });
  })
);

// ----------------------------------------------------------------------------
// 2. Token & Heartbeat Routes (Device Authenticated)
// ----------------------------------------------------------------------------

/**
 * POST /token/renew (Extension client)
 */
deviceRouter.post(
  '/token/renew',
  authenticateDevice(getActiveDb),
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const deviceId = req.deviceContext!.deviceId;
    const tenantId = req.deviceContext!.tenantId;

    const device = db.prepare(
      'SELECT * FROM aig_device_registry WHERE id = ? AND tenant_id = ?'
    ).get(deviceId, tenantId) as DeviceRegistryRecord | undefined;

    if (!device || device.status !== 'ACTIVE') {
      res.status(403).json({ success: false, error: 'Device is not active', code: 'DEVICE_NOT_ACTIVE' });
      return;
    }

    const tokenResult = DeviceTokenService.issueAccessToken(device, req.deviceContext!.scopes);
    res.status(200).json({
      success: true,
      accessToken: tokenResult.accessToken,
      tokenType: tokenResult.tokenType,
      expiresIn: tokenResult.expiresIn
    });
  })
);

/**
 * POST /heartbeat (Extension client - Tier 1)
 */
deviceRouter.post(
  '/heartbeat',
  authenticateDevice(getActiveDb),
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const deviceId = req.deviceContext!.deviceId;
    const tenantId = req.deviceContext!.tenantId;

    const result = DeviceHeartbeatService.processHeartbeat(db, deviceId, tenantId, {
      clientVersion: req.body?.clientVersion || '0.1.0',
      acknowledgedPolicyVersion: req.body?.acknowledgedPolicyVersion
    });

    res.status(200).json(result);
  })
);

// ----------------------------------------------------------------------------
// 3. Administrative Device Management Routes
// ----------------------------------------------------------------------------

/**
 * GET / (Admin list devices)
 */
deviceRouter.get(
  '/',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    if (!tenantId) {
      res.status(401).json({ success: false, error: 'Unauthorized', code: 'UNAUTHORIZED' });
      return;
    }

    const devices = db.prepare(
      'SELECT id, user_id, status, browser_family, extension_version, policy_sync_status, last_heartbeat, enrolled_at FROM aig_device_registry WHERE tenant_id = ? ORDER BY created_at DESC'
    ).all(tenantId);

    res.status(200).json({ success: true, devices });
  })
);

/**
 * GET /:id (Admin get device details)
 */
deviceRouter.get(
  '/:id',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const deviceId = req.params.id;

    const device = db.prepare(
      'SELECT * FROM aig_device_registry WHERE id = ? AND tenant_id = ?'
    ).get(deviceId, tenantId);

    if (!device) {
      res.status(404).json({ success: false, error: 'Device not found', code: 'DEVICE_NOT_FOUND' });
      return;
    }

    res.status(200).json({ success: true, device });
  })
);

/**
 * POST /:id/suspend (Admin suspend device)
 */
deviceRouter.post(
  '/:id/suspend',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const deviceId = req.params.id;
    const nowIso = new Date().toISOString();

    const info = db.prepare(`
      UPDATE aig_device_registry
      SET status = 'SUSPENDED', updated_at = ?
      WHERE id = ? AND tenant_id = ? AND status = 'ACTIVE'
    `).run(nowIso, deviceId, tenantId);

    if (info.changes === 0) {
      res.status(400).json({ success: false, error: 'Device not in active state or not found', code: 'INVALID_STATE' });
      return;
    }

    res.status(200).json({ success: true, status: 'SUSPENDED' });
  })
);

/**
 * POST /:id/reinstate (Admin reinstate suspended device)
 */
deviceRouter.post(
  '/:id/reinstate',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const deviceId = req.params.id;
    const nowIso = new Date().toISOString();

    const info = db.prepare(`
      UPDATE aig_device_registry
      SET status = 'ACTIVE', updated_at = ?
      WHERE id = ? AND tenant_id = ? AND status = 'SUSPENDED'
    `).run(nowIso, deviceId, tenantId);

    if (info.changes === 0) {
      res.status(400).json({ success: false, error: 'Device not in suspended state or not found', code: 'INVALID_STATE' });
      return;
    }

    res.status(200).json({ success: true, status: 'ACTIVE' });
  })
);

/**
 * POST /:id/revoke (Admin permanently revoke device)
 */
deviceRouter.post(
  '/:id/revoke',
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.tenantContext?.tenantId;
    const deviceId = req.params.id;
    const adminUserId = req.tenantContext?.userId || 'admin';
    const reason = req.body?.reason || 'Administrator manual revocation';
    const nowIso = new Date().toISOString();

    const info = db.prepare(`
      UPDATE aig_device_registry
      SET status = 'REVOKED', revoked_at = ?, revoked_by = ?, revocation_reason = ?, updated_at = ?
      WHERE id = ? AND tenant_id = ? AND status IN ('ACTIVE', 'SUSPENDED')
    `).run(nowIso, adminUserId, reason, nowIso, deviceId, tenantId);

    if (info.changes === 0) {
      res.status(400).json({ success: false, error: 'Device already revoked or not found', code: 'INVALID_STATE' });
      return;
    }

    res.status(200).json({ success: true, status: 'REVOKED' });
  })
);
