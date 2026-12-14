// ============================================================================
// SKANDA AI GUARDIAN — TELEMETRY INGESTION ROUTER
// Path: server/routes/telemetryRoutes.ts
//
// In accordance with Directive SKANDA-AIG-EXT-INC3-001 (WS-2, WS-3):
// 1. Choke Point Activation Lock: Default LOCKED behind LIVE_TELEMETRY_INGESTION
// 2. Schema Presence Guard: Fails closed with HTTP 503 if tables are absent
// 3. Cryptographic Device Authentication: DPoP proof-of-possession verification
// 4. Express 4 async-safe error wrapping
// ============================================================================

import { Router, type Request, type Response, type NextFunction } from 'express';
import {
  asyncDeviceHandler,
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice
} from '../middleware/deviceAuthMiddleware.js';
import { validateTelemetryBatchEnvelope } from '../middleware/telemetryValidationMiddleware.js';
import { TelemetrySchemaPresenceGuard } from '../services/aiGuardian/telemetry/schemaPresenceGuard.js';
import { TelemetryIngestionService } from '../services/aiGuardian/telemetry/ingestionService.js';
import {
  ActivationLockGuard,
  ActivationLockError
} from '../services/aiGuardian/activationLock.js';
import { createInternalTenantScope } from '../lib/tenantScope.js';

export const telemetryRouter = Router();

// Register live entry point with ActivationLockGuard
ActivationLockGuard.registerLiveEntryPoint(
  'POST /api/v1/ai-guardian/telemetry/events/batch',
  'LIVE_TELEMETRY_INGESTION'
);

function getActiveDb(req: Request): any {
  return req.deviceDb || (global as any).activeDatabase;
}

// Choke Point Guard: Verifies LIVE_TELEMETRY_INGESTION capability
function requireLiveTelemetryIngestionLock(req: Request, res: Response, next: NextFunction): void {
  const tenantId = req.deviceContext?.tenantId || req.tenantContext?.tenantId || 'system';
  try {
    const scope = createInternalTenantScope(
      tenantId,
      req.tenantContext?.email || 'device@skanda.internal',
      req.tenantContext?.role || 'AIG_DEVICE',
      req.deviceContext?.deviceId || req.tenantContext?.userId
    );
    ActivationLockGuard.assertUnlocked(scope, 'LIVE_TELEMETRY_INGESTION');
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

// Schema Presence Guard: Fails closed if telemetry tables are absent
function requireTelemetrySchema(req: Request, res: Response, next: NextFunction): void {
  const db = getActiveDb(req);
  try {
    TelemetrySchemaPresenceGuard.assertSchemaPresent(db);
    next();
  } catch (err: any) {
    res.status(err.statusCode || 503).json({
      success: false,
      error: err.message || 'Telemetry schema not deployed',
      code: err.code || 'SERVICE_UNAVAILABLE_SCHEMA_ABSENT'
    });
  }
}

/**
 * POST /api/v1/ai-guardian/telemetry/events/batch
 * Ingests a batch of telemetry events from an authenticated endpoint sensor.
 */
telemetryRouter.post(
  '/events/batch',
  rejectClientAssertedIdentity,
  rejectLegacyPrototypeCredential,
  authenticateDevice,
  requireLiveTelemetryIngestionLock,
  requireTelemetrySchema,
  validateTelemetryBatchEnvelope,
  asyncDeviceHandler(async (req: Request, res: Response) => {
    const db = getActiveDb(req);
    const tenantId = req.deviceContext!.tenantId;
    const deviceId = req.deviceContext!.deviceId;

    const response = TelemetryIngestionService.processBatch(db, tenantId, deviceId, req.body);
    res.status(200).json(response);
  })
);
